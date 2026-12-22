"""Render Emerald maps from their existing tiles, with optional event overlays.
Run: uv run --with pillow python tools/story/map_workshop.py render MAP_NAME output.png
This composes source tiles directly; it does not invent or alter graphics.
"""
import argparse
import json
import re
import struct
from functools import lru_cache
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
LAYOUTS = {x['id']: x for x in json.loads((ROOT/'data/layouts/layouts.json').read_text())['layouts']}

def words(path):
    raw = (ROOT/path).read_bytes()
    return list(struct.unpack('<'+'H'*(len(raw)//2), raw))

@lru_cache(None)
def tileset(symbol):
    headers = (ROOT/'src/data/tilesets/headers.h').read_text()
    body = re.search(r'\b'+symbol+r' =\s*\{(.*?)\};', headers, re.S)[1]
    graphics = (ROOT/'src/data/tilesets/graphics.h').read_text() + (ROOT/'src/graphics.c').read_text()
    tiles = re.search(r'\.tiles = (\w+)', body)[1]
    path = re.search(r'\b'+tiles+r'\[\].*?"([^"]+)"', graphics)[1]
    folder = (ROOT/path).parent
    return folder

@lru_cache(None)
def art(primary, secondary):
    folders = [tileset(primary), tileset(secondary)]
    sheets = [Image.open(f/'tiles.png') for f in folders]
    pals = []
    for i in range(16):
        folder = folders[0 if i < 6 else 1]
        path = folder/'palettes'/f'{i:02}.pal'
        if not path.exists(): path = folders[0]/'palettes'/f'{i:02}.pal'
        colors = [tuple(map(int,s.split())) for s in path.read_text().splitlines()[3:19]] if path.exists() else [(0,0,0)]*16
        pals.append(colors)
    blocks = [words(f.relative_to(ROOT)/'metatiles.bin') for f in folders]
    rendered = {}
    for bank, data in enumerate(blocks):
        for n in range(len(data)//8):
            im = Image.new('RGB',(16,16),pals[0][0])
            for layer in range(2):
                for quadrant in range(4):
                    v = data[n*8+layer*4+quadrant]
                    tile = v & 1023
                    sheet = sheets[tile >= 512]
                    tile %= 512
                    width = sheet.width//8
                    patch = sheet.crop(((tile%width)*8,(tile//width)*8,(tile%width)*8+8,(tile//width)*8+8))
                    if v & 1024: patch = patch.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
                    if v & 2048: patch = patch.transpose(Image.Transpose.FLIP_TOP_BOTTOM)
                    for y in range(8):
                        for x in range(8):
                            index = patch.getpixel((x,y))
                            if index or layer == 0:
                                im.putpixel(((quadrant%2)*8+x,(quadrant//2)*8+y),pals[v>>12][index])
            rendered[n+bank*512] = im
    return rendered

def render(name, out, events=False, blocks=None):
    m = json.loads((ROOT/'data/maps'/name/'map.json').read_text())
    layout = LAYOUTS[m['layout']]
    w,h = layout['width'],layout['height']
    blocks = words(layout['blockdata_filepath']) if blocks is None else blocks
    atlas = art(layout['primary_tileset'],layout['secondary_tileset'])
    im = Image.new('RGB',(w*16,h*16))
    for i,v in enumerate(blocks):
        im.paste(atlas[v&1023],((i%w)*16,(i//w)*16))
    if events:
        draw=ImageDraw.Draw(im)
        for kind,color in [('warp_events','cyan'),('coord_events','yellow'),('object_events','red')]:
            for event in m[kind]:
                x,y=event['x']*16,event['y']*16
                draw.rectangle((x,y,x+15,y+15),outline=color,width=2)
    Path(out).parent.mkdir(parents=True,exist_ok=True)
    im.save(out)

if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('command',choices=['render'])
    parser.add_argument('map')
    parser.add_argument('output')
    parser.add_argument('--events',action='store_true')
    args=parser.parse_args()
    render(args.map,args.output,args.events)
