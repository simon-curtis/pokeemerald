#!/usr/bin/env python3
"""Replace this project's existing static ROM host with the browser room server.

Run `make -j8`, `npm ci --prefix web`, and `npm run build --prefix web` first.
Publishes a verified snapshot; checkout edits cannot change the running release.
Keeps the Cloudflare tunnel (and therefore browser save origin) unchanged.
"""
import json,os,pathlib,shutil,signal,subprocess,time,urllib.request
from stage_web import stage
root=pathlib.Path(__file__).resolve().parents[1]
state_path=pathlib.Path('/tmp/pokemon-rom-tunnel-state.json')
state=json.loads(state_path.read_text())
node=shutil.which('node');assert node,'Node.js is required'
# Finish and validate the entire release before stopping the current server.
release=stage(root/'web/dist', pathlib.Path(state['root'])/'web-releases')
build=json.loads((release/'build.json').read_text())
pid=state['server_pid']
cmd=pathlib.Path(f'/proc/{pid}/cmdline').read_bytes().split(b'\0')
# The live server may predate the TypeScript move and still be server.mjs.
assert any(b'http.server'==a or b'web/server.mjs' in a or b'web/server.ts' in a for a in cmd), 'Existing server PID does not belong to a known host'
assert str(state['port']).encode() in cmd or any(b'web/server.mjs' in a or b'web/server.ts' in a for a in cmd)
log=open('/tmp/pokemon-web-server.log','ab',buffering=0)
os.kill(pid,signal.SIGTERM)
for _ in range(50):
 try:
  with urllib.request.urlopen(f"http://127.0.0.1:{state['port']}/api/health",timeout=.1):pass
 except Exception:break
 time.sleep(.1)
process=subprocess.Popen([node,str(root/'web/server.ts')],cwd=root,env={**os.environ,'PORT':str(state['port']),'PUBLIC_ROOT':str(release),'LEGACY_ROOT':str(pathlib.Path(state['root'])/'public')},stdin=subprocess.DEVNULL,stdout=log,stderr=log,start_new_session=True)
for _ in range(50):
 if process.poll() is not None:raise RuntimeError('Room server exited; inspect /tmp/pokemon-web-server.log')
 try:
  with urllib.request.urlopen(f"http://127.0.0.1:{state['port']}/api/health",timeout=1) as response:health=json.load(response)
  if health['build']==build['sha256']:break
 except Exception:pass
 time.sleep(.2)
else:raise RuntimeError('Room server did not become healthy')
state['server_pid']=process.pid
state['web_root']=str(release)
state_path.write_text(json.dumps(state))
print(state['url'].rsplit('/',1)[0]+'/')
