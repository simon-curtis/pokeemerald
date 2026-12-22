"""Build and check a dialogue batch, then refresh coverage inventories.

Run from any directory:
  python /path/to/pokemon/tools/story/check_build.py

Does not publish, run emulator tests, or claim gameplay verification.
"""
import argparse
import os
from pathlib import Path
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[2]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--jobs', type=int, default=8)
    args = parser.parse_args()
    if args.jobs < 1:
        parser.error('--jobs must be at least 1')

    subprocess.run(['make', f'-j{args.jobs}'], cwd=ROOT, check=True)
    subprocess.run([sys.executable, 'tools/check_story_text.py'], cwd=ROOT, check=True)
    reports = []
    for script, output in [('audit_coverage.py', 'coverage.json'),
                           ('audit_routes.py', 'route_trainer_inventory.json'),
                           ('audit_traversal.py', 'traversal_inventory.json')]:
        result = subprocess.run([sys.executable, f'tools/story/{script}'],
                                cwd=ROOT, check=True, capture_output=True, text=True)
        reports.append((ROOT / 'tools/story' / output, result.stdout))
    # Generate all reports successfully before replacing either inventory.
    for path, content in reports:
        temporary = None
        try:
            with tempfile.NamedTemporaryFile(mode='w', dir=path.parent, delete=False) as stream:
                temporary = Path(stream.name)
                stream.write(content)
            os.replace(temporary, path)
        finally:
            if temporary is not None:
                temporary.unlink(missing_ok=True)
    print('Build and dialogue checks passed; coverage inventories refreshed.')


if __name__ == '__main__':
    main()
