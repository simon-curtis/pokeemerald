"""Map design utilities: inventory, inspect, atlas, validate, stage and apply.

Staged edits never touch game files. Apply requires the original SHA256 and
backs up the original bytes. Geometry checks are conservative diagnostics,
not proof of scripted movement, ledges, Surf, bike puzzles or story progression.
Run with: uv run --with pillow python tools/story/map_tools.py --help
"""
import argparse
from collections import deque
import hashlib
import json
from pathlib import Path
import re
import struct
import tempfile
import os
from PIL import Image, ImageDraw
from map_workshop import ROOT, LAYOUTS, art, words

KINDS = ('warp_events', 'coord_events', 'object_events', 'bg_events')

def digest(data):
    return hashlib.sha256(data).hexdigest()

def load(name):
    if not re.fullmatch(r'[A-Za-z0-9_]+', name):
        raise ValueError('Invalid map name')
    m = json.loads((ROOT/'data/maps'/name/'map.json').read_text())
    l = LAYOUTS[m['layout']]
    return m, l, words(l['blockdata_filepath'])

def inventory():
    rows=[]
    for path in sorted((ROOT/'data/maps').glob('*/map.json')):
        m,l,b=load(path.parent.name)
        rows.append(dict(name=m['name'],id=m['id'],layout=m['layout'],width=l['width'],height=l['height'],
                         tilesets=[l['primary_tileset'],l['secondary_tileset']],
                         events={k:len(m.get(k,[])) for k in KINDS},connections=m.get('connections') or [],
                         sha256=digest((ROOT/l['blockdata_filepath']).read_bytes())))
    return rows

def context_digest(name):
    m,l,b=load(name)
    scripts=ROOT/'data/maps'/name/'scripts.inc'
    return digest(json.dumps([m,l],sort_keys=True).encode() + (scripts.read_bytes() if scripts.exists() else b''))

def inspect(name):
    m,l,b=load(name)
    scripts=ROOT/'data/maps'/name/'scripts.inc'
    refs=[]
    if scripts.exists():
        for i,line in enumerate(scripts.read_text().splitlines(),1):
            if re.search(r'\b(applymovement|setobjectxy|setobjectxyperm|setmetatile|warp|setwarp|setobjectmovementtype)',line):
                refs.append({'line':i,'text':line.strip()})
    return dict(map=m,layout=l,sha256=digest((ROOT/l['blockdata_filepath']).read_bytes()),
                tile_counts={f'{v:04x}':b.count(v) for v in sorted(set(b))},
                local_script_review=refs,
                caveat='Also review scripts elsewhere and C hooks; local references are not exhaustive.')

def validate(name, blocks=None):
    m,l,current=load(name);b=current if blocks is None else blocks
    w,h=l['width'],l['height'];errors=[];warnings=[]
    if len(b)!=w*h:
        return {'map':name,'errors':['Block count does not match dimensions'],'warnings':[]}
    atlas=art(l['primary_tileset'],l['secondary_tileset'])
    for i,v in enumerate(b):
        if v&1023 not in atlas: errors.append(f'Invalid metatile at {i%w},{i//w}: {v&1023}')
    def inside(x,y):return 0<=x<w and 0<=y<h
    def open_cell(x,y):return inside(x,y) and not b[y*w+x]&0xC00
    for kind in KINDS:
        for index,e in enumerate(m.get(kind,[])):
            x,y=e['x'],e['y']
            if not inside(x,y):
                errors.append(f'{kind}[{index}] outside map: {x},{y}');continue
            if kind=='coord_events' and not open_cell(x,y):
                warnings.append(f'Trigger {index} is on a collision tile: {x},{y}')
            if kind in ('warp_events','object_events') and not any(open_cell(x+dx,y+dy) for dx,dy in [(0,1),(0,-1),(1,0),(-1,0)]):
                warnings.append(f'{kind}[{index}] has no open adjacent tile: {x},{y}')
            if kind=='warp_events' and e['dest_map'] not in ('MAP_UNDEFINED','MAP_DYNAMIC'):
                target=next((r for r in inventory_cached() if r['id']==e['dest_map']),None)
                if target is None:errors.append(f'Unknown warp destination: {e["dest_map"]}')
                else:
                    warps=load(target['name'])[0]['warp_events'];n=e['dest_warp_id']
                    if isinstance(n,str) and n.isdigit():n=int(n)
                    if isinstance(n,int) and n!=255 and not 0<=n<len(warps):errors.append(f'Invalid destination warp: {e}')
    opposite={'up':'down','down':'up','left':'right','right':'left','dive':'emerge','emerge':'dive'}
    for c in m.get('connections') or []:
        target=next((r for r in inventory_cached() if r['id']==c['map']),None)
        if target is None:errors.append(f'Unknown connection: {c["map"]}');continue
        if not any(r['map']==m['id'] and r['direction']==opposite.get(c['direction']) for r in target['connections']):
            warnings.append(f'No reciprocal connection from {target["name"]}')
    # Flood fill is a topology warning only: collision-free tiles may still
    # require Surf, contain ledges, have incompatible heights or be script-gated.
    remaining={(x,y) for y in range(h) for x in range(w) if open_cell(x,y)};sizes=[]
    while remaining:
        start=remaining.pop();queue=deque([start]);size=0
        while queue:
            x,y=queue.popleft();size+=1
            for p in [(x+1,y),(x-1,y),(x,y+1),(x,y-1)]:
                if p in remaining:remaining.remove(p);queue.append(p)
        sizes.append(size)
    return dict(map=name,errors=errors,warnings=warnings,collision_free_components=sorted(sizes,reverse=True),
                caveat='Components ignore behavior, elevation, NPC state and script gates. Runtime traversal still required.')

