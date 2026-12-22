"""Play RETURNS from a clean boot using native mGBA; no quest/save injection."""

import argparse, re, shutil, subprocess, tempfile
from pathlib import Path
from elftools.elf.elffile import ELFFile

p = argparse.ArgumentParser(description=__doc__)
p.add_argument("--mgba-root", type=Path, required=True)
p.add_argument("--choice", type=int, default=0, choices=range(3))
p.add_argument("--source", type=Path, help="Native campaign-specific controller test")
a = p.parse_args()
root = Path(__file__).resolve().parents[1]
mgba = a.mgba_root.resolve()
source = a.source.resolve() if a.source else root / "tools/test_campaign_runtime.c"
required = set(re.findall(r"\bS_(\w+)", source.read_text()))
symbols = {}
with (root / "pokeemerald.elf").open("rb") as f:
    for s in ELFFile(f).get_section_by_name(".symtab").iter_symbols():
        if s.name in required:
            symbols[s.name] = s["st_value"]
assert required <= symbols.keys(), required - symbols.keys()
with tempfile.TemporaryDirectory(prefix="returns-runtime-") as tmp:
    tmp = Path(tmp)
    header = "\n".join(f"#define S_{k} 0x{v:x}" for k, v in symbols.items())
    for name, num, group in re.findall(
        r"(MAP_\w+)\s*=\s*\((\d+)\s*\|\s*\((\d+)\s*<<\s*8\)\)",
        (root / "include/constants/map_groups.h").read_text(),
    ):
        header += f"\n#define {name} ({num} | ({group} << 8))"
    (tmp / "campaign_symbols.h").write_text(header + "\n")
    shutil.copyfile(root / "pokeemerald.gba", tmp / "game.gba")
    subprocess.run(
        [
            "cc",
            "-include",
            str(mgba / "build/include/mgba/flags.h"),
            f"-I{mgba / 'include'}",
            f"-I{mgba / 'build'}",
            f"-I{tmp}",
            str(source),
            f"-L{mgba / 'build'}",
            f"-Wl,-rpath,{mgba / 'build'}",
            "-lmgba",
            "-o",
            str(tmp / "test"),
        ],
        check=True,
    )
    subprocess.run(
        [str(tmp / "test"), str(tmp / "game.gba"), str(a.choice)], check=True
    )
