"""
Dedicated FastAPI Image Processing Worker.
Heavy image inference runs outside Vercel behind a mandatory shared secret.
Authenticated browser uploads use short-lived, operation-scoped HMAC tickets.
"""
import asyncio
import base64
import hashlib
import hmac
import io
import json
import logging
import os
import secrets
import time
import warnings
from urllib.parse import urlsplit

from fastapi import FastAPI, File, Form, Header, HTTPException, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response
from PIL import Image

from processors.pillow_webp_processor import convert_image_to_webp
from processors.rembg_processor import remove_background_png
from processors.realesrgan_processor import upscale_image_realesrgan

logger = logging.getLogger("serplock.image-worker")

MAX_FILE_BYTES = 15 * 1024 * 1024
MAX_DIMENSION = 8192
MAX_INPUT_PIXELS = 36_000_000
MAX_OUTPUT_DIMENSION = 16_384
MAX_OUTPUT_PIXELS = 64_000_000
MAX_OUTPUT_BYTES = 128 * 1024 * 1024

WORKER_SECRET = os.environ.get("IMAGE_WORKER_SECRET", "").strip()
if len(WORKER_SECRET) < 32:
    raise RuntimeError("IMAGE_WORKER_SECRET must be set to a random secret of at least 32 characters.")

try:
    MAX_CONCURRENT_INFERENCES = int(os.environ.get("MAX_CONCURRENT_INFERENCES", "1"))
except ValueError as exc:
    raise RuntimeError("MAX_CONCURRENT_INFERENCES must be an integer.") from exc
if not 1 <= MAX_CONCURRENT_INFERENCES <= 2:
    raise RuntimeError("MAX_CONCURRENT_INFERENCES must be 1 or 2.")

try:
    MAX_IN_FLIGHT_REQUESTS = int(os.environ.get("MAX_IN_FLIGHT_REQUESTS", "2"))
except ValueError as exc:
    raise RuntimeError("MAX_IN_FLIGHT_REQUESTS must be an integer.") from exc
if not 1 <= MAX_IN_FLIGHT_REQUESTS <= 4:
    raise RuntimeError("MAX_IN_FLIGHT_REQUESTS must be between 1 and 4.")

INFERENCE_SEMAPHORE = asyncio.Semaphore(MAX_CONCURRENT_INFERENCES)
active_image_requests = 0
Image.MAX_IMAGE_PIXELS = MAX_INPUT_PIXELS
warnings.simplefilter("error", Image.DecompressionBombWarning)

app = FastAPI(title="SEO Workspace Image Processing Worker", version="1.2.0")


def _configured_origins() -> list[str]:
    production = os.environ.get("APP_ENV", "").lower() == "production"
    origins: set[str] = set()

    def parse_origin(value: str, label: str) -> str:
        parsed = urlsplit(value)
        if (
            parsed.scheme not in ("https", "http")
            or not parsed.netloc
            or parsed.username
            or parsed.password
            or parsed.path not in ("", "/")
            or parsed.query
            or parsed.fragment
        ):
            raise RuntimeError(f"{label} must be an origin URL without credentials, path, query, or fragment.")
        if production and parsed.scheme != "https":
            raise RuntimeError(f"{label} must use HTTPS in production.")
        return f"{parsed.scheme}://{parsed.netloc}"

    app_url = os.environ.get("APP_URL", "").strip()
    if production and not app_url:
        raise RuntimeError("APP_URL is required in production to configure the browser upload CORS allowlist.")
    if app_url:
        origins.add(parse_origin(app_url, "APP_URL"))

    extra = os.environ.get("IMAGE_WORKER_ALLOWED_ORIGINS", "")
    for value in extra.split(","):
        value = value.strip()
        if value:
            origins.add(parse_origin(value, "Each IMAGE_WORKER_ALLOWED_ORIGINS entry"))

    if not production:
        origins.add("http://localhost:3000")
    return sorted(origins)

