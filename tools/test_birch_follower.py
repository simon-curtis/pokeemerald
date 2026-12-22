"""Run the follower through real input, rendering, menus and map loads in mGBA.

Build the ROM first. Requires a built mGBA source tree with libmgba:
    uv run --with pyelftools python tools/test_birch_follower.py --mgba-root /path/to/mgba

Only setup skips the opening: the checks use actual walking inputs and NPC
movement, checking spatial spacing, reversals, obstacle escapes and sprite safety.
"""
import argparse
from pathlib import Path
import re
import subprocess
import tempfile

from elftools.elf.elffile import ELFFile

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("--mgba-root", required=True, type=Path)
args = parser.parse_args()
root = Path(__file__).resolve().parent.parent
mgba = args.mgba_root.resolve()
source = root / "tools/test_birch_follower.c"
required = set(re.findall(r"\bS_(\w+)", source.read_text()))
with (root / "pokeemerald.elf").open("rb") as f:
    symbols = {
        s.name: s["st_value"]
        for s in ELFFile(f).get_section_by_name(".symtab").iter_symbols()
        if s.name in required
    }
assert required <= symbols.keys(), required - symbols.keys()
with tempfile.TemporaryDirectory(prefix="birch-follower-test-") as temp:
    temp = Path(temp)
    (temp / "follower_test_symbols.h").write_text(
        "\n".join(f"#define S_{name} 0x{value:x}" for name, value in symbols.items())
    )
    executable = temp / "test"
    subprocess.run(
        [
            "cc", f"-I{mgba / 'include'}", f"-I{mgba / 'build'}", f"-I{temp}",
            str(source), f"-L{mgba / 'build'}", f"-Wl,-rpath,{mgba / 'build'}",
            "-lmgba", "-o", str(executable),
        ],
        check=True,
    )
    subprocess.run([str(executable), str(root / "pokeemerald.gba")], check=True)
