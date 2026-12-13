#!/usr/bin/env python3
"""Reproduce the BADSTR extraction, decompilation, and review catalogue."""
import argparse
import os
from pathlib import Path
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]


def run(args, **kwargs):
    subprocess.run([str(a) for a in args], cwd=ROOT, check=True, **kwargs)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--catalogue-only", action="store_true", help="Reuse the existing Ghidra JSON export")
    args = parser.parse_args()
    run([sys.executable, ROOT / "tools/inspect_originals.py"])
    runtime = ROOT / ".analysis/venv/bin/python"
    if not runtime.exists():
        run(["uv", "venv", ROOT / ".analysis/venv"])
    run(["uv", "pip", "install", "--python", runtime, "-r", ROOT / "tools/requirements-analysis.txt"])
    if not args.catalogue_only:
        ghidra_home = os.environ.get("GHIDRA_HOME")
        if not ghidra_home:
            brew = shutil.which("brew")
            if brew:
                prefix = subprocess.check_output([brew, "--prefix", "ghidra"], text=True).strip()
                ghidra_home = str(Path(prefix) / "libexec")
        if not ghidra_home or not (Path(ghidra_home) / "support/analyzeHeadless").exists():
            raise SystemExit("Install Ghidra 12.1.4 or set GHIDRA_HOME to its installation directory")
        env = os.environ.copy()
        # Prefer the verified JDK 21 when it is available; otherwise use the caller's JDK.
        jdk21 = Path("/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home")
        if "JAVA_HOME" not in env and jdk21.exists():
            env["JAVA_HOME"] = str(jdk21)
        project = ROOT / "analysis/ghidra"
        project.mkdir(parents=True, exist_ok=True)
        run([Path(ghidra_home) / "support/analyzeHeadless", project, "BADSTR",
             "-import", ROOT / "game/badstr.exe", "-overwrite",
             "-processor", "x86:LE:16:Real Mode", "-analysisTimeoutPerFile", "180",
             "-scriptPath", ROOT / "tools/ghidra",
             "-preScript", "PrepareBadstr.java", ROOT / "analysis/inline-arguments.json",
             "-postScript", "RecoverBadstr.java", ROOT / "analysis/inline-arguments.json", ROOT / "analysis/orphan-seeds.json",
             "-postScript", "ExportBadstr.java", ROOT / "decompiled",
             "-log", ROOT / ".analysis/ghidra-analysis.log"], env=env)
    run([runtime, ROOT / "tools/catalogue.py"])
    run([runtime, ROOT / "tools/verify_catalogue.py"])


if __name__ == "__main__":
    main()
