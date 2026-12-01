#!/usr/bin/env python3
"""Local authenticated relay for tools whose sandbox cannot reach public RPCs."""

from __future__ import annotations

import os
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ENV = {}


def load_env():
    for raw in (ROOT / ".env").read_text().splitlines():
        line = raw.strip()
        if line and not line.startswith("#") and "=" in line:
            key, value = line.split("=", 1)
            ENV[key] = value
    ENV["AUGUR_PUBLIC_URL"] = os.environ.get("AUGUR_PUBLIC_URL", "https://augur-ochre.vercel.app")


class Handler(BaseHTTPRequestHandler):
    def do_POST(self):
        network = self.path.strip("/")
        if network not in {"base", "lasna"}:
            self.send_error(404)
            return
        length = int(self.headers.get("content-length", "0"))
        if length <= 0 or length > 256_000:
            self.send_error(400)
            return
        body = self.rfile.read(length)
        request = urllib.request.Request(
            f"{ENV['AUGUR_PUBLIC_URL']}/api/rpc/{network}",
            data=body,
            headers={"content-type": "application/json", "authorization": f"Bearer {ENV['CRON_SECRET']}"},
        )
        try:
            with urllib.request.urlopen(request, timeout=60) as response:
                payload = response.read()
                status = response.status
                content_type = response.headers.get("content-type", "application/json")
        except urllib.error.HTTPError as error:
            payload = error.read()
            status = error.code
            content_type = "application/json"
        except Exception as error:
            payload = str(error).encode()
            status = 502
            content_type = "text/plain"
        self.send_response(status)
        self.send_header("content-type", content_type)
        self.send_header("content-length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def log_message(self, _format, *_args):
        return


def main():
    load_env()
    port = int(os.environ.get("RPC_PROXY_PORT", "18545"))
    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    print(f"authenticated local RPC relay ready on 127.0.0.1:{port}", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()
