#!/usr/bin/env python3
"""Serves MaisonSucre.html as a forced download.

Long-pressing (mobile) or clicking (desktop) the link saves the file instead of
trying to render it. Deliberately permissive about Host/Origin because it is
reached through the Arena preview proxy, and deliberately NOT serving the
playable game — port 8080 keeps doing that.
"""
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FILE = os.path.join(ROOT, 'MaisonSucre.html')
NAME = 'MaisonSucre.html'
PORT = 8081


class Handler(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'

    def _send(self, body=False):
        try:
            with open(FILE, 'rb') as fh:
                data = fh.read()
        except OSError as exc:
            self.send_error(500, f'cannot read artifact: {exc}')
            return
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(data)))
        # the important bit: save, don't render
        self.send_header('Content-Disposition', f'attachment; filename="{NAME}"; filename*=UTF-8\'\'{NAME}')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        if body:
            self.wfile.write(data)

    def do_GET(self):
        path = self.path.split('?', 1)[0]
        if path in ('/', '/MaisonSucre.html', '/download'):
            self._send(body=True)
        elif path == '/healthz':
            payload = b'ok'
            self.send_response(200)
            self.send_header('Content-Type', 'text/plain')
            self.send_header('Content-Length', str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)
        else:
            self.send_error(404, 'only the single-file game is served here')

    def do_HEAD(self):
        self._send(body=False)

    def log_message(self, fmt, *args):
        print('%s - %s' % (self.address_string(), fmt % args), flush=True)


if __name__ == '__main__':
    if not os.path.exists(FILE):
        raise SystemExit(f'missing {FILE} — run `npm run build` first')
    print(f'serving {NAME} ({os.path.getsize(FILE):,} bytes) as a download on 0.0.0.0:{PORT}', flush=True)
    ThreadingHTTPServer(('0.0.0.0', PORT), Handler).serve_forever()
