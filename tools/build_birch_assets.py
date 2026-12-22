"""Pack existing Birch art into Pokémon frames; no newly drawn graphics.
Run with: uv run --with pillow python tools/build_birch_assets.py
"""
from pathlib import Path
from PIL import Image

out = Path('graphics/pokemon/birch')
out.mkdir(exist_ok=True)
front = Image.open('graphics/birch_speech/birch.png')
palette = front.getpalette()
frames = Image.new('P', (64,128), 0)
frames.putpalette(palette)
frames.paste(front,(0,0)); frames.paste(front,(0,64))
frames.save(out/'front.png')

def palfile(path):
    return [tuple(map(int,line.split())) for line in Path(path).read_text().splitlines()[3:19]]

def recolor(source, colors, source_colors):
    result = Image.new('P',source.size,0)
    result.putpalette([c for rgb in colors for c in rgb] + [0]*(768-len(colors)*3))
    mapping = [0] + [min(range(1,16),key=lambda j:sum((a-b)**2 for a,b in zip(rgb,colors[j]))) for rgb in source_colors[1:16]]
    result.putdata([mapping[p] for p in source.getdata()])
    return result

sheet = Image.open('graphics/object_events/pics/people/prof_birch.png')
colors = [tuple(palette[i:i+3]) for i in range(0,48,3)]
npc_colors = palfile('graphics/object_events/palettes/npc_3.pal')
back = Image.new('P',(64,64),0); back.putpalette(palette)
back.paste(recolor(sheet.crop((16,11,32,31)),colors,npc_colors).resize((48,60),Image.Resampling.NEAREST),(8,4))
back.save(out/'back.png')
icon_colors = palfile('graphics/pokemon/icon_palettes/icon_palette_0.pal')
icon = Image.new('P',(32,64),0)
icon.putpalette([c for rgb in icon_colors for c in rgb]+[0]*720)
for y in [0,32]:
    icon.paste(recolor(sheet.crop((0,0,16,32)),icon_colors,npc_colors),(8,y))
icon.save(out/'icon.png')
