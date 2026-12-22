"""Inspect and replace map dialogue with font-aware wrapping.

List labels and current text:
  python tools/story/edit_dialogue.py list Route104
Apply a JSON object mapping map names to {full_label: plain_text}:
  python tools/story/edit_dialogue.py apply /path/to/batch.json
Use @trainers as the map name for shared route trainer dialogue.
Use blank lines for new text pages. Validates the entire batch before writing.
"""
import argparse
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[2]
font = (ROOT/'src/fonts.c').read_text().split('gFontNormalLatinGlyphWidths[] = {',1)[1].split('};',1)[0]
WIDTHS = [int(n) for n in re.findall(r'\d+',font)]
CHARS = {m[1]:int(m[2],16) for m in re.finditer(r"^'(.)'\s*=\s*([0-9A-F]{2})\s*$",(ROOT/'charmap.txt').read_text(),re.M)}
CHARS["'"] = 0xB4

def width(text, var_chars=10):
    text = re.sub(r'\{(?:PLAYER|RIVAL)\}','WWWWWWW',text)
    text = re.sub(r'\{STR_VAR_\d\}', 'W' * var_chars, text)
    text = text.replace('{KUN}','')
    text = re.sub(r'\{(?:UP|DOWN|LEFT|RIGHT)_ARROW\}','W',text)
    return sum(WIDTHS[CHARS[c]] for c in text)

def encode(text, var_chars=10):
    if any(c in text for c in ['"', '$', '\\']):
        raise ValueError('Use plain text, no quotes, terminators or escaped control codes')
    pages=[]
    for paragraph in text.split('\n\n'):
        lines=[]
        for explicit in paragraph.split('\n'):
            line=''
            for word in explicit.split():
                if width(word, var_chars)>208:
                    raise ValueError('Word exceeds text box: '+word)
                candidate=(line+' '+word).strip()
                if line and width(candidate, var_chars)>208:
                    lines.append(line)
                    line=word
                else:
                    line=candidate
            lines.append(line)
        pages.extend('\\n'.join(lines[i:i+2]) for i in range(0,len(lines),2))
    return '\\p'.join(pages)+'$'

def map_path(name):
    if name == '@trainers':
        return ROOT/'data/text/trainers.inc'
    if not re.fullmatch(r'\w+',name):
        raise ValueError('Invalid map name: '+name)
    return ROOT/'data/maps'/name/'scripts.inc'

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action',choices=['list','apply'])
    parser.add_argument('source')
    parser.add_argument('--check',action='store_true',help='Validate replacements without writing')
    args=parser.parse_args()
    if args.action=='list':
        for m in re.finditer(r'^(\w+)::?\n((?:\t.string .*\n)+)',map_path(args.source).read_text(),re.M):
            print(m[1]+'\n'+m[2])
        return
    batch=json.loads(Path(args.source).read_text())
    pending=[]
    count=0
    for name,entries in batch.items():
        path=map_path(name)
        source=path.read_text()
        for label,prose in entries.items():
            # Dewford trends contain two Easy Chat words (up to 147px), not a nickname.
            encoded=encode(prose, 25 if name == 'DewfordTown' else 10)
            pattern=r'(^'+re.escape(label)+r'::?\n)(?:\t.string .*\n)+'
            source,n=re.subn(pattern,lambda m:m[1]+'\t.string "'+encoded+'"\n',source,flags=re.M)
            if n!=1:
                raise ValueError(f'{name}: expected one definition of {label}, found {n}')
            count+=1
        pending.append((path,source))
    if not args.check:
        for path,source in pending:
            path.write_text(source)
    print(f'{"Validated" if args.check else "Updated"} {count} messages across {len(pending)} sources')

if __name__=='__main__':
    main()