app.add_middleware(
    CORSMiddleware,
    allow_origins=_configured_origins(),
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "X-Worker-Ticket", "X-Worker-Secret"],
    expose_headers=["X-Image-Engine", "X-Image-Has-Alpha", "X-Image-Processing-Ms"],
)


@app.middleware("http")
async def limit_in_flight_image_requests(request: Request, call_next):
    global active_image_requests
    if request.method != "POST" or not request.url.path.startswith("/api/"):
        return await call_next(request)

    # Reject excess requests before FastAPI parses and buffers multipart uploads.
    if active_image_requests >= MAX_IN_FLIGHT_REQUESTS:
        return JSONResponse(
            status_code=429,
            content={"detail": "Image worker is busy. Retry this request shortly."},
            headers={"Retry-After": "5", "Cache-Control": "no-store"},
        )

    active_image_requests += 1
    try:
        return await call_next(request)
    finally:
        active_image_requests -= 1


def _ticket_signing_key() -> bytes:
    return hmac.new(
        WORKER_SECRET.encode("utf-8"),
        b"serplock:image-worker-ticket:v1",
        hashlib.sha256,
    ).digest()


def _verify_request(
    x_worker_secret: str | None,
    x_worker_ticket: str | None,
    expected_operation: str,
) -> None:
    # Private server-to-server calls may use the long-lived shared secret.
    if x_worker_secret and secrets.compare_digest(x_worker_secret, WORKER_SECRET):
        return

    if not x_worker_ticket or len(x_worker_ticket) > 4096:
        raise HTTPException(status_code=401, detail="Worker authentication required")

    parts = x_worker_ticket.split(".")
    if len(parts) != 2:
        raise HTTPException(status_code=401, detail="Invalid worker ticket")

    encoded, signature = parts
    expected_signature = base64.urlsafe_b64encode(
        hmac.new(_ticket_signing_key(), encoded.encode("ascii"), hashlib.sha256).digest()
    ).decode("ascii").rstrip("=")

    if not secrets.compare_digest(signature, expected_signature):
        raise HTTPException(status_code=401, detail="Invalid worker ticket signature")

    try:
        padded = encoded + ("=" * ((4 - len(encoded) % 4) % 4))
        payload = json.loads(base64.urlsafe_b64decode(padded.encode("ascii")).decode("utf-8"))
    except Exception as exc:
        raise HTTPException(status_code=401, detail="Malformed worker ticket") from exc

    now = int(time.time())
    expires_at = payload.get("exp")
    if (
        not isinstance(payload.get("userId"), str)
        or not payload["userId"]
        or payload.get("operation") != expected_operation
        or not isinstance(expires_at, int)
        or expires_at <= now
        or expires_at > now + 180
        or not isinstance(payload.get("nonce"), str)
        or len(payload["nonce"]) != 32
    ):
        raise HTTPException(status_code=401, detail="Expired or out-of-scope worker ticket")


async def _read_and_validate(file: UploadFile, output_scale: int = 1) -> bytes:
    data = await file.read(MAX_FILE_BYTES + 1)
    if not data:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")
    if len(data) > MAX_FILE_BYTES:
        raise HTTPException(status_code=413, detail="File exceeds 15 MB limit")

    try:
        with Image.open(io.BytesIO(data)) as img:
            img.verify()
        with Image.open(io.BytesIO(data)) as img:
            width, height = img.size
            if width <= 0 or height <= 0:
                raise HTTPException(status_code=400, detail="Invalid image dimensions")
            if width > MAX_DIMENSION or height > MAX_DIMENSION:
                raise HTTPException(status_code=400, detail=f"Image dimensions exceed {MAX_DIMENSION}px per side")
            if width * height > MAX_INPUT_PIXELS:
                raise HTTPException(status_code=400, detail="Image exceeds the 36 megapixel input limit")

            output_width = width * output_scale
            output_height = height * output_scale
            if (
                output_width > MAX_OUTPUT_DIMENSION
                or output_height > MAX_OUTPUT_DIMENSION
                or output_width * output_height > MAX_OUTPUT_PIXELS
            ):
                raise HTTPException(
                    status_code=400,
                    detail="Requested upscale would exceed the worker's safe output dimensions or 64 MP output limit",
                )
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=400, detail="Invalid or unsafe image file") from exc

    return data