from functools import lru_cache
inventory_cached=lru_cache(None)(inventory)

def atlas_image(name,out):
    m,l,b=load(name);tiles=art(l['primary_tileset'],l['secondary_tileset'])
    im=Image.new('RGB',(16*64,((len(tiles)+15)//16)*56),'#202020');d=ImageDraw.Draw(im)
    for i,(tile,pic) in enumerate(sorted(tiles.items())):
        x,y=(i%16)*64,(i//16)*56
        im.paste(pic.resize((32,32),Image.Resampling.NEAREST),(x,y));d.text((x,y+34),f'{tile:03X}',fill='white')
    im.save(out)

def stage(plan_path,out):
    plan=json.loads(Path(plan_path).read_text());name=plan['map'];m,l,b=load(name)
    original=(ROOT/l['blockdata_filepath']).read_bytes()
    if plan['sha256']!=digest(original):raise ValueError('Stale plan: source map changed')
    w,h=l['width'],l['height'];before=b.copy();protected=set()
    for kind in KINDS:
        for e in m.get(kind,[]):
            for dx in range(-1,2):
                for dy in range(-1,2):protected.add((e['x']+dx,e['y']+dy))
    def cell(x,y):
        if not 0<=x<w or not 0<=y<h:raise ValueError(f'Edit outside map: {x},{y}')
        return y*w+x
    for op in plan['operations']:
        x,y,width,height=op['rect']
        if width<=0 or height<=0:raise ValueError('Rectangle must have positive dimensions')
        if op['kind']=='stamp':
            sm,sl,sb=load(op['source_map']);sx,sy=op['source_xy']
            if (sl['primary_tileset'],sl['secondary_tileset'])!=(l['primary_tileset'],l['secondary_tileset']):
                raise ValueError('Stamp requires matching tilesets')
            if sx<0 or sy<0 or sx+width>sl['width'] or sy+height>sl['height']:raise ValueError('Source rectangle outside map')
        elif op['kind']!='fill':raise ValueError('Unknown operation')
        for dy in range(height):
            for dx in range(width):
                tx,ty=x+dx,y+dy;i=cell(tx,ty)
                value=int(op['block'],0) if op['kind']=='fill' else sb[(sy+dy)*sl['width']+sx+dx]
                if not 0<=value<=65535:raise ValueError('Invalid packed block')
                if value!=b[i] and ((tx,ty) in protected or tx in (0,w-1) or ty in (0,h-1)):
                    raise ValueError(f'Protected event/connection boundary at {tx},{ty}; relocate events and review scripts explicitly first')
                b[i]=value
    report=validate(name,b)
    if report['errors']:raise ValueError(report['errors'])
    out=Path(out);out.mkdir(parents=True,exist_ok=False)
    raw=struct.pack('<'+'H'*len(b),*b)
    (out/'map.bin').write_bytes(raw);(out/'original.bin').write_bytes(original)
    report.update(map=name,source=l['blockdata_filepath'],source_sha256=digest(original),context_sha256=context_digest(name),candidate_sha256=digest(raw),
                  changed_cells=sum(a!=z for a,z in zip(before,b)),plan=plan)
    (out/'report.json').write_text(json.dumps(report,indent=2)+'\n')
    # Exact before/after composites use the same renderer as ordinary inspection.
    from map_workshop import render
    render(name,out/'before.png',True)
    render(name,out/'after.png',True,blocks=b)
    return report

def apply(folder):
    folder=Path(folder);r=json.loads((folder/'report.json').read_text());m,l,b=load(r['map'])
    target=ROOT/l['blockdata_filepath'];raw=(folder/'map.bin').read_bytes()
    if context_digest(r['map'])!=r['context_sha256']:raise ValueError('Map metadata/scripts changed; stage again')
    if digest(target.read_bytes())!=r['source_sha256']:raise ValueError('Stale source; stage again')
    if digest(raw)!=r['candidate_sha256']:raise ValueError('Staged candidate changed; stage again')
    if digest((folder/'original.bin').read_bytes())!=r['source_sha256']:raise ValueError('Backup does not match source')
    blocks=list(struct.unpack('<'+'H'*(len(raw)//2),raw))
    if validate(r['map'],blocks)['errors']:raise ValueError('Candidate validation failed')
    with tempfile.NamedTemporaryFile(dir=target.parent,delete=False) as f:f.write(raw);temp=f.name
    os.replace(temp,target)
    return {'applied':r['map'],'backup':str(folder/'original.bin')}

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__);sub=p.add_subparsers(dest='command',required=True)
    sub.add_parser('inventory')
    for command in ['inspect','validate']:
        q=sub.add_parser(command);q.add_argument('map')
    q=sub.add_parser('atlas');q.add_argument('map');q.add_argument('output')
    q=sub.add_parser('stage');q.add_argument('plan');q.add_argument('output')
    q=sub.add_parser('apply');q.add_argument('folder')
    a=p.parse_args()
    if a.command=='inventory':result=inventory()
    elif a.command=='inspect':result=inspect(a.map)
    elif a.command=='validate':result=validate(a.map)
    elif a.command=='atlas':atlas_image(a.map,a.output);result={'output':a.output}
    elif a.command=='stage':result=stage(a.plan,a.output)
    else:result=apply(a.folder)
    print(json.dumps(result,indent=2))
    if isinstance(result,dict) and result.get('errors'):
        raise SystemExit(1)
