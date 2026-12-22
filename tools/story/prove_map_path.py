"""Export and check a concrete dry-land route with Bend 2.0.39.

Usage: uv run --with pillow python tools/story/prove_map_path.py OldaleTown 10,19 6,17 /tmp/oldale-proof
Python finds a witness; Bend independently checks each witness cell and step.
The trusted exporter reads actual map blocks, behavior attributes and NPCs.
Certificates describe static terrain, not scripts, NPC motion, or engine code.
"""
import argparse
from collections import deque
import json
import os
from pathlib import Path
import shutil
import subprocess
from map_tools import load, digest, context_digest
from map_workshop import ROOT, tileset, words

MODEL=Path(__file__).parent/'bend/Model.bend'
BEND=Path.home()/'.local/share/pokemon-bend/bin/bend'

def export(name,start,goal,out):
    m,l,blocks=load(name);w,h=l['width'],l['height']
    attrs=[words(tileset(l[key]).relative_to(ROOT)/'metatile_attributes.bin') for key in ['primary_tileset','secondary_tileset']]
    occupied={(e['x'],e['y']) for e in m['object_events']}
    def info(p):
        x,y=p
        if not 0<=x<w or not 0<=y<h:raise ValueError('Endpoint outside map')
        block=blocks[y*w+x];tile=block&1023
        return block,attrs[tile>=512][tile%512]&255,p in occupied
    def allowed(p):
        x,y=p
        if not 0<=x<w or not 0<=y<h:return False
        block,behavior,npc=info(p)
        return not block&3072 and block&61440==12288 and behavior in (0,2,3) and not npc
    if not allowed(start) or not allowed(goal):raise ValueError('Endpoint outside conservative walkable model')
    previous={start:None};q=deque([start])
    while q and goal not in previous:
        x,y=q.popleft()
        for p in [(x+1,y),(x-1,y),(x,y+1),(x,y-1)]:
            if p not in previous and allowed(p):previous[p]=(x,y);q.append(p)
    if goal not in previous:raise ValueError('No path in conservative model; review map or use a richer model')
    path=[];p=goal
    while p is not None:path.append(p);p=previous[p]
    path.reverse()
    out=Path(out);out.mkdir(parents=True,exist_ok=False);shutil.copyfile(MODEL,out/'Model.bend')
    laws=['import Base','import ./Model.bend as Model',''];proofs=['import Base','import ./LAWS.bend as Laws','']
    for i,p in enumerate(path):
        block,behavior,npc=info(p)
        laws += [f'law cell_{i}:',f'  {{Model.cell({p[0]}, {p[1]}, {w}, {h}, {block}, {behavior}, {"True" if npc else "False"}{{}}) == True{{}} : Bool}}','']
        proofs += [f'def Laws.cell_{i}():','  {==}','']
        if i:
            a,b=path[i-1]
            laws += [f'law step_{i}:',f'  {{Model.adjacent({a}, {b}, {p[0]}, {p[1]}) == True{{}} : Bool}}','']
            proofs += [f'def Laws.step_{i}():','  {==}','']
    # Exact named endpoints are retained in the manifest and witness list.
    (out/'LAWS.bend').write_text('\n'.join(laws));(out/'PROOF.bend').write_text('\n'.join(proofs))
    files={l['blockdata_filepath'],f'data/maps/{name}/map.json','data/layouts/layouts.json'}
    files.update(str(tileset(l[k]).relative_to(ROOT)/'metatile_attributes.bin') for k in ['primary_tileset','secondary_tileset'])
    manifest=dict(map=name,start=start,goal=goal,path=path,context=context_digest(name),
                  inputs={p:digest((ROOT/p).read_bytes()) for p in sorted(files)},
                  certificates={p:digest((out/p).read_bytes()) for p in ['Model.bend','LAWS.bend','PROOF.bend']},
                  scope='Static ordinary/grass ground at elevation 3; all initially placed NPCs treated as obstacles. No runtime-script or moving-NPC guarantee.')
    (out/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
    return out

def verify(out,bend=BEND):
    out=Path(out);m=json.loads((out/'manifest.json').read_text())
    if digest(MODEL.read_bytes())!=m['certificates']['Model.bend']:raise ValueError('Model changed; export again')
    if m['context']!=context_digest(m['map']):raise ValueError('Stale map/scripts')
    for file,sha in m['inputs'].items():
        if digest((ROOT/file).read_bytes())!=sha:raise ValueError('Stale map input: '+file)
    for file,sha in m['certificates'].items():
        if digest((out/file).read_bytes())!=sha:raise ValueError('Modified certificate: '+file)
    r=subprocess.run([str(bend),str((out/'PROOF.bend').resolve()),'--verdict'],text=True,capture_output=True,
                     env={**os.environ,'BEND_NO_TELEMETRY':'1'},timeout=120)
    (out/'verdict.log').write_text(r.stdout+r.stderr)
    if r.returncode or 'ALL PROOFS CHECK' not in r.stdout:raise RuntimeError(r.stdout+r.stderr)
    return r.stdout

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('map');p.add_argument('start');p.add_argument('goal');p.add_argument('output')
    p.add_argument('--bend',type=Path,default=BEND);a=p.parse_args()
    xy=lambda s:tuple(map(int,s.split(',')))
    folder=export(a.map,xy(a.start),xy(a.goal),a.output)
    print(verify(folder,a.bend))
