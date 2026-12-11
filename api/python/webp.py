"""
Vercel Python Serverless Function: WebP Converter using Pillow (python-pillow/Pillow).
Preserves alpha channel transparency and validates dimensions & file size.
"""
import io
import json
import cgi
from http.server import BaseHTTPRequestHandler
from PIL import Image, ImageOps

MAX_BYTES = 15 * 1024 * 1024
MAX_DIM = 8192


class handler(BaseHTTPRequestHandler):
    def do_POST(self):
        content_type = self.headers.get("Content-Type", "")
        if "multipart/form-data" not in content_type:
            self._send_json(400, {"error": "Expected multipart/form-data"})
            return

        content_length = int(self.headers.get("Content-Length", "0"))
        if content_length <= 0 or content_length > MAX_BYTES:
            self._send_json(413, {"error": "File size exceeds 15 MB limit"})
            return

        body = self.rfile.read(content_length)
        environ = {
            "REQUEST_METHOD": "POST",
            "CONTENT_TYPE": content_type,
            "CONTENT_LENGTH": str(len(body)),
        }
        form = cgi.FieldStorage(
            fp=io.BytesIO(body),
            headers=self.headers,
            environ=environ,
        )

        if "file" not in form:
            self._send_json(400, {"error": "Missing 'file' field"})
            return

        file_item = form["file"]
        raw_bytes = file_item.file.read()
        quality_raw = form.getvalue("quality", "82")
        try:
            quality = max(1, min(100, int(quality_raw)))
        except ValueError:
            quality = 82

        try:
            with Image.open(io.BytesIO(raw_bytes)) as img:
                img = ImageOps.exif_transpose(img)
                if img.width > MAX_DIM or img.height > MAX_DIM:
                    self._send_json(400, {"error": f"Dimensions exceed {MAX_DIM}px"})
                    return
                if img.mode not in ("RGB", "RGBA"):
                    has_alpha = "A" in img.getbands() or "transparency" in img.info
                    img = img.convert("RGBA" if has_alpha else "RGB")

                out = io.BytesIO()
                img.save(out, format="WEBP", quality=quality, method=4)
                webp_bytes = out.getvalue()
        except Exception as exc:
            self._send_json(400, {"error": f"Failed to convert image: {exc}"})
            return

        self.send_response(200)
        self.send_header("Content-Type", "image/webp")
        self.send_header("X-Image-Engine", "Pillow (python-pillow/Pillow)")
        self.send_header("Content-Length", str(len(webp_bytes)))
        self.end_headers()
        self.wfile.write(webp_bytes)

    def _send_json(self, status_code: int, payload: dict):
        data = json.dumps(payload).encode("utf-8")
        self.send_response(status_code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)
