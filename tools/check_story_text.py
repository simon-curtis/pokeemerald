"""Check changed map and shared trainer dialogue against the ROM's normal font and text-box width.

Uses HEAD only to identify changed strings; checks current source text, not a
second copy of expected prose. Existing unchanged text is outside this audit.
"""
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]
font = (ROOT / 'src/fonts.c').read_text().split('gFontNormalLatinGlyphWidths[] = {', 1)[1].split('};', 1)[0]
widths = [int(n) for n in re.findall(r'\d+', font)]
chars = {m[1]: int(m[2], 16) for m in re.finditer(r"^'(.)'\s*=\s*([0-9A-F]{2})\s*$", (ROOT / 'charmap.txt').read_text(), re.M)}
chars["'"] = 0xB4

def blocks(source):
    return {m[1]: ''.join(re.findall(r'\t.string "(.*)"', m[2]))
            for m in re.finditer(r'^(\w+)::?\n((?:\t.string .*\n)+)', source, re.M)}

def width(line, var_chars=10):
    line = re.sub(r'\{(?:PLAYER|RIVAL)\}', 'WWWWWWW', line)
    line = re.sub(r'\{STR_VAR_\d\}', 'W' * var_chars, line)
    line = line.replace('{KUN}', '')
    line = re.sub(r'\{(?:UP|DOWN|LEFT|RIGHT)_ARROW\}', 'W', line)
    if '{' in line:
        raise ValueError('unhandled text control: ' + line)
    return sum(widths[chars[c]] for c in line)

errors = []
checked = 0
for path in sorted((ROOT / 'data/maps').glob('*/scripts.inc')) + [ROOT / 'data/text/trainers.inc']:
    relative = str(path.relative_to(ROOT))
    base = subprocess.run(['git', 'show', 'HEAD:' + relative], cwd=ROOT, capture_output=True, text=True)
    original = blocks(base.stdout)
    for label, text in blocks(path.read_text()).items():
        if original.get(label) == text:
            continue
        checked += 1
        if not text.endswith('$'):
            errors.append(f'{relative}:{label}: missing text terminator')
            continue
        for line in re.split(r'\\[npl]', text[:-1]):
            try:
                pixels = width(line, 25 if path.parent.name == 'DewfordTown' else 10)
            except (KeyError, ValueError) as exc:
                errors.append(f'{relative}:{label}: {exc}')
                continue
            if pixels > 208:
                errors.append(f'{relative}:{label}: {pixels}px: {line}')
print(f'Checked {checked} changed dialogue blocks against normal-font widths.')
for error in errors:
    print(error)
raise SystemExit(bool(errors))
