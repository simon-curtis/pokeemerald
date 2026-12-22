"""Intentional Oldale clinic-square design. Rebuilds from preserved baseline.
Run from repository root. Building IDs and interior warp indices stay stable.
"""
from pathlib import Path
import json, struct
ROOT=Path(__file__).resolve().parents[4]
HERE=Path(__file__).parent
b=list(struct.unpack('<400H',(HERE/'original.bin').read_bytes()));old=b.copy()
m=json.loads((HERE/'original-map.json').read_text())
def rect(x,y,w,h,value):
 for dy in range(h):
  for dx in range(w):b[(y+dy)*20+x+dx]=value
def stamp(sx,sy,w,h,x,y):
 for dy in range(h):
  for dx in range(w):b[(y+dy)*20+x+dx]=old[(sy+dy)*20+sx+dx]
# Clear the two former house footprints, then put complete buildings at the edges.
rect(4,4,4,4,0x3001);rect(14,13,4,4,0x3001)
rect(2,2,4,4,0x3001);stamp(4,4,4,4,2,2)
stamp(14,13,4,4,14,8)
# A deliberate connected civic square, north spine and west approach.
paths={(x,y) for y in range(8,19) for x in range(9,14)}
paths|={(x,y) for y in range(10,13) for x in range(2,14)}
paths|={(x,y) for y in range(17,19) for x in range(5,14)}
paths|={(x,y) for y in range(1,10) for x in range(8,12)}
paths|={(x,6) for x in range(3,9)}
paths|={(x,12) for x in range(14,18)}
# Retain all outer border/connection tiles and the shopkeeper's x=12/13 corridor.
for x,y in paths:
 if x in (0,19) or y in (0,19):continue
 left=(x-1,y) in paths;right=(x+1,y) in paths;up=(x,y-1) in paths;down=(x,y+1) in paths
 tile=0x1d9
 if not up:tile=0x1d1 if left and right else 0x1d0 if not left else 0x1d2
 elif not down:tile=0x1e1 if left and right else 0x1e0 if not left else 0x1e2
 elif not left:tile=0x1d8
 elif not right:tile=0x1da
 b[y*20+x]=0x3000|tile
# House doors, signs, and occupants move as one layout change.
m['warp_events'][0].update(x=3,y=5)
m['warp_events'][1].update(x=15,y=11)
m['object_events'][0].update(x=17,y=13)
m['object_events'][4].update(x=16,y=17)
for e in m['bg_events']:
 if e['script']=='OldaleTown_EventScript_DadShowroomSign':e.update(x=2,y=6)
 if e['script']=='OldaleTown_EventScript_TownSign':e.update(x=9,y=8)
b[7*20+3]=0x3001;b[9*20+11]=0x31d9
b[6*20+2]=0x403;b[8*20+9]=0x403
# Small planted islands frame the clinic without cutting through required paths.
for x,y in [(4,12),(4,13),(4,14),(14,14),(15,14),(16,14),(14,16),(15,16)]:b[y*20+x]=0x3004
(ROOT/'data/layouts/OldaleTown/map.bin').write_bytes(struct.pack('<400H',*b))
(ROOT/'data/maps/OldaleTown/map.json').write_text(json.dumps(m,indent=2)+'\n')
print(sum(a!=z for a,z in zip(old,b)),'Oldale cells redesigned')