def _validate_output(data: bytes) -> None:
    if not data:
        raise HTTPException(status_code=500, detail="Image processor returned an empty result")
    if len(data) > MAX_OUTPUT_BYTES:
        raise HTTPException(status_code=413, detail="Processed image exceeds the 128 MB output limit")


def _has_alpha(data: bytes) -> bool:
    try:
        with Image.open(io.BytesIO(data)) as image:
            return "A" in image.getbands()
    except Exception:
        return False


def _image_response(data: bytes, mime_type: str, engine: str, started_at: float) -> Response:
    _validate_output(data)
    return Response(
        content=data,
        media_type=mime_type,
        headers={
            "X-Image-Engine": engine,
            "X-Image-Has-Alpha": "true" if _has_alpha(data) else "false",
            "X-Image-Processing-Ms": str(round((time.perf_counter() - started_at) * 1000)),
            "Cache-Control": "no-store",
        },
    )


@app.get("/health")
def health():
    return {
        "ok": True,
        "engines": ["rembg", "Real-ESRGAN", "Pillow"],
        "maxConcurrentInferences": MAX_CONCURRENT_INFERENCES,
        "maxInFlightRequests": MAX_IN_FLIGHT_REQUESTS,
    }


@app.post("/api/rembg")
async def api_rembg(
    file: UploadFile = File(...),
    x_worker_secret: str | None = Header(default=None),
    x_worker_ticket: str | None = Header(default=None),
):
    _verify_request(x_worker_secret, x_worker_ticket, "remove-bg")
    data = await _read_and_validate(file)
    started_at = time.perf_counter()
    try:
        async with INFERENCE_SEMAPHORE:
            out_bytes = await asyncio.to_thread(remove_background_png, data)
    except Exception as exc:
        logger.exception("rembg processing failed")
        raise HTTPException(status_code=500, detail="Background removal failed") from exc
    return _image_response(out_bytes, "image/png", "rembg (danielgatis/rembg)", started_at)


@app.post("/api/upscale")
async def api_upscale(
    file: UploadFile = File(...),
    scale: int = Form(default=2),
    x_worker_secret: str | None = Header(default=None),
    x_worker_ticket: str | None = Header(default=None),
):
    _verify_request(x_worker_secret, x_worker_ticket, "upscale")
    if scale not in (2, 4):
        raise HTTPException(status_code=400, detail="Scale must be 2 or 4")
    data = await _read_and_validate(file, output_scale=scale)
    started_at = time.perf_counter()
    try:
        async with INFERENCE_SEMAPHORE:
            out_bytes = await asyncio.to_thread(upscale_image_realesrgan, data, scale)
    except Exception as exc:
        logger.exception("Real-ESRGAN processing failed")
        raise HTTPException(status_code=500, detail="AI image upscaling failed") from exc
    return _image_response(out_bytes, "image/png", f"Real-ESRGAN {scale}x (xinntao/Real-ESRGAN)", started_at)


@app.post("/api/webp")
async def api_webp(
    file: UploadFile = File(...),
    quality: int = Form(default=82),
    x_worker_secret: str | None = Header(default=None),
    x_worker_ticket: str | None = Header(default=None),
):
    _verify_request(x_worker_secret, x_worker_ticket, "webp")
    if not 1 <= quality <= 100:
        raise HTTPException(status_code=400, detail="WebP quality must be between 1 and 100")
    data = await _read_and_validate(file)
    started_at = time.perf_counter()
    try:
        async with INFERENCE_SEMAPHORE:
            out_bytes = await asyncio.to_thread(convert_image_to_webp, data, quality)
    except Exception as exc:
        logger.exception("WebP processing failed")
        raise HTTPException(status_code=500, detail="WebP conversion failed") from exc
    return _image_response(out_bytes, "image/webp", "Pillow (python-pillow/Pillow)", started_at)
