#!/usr/bin/env python3
"""Check source integrity, catalogue consistency, dispatch evidence, and documentation links."""
import json
from pathlib import Path
import re
import struct
from inspect_originals import inspect

ROOT = Path(__file__).resolve().parents[1]


def main():
    metadata = inspect()
    model = json.loads((ROOT / "decompiled/catalogue.json").read_text())
    program = json.loads((ROOT / "decompiled/program.json").read_text())
    functions = {f["id"]: f for f in model["functions"]}
    globals_ = {g["id"]: g for g in model["globals"]}
    assert len(functions) == model["summary"]["functions"]
    assert len(globals_) == model["summary"]["global_candidates"]
    assert {f["id"] for f in program["functions"]} == set(functions)
    for fid, f in functions.items():
        if f.get('port'):
            port = f['port']; source = ROOT / port['source']
            assert source.exists(), fid
            if port.get('typescript'):
                name=port['typescript']['name'].split('.')[-1]
                assert re.search(r'\b'+re.escape(name)+r'\b',source.read_text()),fid
            else:
                assert port.get('disposition') in ('eliminated','outside-browser-profile'),fid
            for artifact in [f'docs/functions/{fid}.md', f'decompiled/functions/{fid}.c', f'decompiled/functions/{fid}.asm']:
                assert not (ROOT / artifact).exists(), f'Retired artifact reappeared: {artifact}'
        else:
            assert (ROOT / f"docs/functions/{fid}.md").exists(), fid
            assert (ROOT / f"decompiled/functions/{fid}.c").exists(), fid
            assert (ROOT / f"decompiled/functions/{fid}.asm").exists(), fid
        assert set(f["globals"]) <= set(globals_), fid
    for gid, g in globals_.items():
        if g.get('port'):
            assert (ROOT/g['port']['source']).exists(), gid
            assert not (ROOT/f'docs/globals/{gid}.md').exists(), gid
        else:
            assert (ROOT / f"docs/globals/{gid}.md").exists(), gid
        assert set(g["readers"] + g["writers"]) <= set(functions), gid
    for edge in model["control_flows"]:
        assert edge["source"] is None or edge["source"] in functions
        assert edge["target"] is None or edge["target"] in functions
    edges = model["control_flows"]
    for site, target in [(0x24DA, 0x24DE), (0x2529, 0x252B), (0x4C85, 0x4C87)]:
        assert any(e["at"] == f"0000:{site:04x}" and e["target_address"] == f"0000:{target:04x}" and e["kind"] == "fallthrough" for e in edges)
    assert any(e["at"] == "0000:7ae0" and e["target_address"] == "0000:8273" and e["kind"] == "jump" and e["entry_kind"] == "interior_entry" for e in edges)
    assert any(e["at"] == "0000:8482" and e["target_address"] == "0000:9052" and e["kind"] == "jump" for e in edges)
    for site in (0x0B28, 0x0B2F):
        assert [e["target_address"] for e in edges if e["at"] == f"0000:{site:04x}" and e["kind"] == "call"] == ["0000:7add"]
    annotations = json.loads((ROOT / "analysis/annotations.json").read_text())
    assert set(annotations["functions"]) <= set(functions)
    assert set(annotations["globals"]) <= set(globals_)
    for fid, ann in annotations["functions"].items():
        if ann.get("reviewed"):
            assert ann.get("evidence") and ann.get("proposed_name"), fid
            assert functions[fid]["semantic_status"] != "unreviewed", fid
    probe = json.loads((ROOT / "docs/verification/semantic-probes.json").read_text())
    if probe.get("status") == "passed":
        import hashlib
        assert probe["executable_sha256"] == hashlib.sha256((ROOT / "game/badstr.exe").read_bytes()).hexdigest()
        assert probe["total_cases"] == sum(v["cases"] for v in probe["functions"].values())
        assert all(functions[fid]["semantic_status"] == "instruction-tested" for fid in probe["functions"])
        assert model["summary"]["semantic_probe_cases"] == probe["total_cases"]
    image = (ROOT / "game/badstr.exe").read_bytes()[metadata["load_image_file_offset"]:]
    import hashlib
    ports_path = ROOT/'analysis/ports.json'
    ports = json.loads(ports_path.read_text()) if ports_path.exists() else {'functions':{},'globals':{}}
    assert set(ports['functions']) <= set(functions) and set(ports['globals']) <= set(globals_)
    for fid, port in ports['functions'].items():
        raw = b''.join(image[r['start']:r['end_exclusive']] for r in port['original_ranges'])
        assert hashlib.sha256(raw).hexdigest() == port['body_sha256'], fid
    for site, table, count in [(0x10E7, 0x10EB, 13), (0x1B19, 0x1C3A, 25),
                               (0x45AD, 0x45B1, 31), (0x66C0, 0x64B9, 4)]:
        expected = set(struct.unpack_from("<" + "H" * count, image, table))
        actual = {int(edge["target_address"].split(":")[1], 16) for edge in model["control_flows"]
                  if edge["at"] == f"0000:{site:04x}" and edge["target_address"]}
        assert expected <= actual, f"Dispatch table incomplete at {site:04x}"
    instructions = {i["address"]["module_offset"]: i for i in program["instructions"]}
    inline = json.loads((ROOT / "analysis/inline-arguments.json").read_text())
    for site in inline["call_sites"]:
        ins = instructions[site]
        assert ins["fallthrough"]["module_offset"] == site + 7
        assert not ins["terminal"], f"Inline call falsely marked non-returning: {site:04x}"
        assert site + 7 in instructions
        assert not any(site + 3 <= off < site + 7 for off in instructions)
    for path in (ROOT / "docs").rglob("*.md"):
        for link in re.findall(r"\]\(([^)]+)\)", path.read_text()):
            if "://" in link or link.startswith("#"):
                continue
            target = (path.parent / link.split("#", 1)[0]).resolve()
            assert target.exists(), f"Broken link in {path.relative_to(ROOT)}: {link}"
    print(f"Verified {len(metadata['files'])} present originals (missing optional: {metadata['missing_optional_files']}), {len(functions)} function records, {len(globals_)} global candidates, {len(ports['functions'])} mapped original entries, all dispatch seeds, inline continuations, and documentation links.")


if __name__ == "__main__":
    main()
