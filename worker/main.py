"""
Dedicated FastAPI Image Processing Worker
Hosts rembg, Real-ESRGAN, and Pillow outside Vercel serverless limits.
"""
import io
import os
import time
import tempfile
from fastapi import FastAPI, File, Form, Header, HTTPException, UploadFile
from fastapi.responses import Response
from PIL import Image

from processors.pillow_webp_processor import convert_image_to_webp
from processors.rembg_processor import remove_background_png
from processors.realesrgan_processor import upscale_image_realesrgan

MAX_FILE_BYTES = 15 * 1024 * 1024
MAX_DIMENSION = 8192
WORKER_SECRET = os.environ.get("IMAGE_WORKER_SECRET", "").strip()

app = FastAPI(title="SEO Workspace Image Processing Worker", version="1.0.0")


def _verify_secret(x_worker_secret: str | None):
    if WORKER_SECRET and x_worker_secret != WORKER_SECRET:
        raise HTTPException(status_code=401, detail="Invalid worker secret")


async def _read_and_validate(file: UploadFile) -> bytes:
    data = await file.read()
    if not data:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")
    if len(data) > MAX_FILE_BYTES:
        raise HTTPException(status_code=413, detail="File exceeds 15 MB limit")

    try:
        with Image.open(io.BytesIO(data)) as img:
            img.verify()
        with Image.open(io.BytesIO(data)) as img:
            if img.width > MAX_DIMENSION or img.height > MAX_DIMENSION:
                raise HTTPException(
                    status_code=400,
                    detail=f"Image dimensions ({img.width}x{img.height}) exceed {MAX_DIMENSION}px limit",
                )
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Invalid image file: {exc}")

    return data


@app.get("/health")
def health():
    return {"ok": True, "engines": ["rembg", "Real-ESRGAN", "Pillow"]}


@app.post("/api/rembg")
async def api_rembg(
    file: UploadFile = File(...),
    x_worker_secret: str | None = Header(default=None),
):
    _verify_secret(x_worker_secret)
    data = await _read_and_validate(file)
    try:
        with tempfile.NamedTemporaryFile(delete=True) as tmp:
            tmp.write(data)
            tmp.flush()
            out_bytes = remove_background_png(data)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"rembg processing error: {exc}")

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
    data = await _read_and_validate(file)
    try:
        out_bytes = upscale_image_realesrgan(data, scale=scale)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Real-ESRGAN processing error: {exc}")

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
    data = await _read_and_validate(file)
    try:
        out_bytes = convert_image_to_webp(data, quality=quality)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Pillow WebP processing error: {exc}")

    return Response(
        content=out_bytes,
        media_type="image/webp",
        headers={"X-Image-Engine": "Pillow (python-pillow/Pillow)"},
    )
