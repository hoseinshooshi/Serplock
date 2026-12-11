"""
AI Image Upscaler Processor using Real-ESRGAN (https://github.com/xinntao/Real-ESRGAN)
Uses official RealESRGANer and RRDBNet models without reimplementing upscaling algorithms.
"""
import io
import os
import numpy as np
from PIL import Image
from basicsr.archs.rrdbnet_arch import RRDBNet
from realesrgan import RealESRGANer

_upsamplers = {}

MODEL_URLS = {
    2: "https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.1/RealESRGAN_x2plus.pth",
    4: "https://github.com/xinntao/Real-ESRGAN/releases/download/v0.1.0/RealESRGAN_x4plus.pth",
}


def _get_upsampler(scale: int) -> RealESRGANer:
    scale = 4 if int(scale) == 4 else 2
    if scale in _upsamplers:
        return _upsamplers[scale]

    model_dir = os.environ.get("REALESRGAN_WEIGHTS_DIR", "/tmp/realesrgan_weights")
    os.makedirs(model_dir, exist_ok=True)
    model_name = f"RealESRGAN_x{scale}plus.pth"
    model_path = os.path.join(model_dir, model_name)

    if not os.path.exists(model_path):
        import urllib.request
        urllib.request.urlretrieve(MODEL_URLS[scale], model_path)

    model = RRDBNet(
        num_in_ch=3,
        num_out_ch=3,
        num_feat=64,
        num_block=23,
        num_grow_ch=32,
        scale=scale,
    )

    upsampler = RealESRGANer(
        scale=scale,
        model_path=model_path,
        model=model,
        tile=256,
        tile_pad=10,
        pre_pad=0,
        half=False,
    )
    _upsamplers[scale] = upsampler
    return upsampler


def upscale_image_realesrgan(image_bytes: bytes, scale: int = 2) -> bytes:
    scale = 4 if int(scale) == 4 else 2
    with Image.open(io.BytesIO(image_bytes)) as img:
        has_alpha = img.mode in ("RGBA", "LA") or ("A" in img.getbands())
        rgba = img.convert("RGBA") if has_alpha else img.convert("RGB")
        np_img = np.array(rgba)

    # RealESRGANer expects BGR or BGRA uint8 numpy array
    if np_img.shape[2] == 4:
        bgra = np_img[:, :, [2, 1, 0, 3]]
        upsampler = _get_upsampler(scale)
        output, _ = upsampler.enhance(bgra, outscale=scale)
        rgba_out = output[:, :, [2, 1, 0, 3]]
        out_img = Image.fromarray(rgba_out, mode="RGBA")
    else:
        bgr = np_img[:, :, ::-1]
        upsampler = _get_upsampler(scale)
        output, _ = upsampler.enhance(bgr, outscale=scale)
        rgb_out = output[:, :, ::-1]
        out_img = Image.fromarray(rgb_out, mode="RGB")

    buf = io.BytesIO()
    out_img.save(buf, format="PNG")
    return buf.getvalue()
