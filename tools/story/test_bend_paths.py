"""Check the real Bend gate rejects a blocked cell, not just stale hashes.
Run with: uv run --with pillow python tools/story/test_bend_paths.py
"""
import os
from pathlib import Path
import re
import subprocess
import tempfile
from prove_map_path import export, verify, BEND

with tempfile.TemporaryDirectory(prefix='bend-map-test-') as tmp:
    folder=export('OldaleTown',(10,19),(6,17),Path(tmp)/'proof')
    print(verify(folder).strip())
    laws=folder/'LAWS.bend';source=laws.read_text()
    # Keep the proof unchanged; set the collision bits on its first cell.
    broken=re.sub(r'(Model.cell\(\d+, \d+, \d+, \d+, )(\d+)',lambda m:m[1]+str(int(m[2])|3072),source,count=1)
    assert broken!=source;laws.write_text(broken)
    try:verify(folder)
    except ValueError as e:assert 'Modified certificate' in str(e)
    else:raise AssertionError('Modified export accepted')
    # Bypass the hash guard deliberately to test Bend itself.
    result=subprocess.run([str(BEND),str(folder/'PROOF.bend'),'--verdict'],capture_output=True,text=True,
                          env={**os.environ,'BEND_NO_TELEMETRY':'1'},timeout=120)
    assert 'SOME PROOFS FAIL' in result.stdout+result.stderr
    assert 'ALL PROOFS CHECK' not in result.stdout
    print('PASS: actual Oldale route verifies; changed-certificate guard rejects tampering; Bend rejects a wall substituted into the witness')
