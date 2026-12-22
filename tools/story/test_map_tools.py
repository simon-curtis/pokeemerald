"""Exercise editing safety in an isolated layout tree; never modify game maps.
Run: uv run --with pillow python tools/story/test_map_tools.py
"""
import json
from pathlib import Path
import shutil
import tempfile
import map_tools as tools
import map_workshop as workshop

original_root=tools.ROOT
with tempfile.TemporaryDirectory(prefix='map-workshop-test-') as tmp:
    root=Path(tmp)/'repo';(root/'data').mkdir(parents=True)
    (root/'src').symlink_to(original_root/'src',target_is_directory=True)
    for name in ['maps','tilesets']:
        (root/'data'/name).symlink_to(original_root/'data'/name,target_is_directory=True)
    shutil.copytree(original_root/'data/layouts',root/'data/layouts')
    tools.ROOT=workshop.ROOT=root
    name='LittlerootTown';m,l,b=tools.load(name);target=root/l['blockdata_filepath'];initial=target.read_bytes()
    blocked={(e['x']+dx,e['y']+dy) for kind in tools.KINDS for e in m[kind] for dx in [-1,0,1] for dy in [-1,0,1]}
    xy=next((x,y) for y in range(1,l['height']-1) for x in range(1,l['width']-1) if (x,y) not in blocked)
    value=next(v for v in b if v!=b[xy[1]*l['width']+xy[0]])
    plan={'map':name,'sha256':tools.digest(initial),'operations':[{'kind':'fill','rect':[*xy,1,1],'block':hex(value)}]}
    path=Path(tmp)/'plan.json';path.write_text(json.dumps(plan));stage=Path(tmp)/'stage'
    result=tools.stage(path,stage)
    assert target.read_bytes()==initial and result['changed_cells']==1
    assert (stage/'before.png').exists() and (stage/'after.png').exists()
    assert (stage/'original.bin').read_bytes()==initial
    # A different source must not be overwritten, even by a previously valid edit.
    target.write_bytes(initial[:-2]+b'\x00\x00')
    try:tools.apply(stage)
    except ValueError as e:assert 'Stale source' in str(e)
    else:raise AssertionError('Stale source accepted')
    target.write_bytes(initial)
    tools.apply(stage)
    assert target.read_bytes()==(stage/'map.bin').read_bytes()
    target.write_bytes(initial)
    # An out-of-bounds fill and a blocked door edit both reject without writes.
    for rect in [[-1,0,1,1],[m['warp_events'][0]['x'],m['warp_events'][0]['y'],1,1]]:
        plan['operations'][0]['rect']=rect
        plan['operations'][0]['block']=hex(b[rect[1]*l['width']+rect[0]] ^ 0x400) if rect[0]>=0 else '0x3001'
        path.write_text(json.dumps(plan))
        try:tools.stage(path,Path(tmp)/'bad')
        except ValueError:pass
        else:raise AssertionError('Unsafe edit accepted')
        assert target.read_bytes()==initial
    # Corruption is rejected independently of the editing guard.
    invalid=b.copy();invalid[0]=(invalid[0]&~1023)|1023
    assert tools.validate(name,invalid)['errors']
    print('PASS: isolated staging, before/after output, exact backup, stale-source refusal, apply, boundary/door guards, invalid-tile detection')
