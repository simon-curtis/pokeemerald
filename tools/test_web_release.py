"""A live release must survive checkout edits; mismatched builds cannot publish."""
import hashlib
import json
from pathlib import Path
import tempfile
import unittest
from stage_web import stage

class ReleaseTest(unittest.TestCase):
    def test_snapshot_and_rejected_updates(self):
        with tempfile.TemporaryDirectory() as tmp:
            source=Path(tmp)/'source';source.mkdir();releases=Path(tmp)/'releases'
            html=b'<h1>Verified release</h1>';rom=b'test cartridge'
            (source/'index.html').write_bytes(html)
            (source/'game.gba').write_bytes(rom)
            (source/'build.json').write_text(json.dumps({'sha256':hashlib.sha256(rom).hexdigest()}))
            (source/'sw.mjs').write_text('const ASSETS = '+json.dumps({'/':hashlib.sha256(html).hexdigest()})+';\n')
            live=stage(source,releases)
            for filename,original in [('index.html',html),('game.gba',rom)]:
                with self.subTest(filename=filename):
                    (source/filename).write_bytes(b'unpublished edit')
                    self.assertEqual((live/filename).read_bytes(),original)
                    with self.assertRaises(ValueError):stage(source,releases)
                    self.assertEqual(list(releases.iterdir()),[live])
                    (source/filename).write_bytes(original)

if __name__=='__main__':unittest.main()
