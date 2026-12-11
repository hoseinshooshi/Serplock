"""
Dedicated FastAPI Image Processing Worker.
Heavy image inference runs outside Vercel behind a mandatory shared secret.
"""
import asyncio
import io
import logging
import os
import secrets
import warnings

from fastapi import FastAPI, File, Form, Header, HTTPException, UploadFile
from fastapi.responses import Response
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
if not WORKER_SECRET:
    raise RuntimeError("IMAGE_WORKER_SECRET must be set before the image worker can start.")

# Model inference can consume several GB of RAM; bound concurrent work.
try:
    MAX_CONCURRENT_INFERENCES = int(os.environ.get("MAX_CONCURRENT_INFERENCES", "1"))
except ValueError as exc:
    raise RuntimeError("MAX_CONCURRENT_INFERENCES must be an integer.") from exc
if not 1 <= MAX_CONCURRENT_INFERENCES <= 2:
    raise RuntimeError("MAX_CONCURRENT_INFERENCES must be 1 or 2.")

INFERENCE_SEMAPHORE = asyncio.Semaphore(MAX_CONCURRENT_INFERENCES)
Image.MAX_IMAGE_PIXELS = MAX_INPUT_PIXELS
warnings.simplefilter("error", Image.DecompressionBombWarning)

app = FastAPI(title="SEO Workspace Image Processing Worker", version="1.1.0")


def _verify_secret(x_worker_secret: str | None) -> None:
    if not x_worker_secret or not secrets.compare_digest(x_worker_secret, WORKER_SECRET):
        raise HTTPException(status_code=401, detail="Invalid worker credentials")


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


@app.get("/health")
def health():
    return {
        "ok": True,
        "engines": ["rembg", "Real-ESRGAN", "Pillow"],
        "maxConcurrentInferences": MAX_CONCURRENT_INFERENCES,
    }


@app.post("/api/rembg")
async def api_rembg(
    file: UploadFile = File(...),
    x_worker_secret: str | None = Header(default=None),
):
    _verify_secret(x_worker_secret)
    data = await _read_and_validate(file)
    try:
        async with INFERENCE_SEMAPHORE:
            out_bytes = await asyncio.to_thread(remove_background_png, data)
        _validate_output(out_bytes)
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("rembg processing failed")
        raise HTTPException(status_code=500, detail="Background removal failed") from exc

    return Response(
        content=out_bytes,
        media_type="image/png",
        headers={"X-Image-Engine": "rembg (danielgatis/rembg)"},
    )


@app.post("/api/upscale")
async def api_upscale(
    file: UploadFile = File(...),
    scale: int = Form(default=2),
    x_worker_secret: str | None = Header(default=None),
):
    _verify_secret(x_worker_secret)
    if scale not in (2, 4):
        raise HTTPException(status_code=400, detail="Scale must be 2 or 4")
    data = await _read_and_validate(file, output_scale=scale)
    try:
        async with INFERENCE_SEMAPHORE:
            out_bytes = await asyncio.to_thread(upscale_image_realesrgan, data, scale)
        _validate_output(out_bytes)
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("Real-ESRGAN processing failed")
        raise HTTPException(status_code=500, detail="AI image upscaling failed") from exc

    return Response(
        content=out_bytes,
        media_type="image/png",
        headers={"X-Image-Engine": f"Real-ESRGAN {scale}x (xinntao/Real-ESRGAN)"},
    )


@app.post("/api/webp")
async def api_webp(
    file: UploadFile = File(...),
    quality: int = Form(default=82),
    x_worker_secret: str | None = Header(default=None),
):
    _verify_secret(x_worker_secret)
    if not 1 <= quality <= 100:
        raise HTTPException(status_code=400, detail="WebP quality must be between 1 and 100")
    data = await _read_and_validate(file)
    try:
        async with INFERENCE_SEMAPHORE:
            out_bytes = await asyncio.to_thread(convert_image_to_webp, data, quality)
        _validate_output(out_bytes)
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("WebP processing failed")
        raise HTTPException(status_code=500, detail="WebP conversion failed") from exc

    return Response(
        content=out_bytes,
        media_type="image/webp",
        headers={"X-Image-Engine": "Pillow (python-pillow/Pillow)"},
    )
