"""Preview the static site on loopback with fresh assets and compressed text."""

from functools import partial
from gzip import compress
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from urllib.parse import urlsplit


class PreviewHandler(SimpleHTTPRequestHandler):
    text_types = {".html", ".css", ".js", ".mjs", ".svg", ".txt", ".xml"}

    def send_head(self):
        path = Path(self.translate_path(self.path))
        if urlsplit(self.path).path.endswith("/"):
            path = path / "index.html"
        if path.suffix not in self.text_types or not path.is_file():
            return super().send_head()

        # A second edit within one second can have the same Last-Modified header.
        try:
            data = path.read_bytes()
        except OSError:
            return super().send_head()
        encodings = self.headers.get("Accept-Encoding", "").lower().split(",")
        use_gzip = any(item.strip() == "gzip" for item in encodings)
        if use_gzip:
            data = compress(data, compresslevel=5, mtime=0)

        self.send_response(200)
        self.send_header("Content-Type", self.guess_type(str(path)))
        self.send_header("Vary", "Accept-Encoding")
        if use_gzip:
            self.send_header("Content-Encoding", "gzip")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        return BytesIO(data)

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


class PreviewServer(ThreadingHTTPServer):
    request_queue_size = 128


if __name__ == "__main__":
    root = Path(__file__).resolve().parent.parent
    handler = partial(PreviewHandler, directory=str(root))
    with PreviewServer(("127.0.0.1", 4173), handler) as server:
        print("Preview: http://127.0.0.1:4173/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
