"""
Background Remover Processor using rembg (https://github.com/danielgatis/rembg)
"""
import io
from rembg import remove, new_session

_session = None


def _get_session():
    global _session
    if _session is None:
        _session = new_session("u2net")
    return _session


def remove_background_png(image_bytes: bytes) -> bytes:
    output = remove(
        image_bytes,
        session=_get_session(),
        alpha_matting=False,
    )
    if isinstance(output, (bytes, bytearray)):
        return bytes(output)
    buf = io.BytesIO()
    output.save(buf, format="PNG")
    return buf.getvalue()
