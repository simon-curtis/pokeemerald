"""Export real map witnesses and check them with Bend's proof kernel.

Python supplies geometry and concrete witnesses; Bend checks each cell/step and
map boundary. This does not prove C, scripts or the emulator correct. Native
controller tests cover behavior outside the static model.
"""

import argparse
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
from prove_map_path import export, verify, BEND, digest, ROOT

PACKAGE = json.loads((ROOT / "content/campaign.json").read_text())["package"]
SOURCE = ROOT / "content" / PACKAGE
CONFIG = json.loads((SOURCE / "campaign.json").read_text())
ROUTES = CONFIG["proof_routes"]


def kernel(folder):
    result = subprocess.run(
        [str(BEND), str((folder / "PROOF.bend").resolve()), "--verdict"],
        text=True,
        capture_output=True,
        env={**os.environ, "BEND_NO_TELEMETRY": "1"},
        timeout=120,
    )
    (folder / "verdict.log").write_text(result.stdout + result.stderr)
    assert result.returncode == 0 and "ALL PROOFS CHECK" in result.stdout, (
        result.stdout + result.stderr
    )
    return result.stdout


def boundary(out):
    source = SOURCE
    config = json.loads((source / "campaign.json").read_text())
    maps = [
        json.loads(p.read_text())
        for p in sorted((ROOT / "data/maps").glob(CONFIG["namespace"] + "_*/map.json"))
    ]
    numbers = {
        name: int(num) | (int(group) << 8)
        for name, num, group in re.findall(
            r"(MAP_\w+)\s*=\s*\((\d+)\s*\|\s*\((\d+)\s*<<\s*8\)\)",
            (ROOT / "include/constants/map_groups.h").read_text(),
        )
    }
    ids = [numbers[m["id"]] for m in maps]
    assert ids
    out.mkdir()
    shutil.copyfile(Path(__file__).parent / "bend/Campaign.bend", out / "Model.bend")
    laws = ["import Base", "import ./Model.bend as Model", ""]
    proofs = ["import Base", "import ./LAWS.bend as Laws", ""]

    def law(name, expr):
        laws.extend([f"law {name}:", f"  {{{expr} == True{{}} : Bool}}", ""])
        proofs.extend([f"def Laws.{name}():", "  {==}", ""])

    values = "[" + ", ".join(map(str, ids)) + "]"
    entry = numbers[config["entry"]["map"]]
    law("entry", f"Model.member({entry}, {values})")
    edges = []
    for m in maps:
        for e in m["warp_events"] + (m.get("connections") or []):
            dest = e.get("dest_map", e.get("map"))
            edges.append((m["id"], dest))
    for i, (a, b) in enumerate(edges):
        law(f"edge_{i}", f"Model.local_edge({numbers[a]}, {numbers[b]}, {values})")
    scripts = (source / "scripts.inc").read_text()
    destinations = sorted(set(re.findall(r"\bMAP_(?!SCRIPT_)\w+", scripts)))
    for i, m in enumerate(destinations):
        law(f"script_destination_{i}", f"Model.member({numbers[m]}, {values})")
    (out / "LAWS.bend").write_text("\n".join(laws))
    (out / "PROOF.bend").write_text("\n".join(proofs))
    inputs = [
        source / "campaign.json",
        source / "scripts.inc",
        ROOT / "include/constants/map_groups.h",
    ] + [ROOT / "data/maps" / m["name"] / "map.json" for m in maps]
    (out / "manifest.json").write_text(
        json.dumps(
            {
                "scope": "Closed exported map graph and explicit script map references; not arbitrary C/script semantics",
                "edges": edges,
                "certificates": {
                    name: digest((out / name).read_bytes())
                    for name in ["Model.bend", "LAWS.bend", "PROOF.bend"]
                },
                "inputs": {
                    str(p.relative_to(ROOT)): digest(p.read_bytes()) for p in inputs
                },
            },
            indent=2,
        )
        + "\n"
    )
    print("boundary:", kernel(out).strip())


def verify_boundary(out):
    manifest = json.loads((out / "manifest.json").read_text())
    assert (
        digest((Path(__file__).parent / "bend/Campaign.bend").read_bytes())
        == manifest["certificates"]["Model.bend"]
    ), "Boundary model changed"
    for name, sha in manifest["inputs"].items():
        assert digest((ROOT / name).read_bytes()) == sha, (
            "Stale boundary input: " + name
        )
    for name, sha in manifest["certificates"].items():
        assert digest((out / name).read_bytes()) == sha, (
            "Modified boundary certificate: " + name
        )
    print("boundary: " + kernel(out).strip())


def negative_checks(valid):
    # Bypass file-integrity checks deliberately: the proof kernel itself must fail.
    with tempfile.TemporaryDirectory(prefix="returns-negative-proof-") as tmp:
        bad = Path(tmp) / "blocked"
        shutil.copytree(valid / "depot_approach", bad)
        laws = bad / "LAWS.bend"
        text = laws.read_text()
        laws.write_text(
            re.sub(
                r"(Model.cell\(\d+, \d+, \d+, \d+, )(\d+)",
                lambda m: m[1] + str(int(m[2]) | 3072),
                text,
                count=1,
            )
        )
        r = subprocess.run(
            [str(BEND), str(bad / "PROOF.bend"), "--verdict"],
            text=True,
            capture_output=True,
            env={**os.environ, "BEND_NO_TELEMETRY": "1"},
            timeout=120,
        )
        assert (
            "SOME PROOFS FAIL" in r.stdout + r.stderr
            and "ALL PROOFS CHECK" not in r.stdout
        )
        bad = Path(tmp) / "foreign"
        shutil.copytree(valid / "boundary", bad)
        laws = bad / "LAWS.bend"
        text = laws.read_text()
        laws.write_text(
            re.sub(r"(Model.local_edge\(\d+, )\d+", r"\g<1>0", text, count=1)
        )
        r = subprocess.run(
            [str(BEND), str(bad / "PROOF.bend"), "--verdict"],
            text=True,
            capture_output=True,
            env={**os.environ, "BEND_NO_TELEMETRY": "1"},
            timeout=120,
        )
        assert (
            "SOME PROOFS FAIL" in r.stdout + r.stderr
            and "ALL PROOFS CHECK" not in r.stdout
        )
    print(
        "PASS: Bend rejects a blocked path cell and an edge into the vanilla map group"
    )


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--output", type=Path, required=True)
    p.add_argument(
        "--verify",
        action="store_true",
        help="Check saved certificates and reject changed input hashes",
    )
    a = p.parse_args()
    if a.verify:
        for name in ROUTES:
            print(name + ": " + verify(a.output / name).strip(), flush=True)
        verify_boundary(a.output / "boundary")
        negative_checks(a.output)
        raise SystemExit(0)
    a.output.mkdir(parents=True, exist_ok=False)
    for name, (m, start, goal) in ROUTES.items():
        folder = export(m, tuple(start), tuple(goal), a.output / name)
        print(name + ": " + verify(folder).strip(), flush=True)
    boundary(a.output / "boundary")
    negative_checks(a.output)
