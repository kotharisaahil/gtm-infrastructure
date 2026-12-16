"""Run all fixture checks without live credentials or installs."""
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parent


def run(path, *command):
    subprocess.run(command, cwd=path, check=True)


def main():
    if not shutil.which("node"):
        raise SystemExit("Install Node.js 20 or later to run the workflow checks.")
    python = (sys.executable, "-B")
    migration = ROOT / "02-data-migration"
    with tempfile.TemporaryDirectory() as scratch:
        copy = Path(scratch) / "migration"
        shutil.copytree(migration, copy)
        run(copy, *python, "clean.py")
        for name in ("ready.json", "decisions.csv"):
            if (copy / name).read_text() != (migration / name).read_text():
                raise SystemExit(f"Regenerated {name} differs from the committed fixture")
        run(copy, *python, "reconcile.py")
    for folder in (migration, ROOT / "04-pipeline-management",
                   ROOT / "04-pipeline-management/close-date-review", ROOT / "06-reporting", ROOT / "10-testing"):
        run(folder, *python, "-m", "unittest")
    files = sorted(str(p.relative_to(ROOT)) for p in ROOT.glob("*/*.test.cjs"))
    run(ROOT, "node", "--test", *files)
    run(ROOT, *python, "06-reporting/forecast.py")
    run(ROOT, "node", "09-buying-signals/review.cjs")
    print("All offline checks passed.")


if __name__ == "__main__":
    main()
