#!/usr/bin/env python3
"""Build the browser app with Vite+ (web/vite.config.js) after make and npm ci --prefix web.

Kept for existing habits; equivalent to `npm run build --prefix web`. The build
stages the ROM and emulator, bundles web/src, fingerprints the offline shell
into dist/sw.mjs and Brotli-compresses the runtime. Publish with tools/host_web.py.
"""
import pathlib,subprocess
subprocess.run(['npm','run','build','--prefix',str(pathlib.Path(__file__).resolve().parents[1]/'web')],check=True)
