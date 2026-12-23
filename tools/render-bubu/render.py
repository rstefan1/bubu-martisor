#!/usr/bin/env python3
"""Renders Bubu's poses (assets/bubu/*.png) from the 3D model of bubu-christmas.

The game shows Bubu as pictures: an old phone copies a picture for free, but
would struggle with a 3D model. Needs the repository `bubu-christmas` next to
this one, Python Playwright with Chromium, and Pillow. PNG and not WebP: the
old iPads stopped at iOS 12 cannot open WebP.

    python3 tools/render-bubu/render.py
"""

import base64
import functools
import http.server
import io
import pathlib
import threading

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / 'assets' / 'bubu'
FLY = 440       # pixels of one flying frame
STILL = 380     # pixels of one standing frame


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def sheet(images, size):
    """Puts the frames side by side and reduces them to 256 colours."""
    strip = Image.new('RGBA', (size * len(images), size))
    for i, image in enumerate(images):
        strip.paste(image.resize((size, size), Image.LANCZOS), (i * size, 0))
    return strip.quantize(256, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.FLOYDSTEINBERG)


def main():
    handler = functools.partial(Quiet, directory=str(ROOT.parent))
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{server.server_port}/{ROOT.name}/tools/render-bubu/'
    with sync_playwright() as p:
        browser = p.chromium.launch(args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        page = browser.new_page()
        page.on('pageerror', lambda e: print('page error:', e))
        page.goto(base)
        page.wait_for_function('window.ready', timeout=120000)

        def shoot(name):
            data = page.evaluate('name => shoot(name)', name)
            return Image.open(io.BytesIO(base64.b64decode(data.split(',')[1]))).convert('RGBA')

        OUT.mkdir(parents=True, exist_ok=True)
        for name, frames, size in [
            ('fly', [f'fly-{i}' for i in range(6)], FLY),
            ('joy', [f'joy-{i}' for i in range(6)], FLY),
            ('still', ['front', 'blink', 'happy', 'wow'], STILL),
        ]:
            path = OUT / f'{name}.png'
            sheet([shoot(f) for f in frames], size).save(path, optimize=True)
            print(path.relative_to(ROOT), path.stat().st_size // 1024, 'KB')
        browser.close()
    server.shutdown()


if __name__ == '__main__':
    main()
