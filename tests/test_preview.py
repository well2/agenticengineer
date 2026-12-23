"""Loopback checks for the same handler used by the local preview."""

import unittest
from functools import partial
from gzip import decompress
from http.client import HTTPConnection
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

from tools.preview import PreviewHandler, PreviewServer


class QuietHandler(PreviewHandler):
    def log_message(self, *args):
        pass


class PreviewTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        temp = TemporaryDirectory()
        cls.addClassCleanup(temp.cleanup)
        cls.root = Path(temp.name)
        (cls.root / "forge").mkdir()
        (cls.root / "forge/index.html").write_bytes(b"<h1>Forge</h1>")
        (cls.root / "card.jpg").write_bytes(b"binary")
        handler = partial(QuietHandler, directory=str(cls.root))
        cls.server = PreviewServer(("127.0.0.1", 0), handler)
        cls.addClassCleanup(cls.server.server_close)
        thread = Thread(target=cls.server.serve_forever, kwargs={"poll_interval": 0.02})
        thread.start()
        cls.addClassCleanup(thread.join)
        cls.addClassCleanup(cls.server.shutdown)

    def request(self, path, method="GET", encoding="gzip, br", **headers):
        client = HTTPConnection(*self.server.server_address, timeout=3)
        try:
            client.request(method, path, headers={"Accept-Encoding": encoding, **headers})
            response = client.getresponse()
            return response.status, response.headers, response.read()
        finally:
            client.close()

    def test_compressed_index_and_head_match(self):
        status, headers, body = self.request("/forge/?preview")
        self.assertEqual(status, 200)
        self.assertEqual(headers["Cache-Control"], "no-cache")
        self.assertEqual(headers["Content-Encoding"], "gzip")
        self.assertEqual(headers["Vary"], "Accept-Encoding")
        self.assertEqual(headers["Content-Type"], "text/html")
        self.assertEqual(decompress(body), b"<h1>Forge</h1>")
        status, head, body_head = self.request("/forge/", "HEAD")
        self.assertEqual(status, 200)
        self.assertEqual(int(head["Content-Length"]), len(body))
        self.assertEqual(body_head, b"")

    def test_plain_text_and_same_second_edits(self):
        for content in [b"one", b"two"]:
            (self.root / "demo.js").write_bytes(content)
            status, headers, body = self.request(
                "/demo.js?v=1", encoding="br, gzip;q=0",
                **{"If-Modified-Since": "Fri, 01 Jan 2100 00:00:00 GMT"},
            )
            self.assertEqual(status, 200)
            self.assertIsNone(headers["Content-Encoding"])
            self.assertEqual(headers["Vary"], "Accept-Encoding")
            self.assertEqual(body, content)

    def test_binary_assets_stay_uncompressed(self):
        status, headers, body = self.request("/card.jpg")
        self.assertEqual(status, 200)
        self.assertIsNone(headers["Content-Encoding"])
        self.assertEqual(body, b"binary")

    def test_directory_redirect_and_missing_files_keep_standard_responses(self):
        status, headers, _ = self.request("/forge?test")
        self.assertEqual(status, 301)
        self.assertEqual(headers["Location"], "/forge/?test")
        for path in ["/missing.css", "/forge/index.html/"]:
            self.assertEqual(self.request(path)[0], 404)
