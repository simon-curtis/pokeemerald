"""Refresh the ROM on an existing local tunnel and verify the public download.

Uses the existing tunnel state; starts no server and serves no source files.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import tempfile
import time
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--state', type=Path, default=Path('/tmp/pokemon-rom-tunnel-state.json'))
parser.add_argument('--filename', default='pokeemerald.gba', help='Distinct public ROM filename')
args = parser.parse_args()
if Path(args.filename).name != args.filename or not args.filename.endswith('.gba'):
    parser.error('--filename must be a plain .gba filename')
state = json.loads(args.state.read_text())
rom = (ROOT / 'pokeemerald.gba').read_bytes()
assert len(rom) == 16 * 1024 * 1024, 'Unexpected ROM size; build before publishing'
public = Path(state['root']) / 'public'
assert public.is_dir(), 'Existing public directory is missing'
with tempfile.NamedTemporaryFile(dir=public, prefix='.rom-', delete=False) as f:
    temporary = Path(f.name)
    f.write(rom)
try:
    os.replace(temporary, public / args.filename)
finally:
    temporary.unlink(missing_ok=True)
url = state['url'].split('?', 1)[0].rsplit('/', 1)[0] + '/' + args.filename + '?build=' + str(time.time_ns())
with urllib.request.urlopen(url, timeout=45) as response:
    downloaded = response.read(len(rom) + 1)
digest = hashlib.sha256(rom).hexdigest()
assert hashlib.sha256(downloaded).hexdigest() == digest, 'Public ROM does not match local build'
progress = ROOT / 'tools/story/progress.json'
record = json.loads(progress.read_text())
record['verification']['published_build'] = url
record['verification']['published_sha256'] = digest
progress.write_text(json.dumps(record, indent=2) + '\n')
Path('/tmp/pokemon-story-latest-url').write_text(url + '\n')
print(url)
print('Verified public ROM SHA256: ' + digest)
