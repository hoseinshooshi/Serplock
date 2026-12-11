"""
Pillow WebP Processor (https://github.com/python-pillow/Pillow)
"""
import io
from PIL import Image, ImageOps


def convert_image_to_webp(image_bytes: bytes, quality: int = 82) -> bytes:
    quality = max(1, min(100, int(quality)))
    with Image.open(io.BytesIO(image_bytes)) as img:
        img = ImageOps.exif_transpose(img)
        has_alpha = (
            img.mode in ("RGBA", "LA", "PA")
            or ("A" in img.getbands())
            or ("transparency" in img.info)
        )
        target_mode = "RGBA" if has_alpha else "RGB"
        if img.mode != target_mode:
            img = img.convert(target_mode)

        buf = io.BytesIO()
        img.save(buf, format="WEBP", quality=quality, method=4)
        return buf.getvalue()
