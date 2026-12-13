#!/usr/bin/env python3
"""Cross-check DOS packing signatures without modifying any original file."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil
import struct
import subprocess

from inspect_originals import inspect

ROOT = Path(__file__).resolve().parents[1]
TOOL_ROOT = ROOT / ".analysis/tools/die-3.21/Payload/Contents"


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--diec", type=Path, default=TOOL_ROOT / "MacOS/diec")
    parser.add_argument("--database", type=Path, default=TOOL_ROOT / "Resources/db")
    args = parser.parse_args()
    metadata = inspect()
    executable = ROOT / "game/badstr.exe"
    binary = executable.read_bytes()
    header = metadata["mz_header"]
    entry = metadata["load_image_file_offset"] + metadata["entry_module_offset"]
    assert binary[entry:entry + 13].hex() == "26a102008ccb8edb2bc33d1319"
    assert binary[0x200 + 0x8391:0x200 + 0x8396].hex() == "b80600cd10"
    assert binary[0x200 + 0x83D7:0x200 + 0x83DA].hex() == "e94c81"
    if not args.diec.is_file() or not (args.database / "MSDOS").is_dir():
        raise SystemExit("Provide a Detect It Easy CLI and database; see docs/packing-check.md")

    # The official arm64 Qt6 package contains a compatibility helper that attempts
    # to overwrite an already-provided read-only native method. Guard that optional
    # fallback in a LOCAL database copy. Detection rules remain byte-for-byte intact.
    compatible = ROOT / ".analysis/tools/die-db-compatible"
    compatible.mkdir(parents=True, exist_ok=True)
    for path in args.database.iterdir():
        if path.is_file():
            shutil.copy2(path, compatible / path.name)
    shutil.copytree(args.database / "MSDOS", compatible / "MSDOS", dirs_exist_ok=True)
    init = compatible / "MSDOS/_init"
    original = init.read_text()
    pattern = r'(MSDOS\.getEntryPointOffset = function \(nOffset\) \{.*?\n\})'
    patched, count = re.subn(pattern,
        r'if (typeof MSDOS.getEntryPointOffset !== "function") {\n\1\n}', original, flags=re.S)
    if count != 1:
        raise ValueError("Database framework changed; review the compatibility guard before proceeding")
    init.write_text(patched)
    rules = sorted((compatible / "MSDOS").glob("packer_*.sg"))
    for rule in rules:
        assert rule.read_bytes() == (args.database / "MSDOS" / rule.name).read_bytes()

    controls = ROOT / ".analysis/packer-controls"
    controls.mkdir(exist_ok=True)
    lzexe = bytearray(binary)
    struct.pack_into("<HH", lzexe, 0x14, 0, 0)
    # Concrete form of the shipped LZEXE entry-point signature, with wildcard
    # operand bytes zeroed. It is a signature control, not a packed program.
    signature = bytes.fromhex("060e1f8b0e00008bf14e89f78cdb030000008ec3fdf3a453b8000050cb")
    lzexe[512:512 + len(signature)] = signature
    (controls / "lzexe-signature-control.exe").write_bytes(lzexe)
    pklite = bytearray(binary)
    pklite[0x1E:0x24] = b"PKLITE"
    (controls / "pklite-signature-control.exe").write_bytes(pklite)

    runs = []
    for target, expected in [(executable, None), (controls / "lzexe-signature-control.exe", "LZEXE"),
                             (controls / "pklite-signature-control.exe", "PKLITE")]:
        command = [str(args.diec.resolve()), "--json", "--deepscan", "--heuristicscan",
                   "--aggressivecscan", "--database", str(compatible), str(target)]
        result = subprocess.run(command, check=True, capture_output=True, text=True)
        if result.stderr.strip():
            raise RuntimeError(f"Detector diagnostics must be investigated: {result.stderr}")
        scan = json.loads(result.stdout)
        detections = [v for item in scan["detects"] for v in item.get("values", [])]
        packers = [v["name"] for v in detections if v.get("type", "").lower() == "packer"]
        if expected:
            assert expected in packers, (target, detections)
        else:
            assert not packers, (target, detections)
        runs.append({"file": str(target.relative_to(ROOT)), "expected_packer": expected,
                     "packers_detected": packers, "result": scan, "stderr": result.stderr})

    image = binary[metadata["load_image_file_offset"]:]
    markers = [b"LZ90", b"LZ91", b"LZEXE", b"PKLITE", b"PKlite", b"EXEPACK", b"UPX!",
               b"aPACK", b"AINEXE", b"WWPACK", b"RJCRUSH", b"DIET"]
    marker_offsets = {m.decode(): [i for i in range(len(binary)) if binary.startswith(m, i)] for m in markers}
    report = {
        "executable": "game/badstr.exe", "sha256": digest(executable),
        "file_size": len(binary), "load_image_size": len(image),
        "entry_module_address": f"{header['initial_cs']:04x}:{header['initial_ip']:04x}",
        "entry_file_offset": entry, "relocation_count": header["relocation_count"],
        "overlay_bytes": len(binary) - ((header["pages"] - 1) * 512 + header["last_page_bytes"]),
        "tool": "Detect It Easy 3.21, official macOS Qt6 arm64 package",
        "tool_source": "https://github.com/horsicq/DIE-engine/releases/tag/3.21",
        "tool_binary_sha256": digest(args.diec),
        "database_compatibility": "Guard optional MSDOS.getEntryPointOffset fallback because native method is read-only; local database copy only; packer rules unchanged",
        "packer_rule_count": len(rules),
        "packer_rules_sha256": {r.name: digest(r) for r in rules},
        "marker_file_offsets": marker_offsets, "detector_runs": runs,
        "startup_evidence": [
            "Entry reads PSP allocation information and sets DS=CS before an available-memory check",
            "Success path sets stack, requests BIOS mode 06h, and calls the original resource loader",
            "Startup copies the loaded display resource to B800 and initializes game/platform routines",
            "Final direct jump is to original game routine 0000:0526; no whole-image decompression stub identified"
        ],
        "conclusion": "No known DOS executable packer detected; startup and directly present code support treating this copy as unpacked",
        "limits": "Negative signatures alone cannot exclude custom or localized compression/encryption. Existing data decoding and self-modification still require analysis. Controls validate selected signature matching, not decompression or every packer version.",
    }
    inspect()  # Verify every original again after the scan and control generation.
    output = ROOT / "docs/verification/packing-check.json"
    output.write_text(json.dumps(report, indent=2) + "\n")
    print(f"No packer detected across {len(rules)} DOS packer rule files; both positive signature controls passed; originals unchanged.")


if __name__ == "__main__":
    main()
