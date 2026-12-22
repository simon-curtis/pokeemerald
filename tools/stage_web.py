"""Copy and validate a complete web release before it can replace the live app."""
import hashlib
import json
from pathlib import Path
import re
import shutil
import tempfile


def stage(source, releases):
    source, releases = Path(source), Path(releases)
    releases.mkdir(parents=True, exist_ok=True)
    target = Path(tempfile.mkdtemp(prefix='release-', dir=releases))
    try:
        shutil.copytree(source, target, dirs_exist_ok=True)
        worker = (target / 'sw.mjs').read_text()
        match = re.search(r'^const ASSETS = (.*);$', worker, re.M)
        if not match:
            raise ValueError('Missing offline asset manifest; run npm run build --prefix web')
        for url, expected in json.loads(match[1]).items():
            path = target / ('index.html' if url == '/' else url.lstrip('/'))
            if hashlib.sha256(path.read_bytes()).hexdigest() != expected:
                raise ValueError(f'Unbuilt or changing web asset: {url}. Rebuild before publishing.')
        build = json.loads((target / 'build.json').read_text())
        if hashlib.sha256((target / 'game.gba').read_bytes()).hexdigest() != build['sha256']:
            raise ValueError('ROM differs from its build manifest')
        return target
    except BaseException:
        shutil.rmtree(target)
        raise
