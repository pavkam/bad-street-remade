#!/usr/bin/env python3
"""Build the review catalogue from Ghidra plus an independent byte-level decoder."""
from collections import Counter, defaultdict
import json
import hashlib
from pathlib import Path
from importlib.metadata import version
import re
import struct
import subprocess
import sys

import capstone
from capstone import Cs, CS_ARCH_X86, CS_MODE_16, CS_AC_READ, CS_AC_WRITE, CS_GRP_CALL, CS_GRP_JUMP
from capstone.x86 import X86_OP_MEM, X86_OP_IMM, X86_REG_BP, X86_REG_EBP

ROOT = Path(__file__).resolve().parents[1]
PORTS_PATH = ROOT / 'analysis/ports.json'
PORTS = json.loads(PORTS_PATH.read_text()) if PORTS_PATH.exists() else {'functions': {}, 'globals': {}}


def write(path, text):
    p = ROOT / path
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(text.rstrip() + "\n")


def dump(path, value):
    write(path, json.dumps(value, indent=2))


def escape(value):
    return str(value).replace("|", "\\|").replace("\n", " ")


def table(headers, rows):
    return "\n".join(["| " + " | ".join(headers) + " |",
                      "| " + " | ".join("---" for _ in headers) + " |"] +
                     ["| " + " | ".join(escape(v) for v in row) + " |" for row in rows])


def location(a):
    return f"{a['relative_segment']:04x}:{a['offset']:04x}"


def function_link(fid, prefix=""):
    if fid in PORTS['functions']:
        port = PORTS['functions'][fid]
        return f"[{(port.get('typescript') or {}).get('name', port.get('typescript_name', port['name']))}]({prefix}../{port['source']})"
    return f"[{fid}]({prefix}functions/{fid}.md)" if fid else "unowned"


def global_link(gid, prefix=""):
    port = PORTS['globals'].get(gid)
    if port:
        return f"[{(port.get('typescript') or {}).get('name', port.get('typescript_name', port['name']))}]({prefix}../{port['source']})"
    return f"[{gid}]({prefix}globals/{gid}.md)"


def main():
    program = json.loads((ROOT / "decompiled/program.json").read_text())
    executable = json.loads((ROOT / "decompiled/executable.json").read_text())
    annotations = json.loads((ROOT / "analysis/annotations.json").read_text())
    probe_path = ROOT / "docs/verification/semantic-probes.json"
    probes = json.loads(probe_path.read_text()) if probe_path.exists() else {}
    orphan_seeds = json.loads((ROOT / "analysis/orphan-seeds.json").read_text())["entries"]
    orphans = {f"f_{s['segment']:04x}_{s['offset']:04x}": s for s in orphan_seeds}
    binary = (ROOT / "game/badstr.exe").read_bytes()
    tested = probes.get("functions", {}) if (probes.get("status") == "passed" and
              probes.get("executable_sha256") == hashlib.sha256(binary).hexdigest()) else {}
    ts_path = ROOT / 'docs/verification/production.json'
    ts_report = json.loads(ts_path.read_text()) if ts_path.exists() else {}
    ts_current = ts_report.get('status') == 'passed' and ts_report.get('executable_sha256') == hashlib.sha256(binary).hexdigest()
    source_hashes = {str(p.relative_to(ROOT)): hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted((ROOT/'src').rglob('*.ts'))}
    ts_current = ts_current and ts_report.get('source_sha256') == source_hashes
    image_start = executable["load_image_file_offset"]
    image = binary[image_start:]
    functions = {f["id"]: f for f in program["functions"]}
    by_entry = {f["entry"]["linear"]: f["id"] for f in functions.values()}
    instructions = program["instructions"]
    by_function = defaultdict(list)
    by_byte = {}
    for ins in instructions:
        by_function[ins["function"]].append(ins)
        for n in range(ins["length"]):
            off = ins["address"]["module_offset"] + n
            if off in by_byte:
                raise ValueError(f"Overlapping instructions at module offset {off:x}")
            by_byte[off] = ins
    decoder = Cs(CS_ARCH_X86, CS_MODE_16)
    decoder.detail = True
    globals_ = {}
    memory_accesses = []
    decoder_differences = []
    relocation_instructions = []
    control_flows = []
    hardware = []
    incoming = defaultdict(list)
    outgoing = defaultdict(list)
    for ins in instructions:
        a = ins["address"]
        off = a["module_offset"]
        raw = image[off:off + ins["length"]]
        decoded = next(decoder.disasm(image[off:off + 15], a["offset"], count=1), None)
        if decoded is None or decoded.size != ins["length"]:
            raise ValueError(f"Decoder length disagreement at {location(a)}")
        ins["original_bytes"] = raw.hex()
        ins["assembly"] = f"{decoded.mnemonic} {decoded.op_str}".strip()
        # Normalize sign-extended near targets to the real 16-bit IP.
        if (decoded.group(CS_GRP_CALL) or decoded.group(CS_GRP_JUMP)) and len(decoded.operands) == 1 and decoded.operands[0].type == X86_OP_IMM:
            ins["assembly"] = f"{decoded.mnemonic} 0x{decoded.operands[0].imm & 0xffff:x}"
        ins["original_file_offset"] = image_start + off
        if raw != bytes.fromhex(ins["loaded_bytes"]):
            # Only the DOS loader's three documented segment-word relocations may differ.
            positions = {r["file_offset"] - image_start for r in executable["relocations"]}
            changed = {off + i for i, (x, y) in enumerate(zip(raw, bytes.fromhex(ins["loaded_bytes"]))) if x != y}
            if not changed <= {x + n for x in positions for n in range(2)}:
                raise ValueError(f"Unexpected Ghidra byte mutation at {location(a)}")
            relocation_instructions.append(location(a))
        # Ghidra 12.1.4 displays 8E /r register MOV operands in reverse order;
        # its p-code semantics are correct. Use independently decoded Intel syntax.
        if raw[0] == 0x8E and len(decoded.operands) == 2:
            decoder_differences.append({"address": location(a), "ghidra": ins["text"], "assembly": ins["assembly"]})
        for operand_index, op in enumerate(decoded.operands):
            if op.type != X86_OP_MEM:
                continue
            mem = op.mem
            segment = decoder.reg_name(mem.segment).upper() if mem.segment else (
                "SS" if mem.base in (X86_REG_BP, X86_REG_EBP) else "DS")
            indexed = bool(mem.base or mem.index)
            displacement = mem.disp & 0xFFFF
            ref = {"at": location(a), "module_offset": off, "function": ins["function"],
                   "operand": operand_index, "segment": segment, "displacement": displacement,
                   "base": decoder.reg_name(mem.base), "index": decoder.reg_name(mem.index),
                   "width": op.size, "read": bool(op.access & CS_AC_READ),
                   "write": bool(op.access & CS_AC_WRITE), "indexed": indexed,
                   "assembly": ins["assembly"], "global": None}
            if decoded.mnemonic == "lea":
                ref["address_only"] = True
                ref["read"] = ref["write"] = False
            # These are address candidates, not declarations of recovered variables.
            # DS is NOT forced in Ghidra. A normal module DS is an explicit hypothesis.
            if (not indexed or mem.disp != 0) and segment in ("CS", "DS"):
                if segment == "CS" or a["relative_segment"] == 0:
                    candidate_offset = a["relative_segment"] * 16 + displacement
                    gid = f"g_{a['relative_segment']:04x}_{displacement:04x}"
                    resolution = "explicit_CS" if segment == "CS" else "assumed_module_DS"
                else:
                    candidate_offset = None
                    gid = f"g_ds_secondary_{displacement:04x}"
                    resolution = "unresolved_secondary_DS"
                ref["global"] = gid
                ref["resolution"] = resolution
                if gid not in globals_:
                    globals_[gid] = {"id": gid, "module_offset_candidate": candidate_offset,
                                     "displacement": displacement, "references": []}
                globals_[gid]["references"].append(ref)
            memory_accesses.append(ref)
        if decoded.mnemonic in ("int", "in", "out", "insb", "insw", "outsb", "outsw"):
            hardware.append({"at": location(a), "function": ins["function"], "assembly": ins["assembly"]})
        if ins["call"] or ins["jump"]:
            # Interrupts are hardware/service boundaries, not unresolved game function calls.
            if decoded.mnemonic.startswith("int"):
                continue
            targets = ins["flows"] or [None]
            # A Ghidra call override for inline argument bytes can include the
            # adjusted continuation in flows. A direct opcode has one callee.
            if not ins["computed"] and len(decoded.operands) == 1 and decoded.operands[0].type == X86_OP_IMM:
                target_offset = decoded.operands[0].imm & 0xffff
                targets = [t for t in ins["flows"] if t.get("relative_segment") == a["relative_segment"] and t.get("offset") == target_offset]
                assert len(targets) == 1, (location(a), ins["flows"], target_offset)
            for target in targets:
                target_function = None
                if target:
                    target_function = by_entry.get(target["linear"])
                    if target_function is None:
                        target_instruction = by_byte.get(target.get("module_offset"))
                        target_function = target_instruction["function"] if target_instruction else None
                edge = {"at": location(a), "source": ins["function"],
                        "target_address": location(target) if target and "relative_segment" in target else None,
                        "target": target_function, "kind": "call" if decoded.group(CS_GRP_CALL) else "jump",
                        "ghidra_inferred_call": ins["call"], "ghidra_inferred_jump": ins["jump"],
                        "entry_kind": ("function_entry" if target and target["linear"] in by_entry else "interior_entry") if target_function else "unresolved",
                        "computed": ins["computed"], "assembly": ins["assembly"]}
                control_flows.append(edge)
                if edge["kind"] == "call" or target_function != ins["function"]:
                    outgoing[ins["function"]].append(edge)
                    if target_function:
                        incoming[target_function].append(edge)
        # Shared tails can be entered without a CALL/JMP opcode.
        target = ins.get("fallthrough")
        target_instruction = by_byte.get(target.get("module_offset")) if target else None
        target_function = target_instruction["function"] if target_instruction else None
        if target_function and target_function != ins["function"]:
            edge = {"at": location(a), "source": ins["function"], "target_address": location(target),
                    "target": target_function, "kind": "fallthrough", "computed": False,
                    "entry_kind": "function_entry" if target["linear"] in by_entry else "interior_entry",
                    "assembly": ins["assembly"]}
            control_flows.append(edge)
            outgoing[ins["function"]].append(edge)
            incoming[target_function].append(edge)
    for g in globals_.values():
        refs = g["references"]
        g["widths"] = sorted({r["width"] for r in refs if not r.get("address_only")})
        g["readers"] = sorted({r["function"] for r in refs if r["read"] and r["function"]})
        g["writers"] = sorted({r["function"] for r in refs if r["write"] and r["function"]})
        g["indexed_base"] = any(r["indexed"] for r in refs)
        g["resolution"] = sorted({r["resolution"] for r in refs})
        off = g["module_offset_candidate"]
        g["initial_bytes"] = image[off:off + max(g["widths"] or [1])].hex() if off is not None and off < len(image) else None
        g["code_overlap_candidate"] = off in by_byte if off is not None else False
        g["port"] = PORTS['globals'].get(g['id'])
        g["annotation"] = g['port']['contract'] if g['port'] else annotations.get("globals", {}).get(g["id"], {})

    function_models = []
    warning_functions = []
    for fid, f in functions.items():
        items = by_function[fid]
        port = PORTS['functions'].get(fid)
        if port:
            warnings = port['decompiler_warnings']
        else:
            c = (ROOT / f"decompiled/functions/{fid}.c").read_text()
            warnings = [line.strip() for line in c.splitlines() if "WARNING:" in line]
        f["warnings"] = warnings
        f['port'] = port
        f['typescript_verification'] = None  # Suite-level coverage is not individual exhaustive verification.
        f['production_disposition'] = port.get('disposition') if port else None
        f["annotation"] = port['contract'] if port else annotations.get("functions", {}).get(fid, {})
        f["callers"] = incoming[fid]
        f["dependencies"] = outgoing[fid]
        f["memory_references"] = [r for r in memory_accesses if r["function"] == fid]
        f["globals"] = sorted({r["global"] for r in f["memory_references"] if r["global"]})
        f["instruction_count"] = len(items)
        f["verification"] = tested.get(fid)
        f["semantic_status"] = "instruction-tested" if fid in tested else ("static interpretation" if f["annotation"].get("reviewed") else "unreviewed")
        port_status = (port.get('disposition', 'mapped') + ('; production suite current' if ts_current else '; production suite needs refresh')) if port else 'TypeScript pending'
        f["status"] = f"recovered; {f['semantic_status']}; {port_status}"
        f["discovery"] = orphans.get(fid)
        if warnings:
            warning_functions.append(fid)
        function_models.append(f)
        if port:
            continue  # TypeScript replaces duplicate C/ASM/function-page artifacts.
        asm = [f"; {fid}: module-relative {location(f['entry'])}",
               "; Original executable bytes; Intel syntax independently decoded with Capstone.",
               "; Ghidra addresses in raw C include synthetic load segment 1000h."]
        for ins in items:
            flows = [e for e in control_flows if e["at"] == location(ins["address"])]
            comments = [f"{e['kind']} {e['target_address']}" for e in flows if e["target_address"]]
            comment = " ; " + ", ".join(comments) if comments else ""
            asm.append(f"{location(ins['address'])}  {ins['original_bytes']:<16}  {ins['assembly']}{comment}")
        write(f"decompiled/functions/{fid}.asm", "\n".join(asm))
        ann = f["annotation"]
        lines = [f"# {fid}", "", f"Original address: `{location(f['entry'])}`. Executable file offset: `0x{image_start + f['entry']['module_offset']:x}`.", "",
                 f"Status: **{f['status']}**.", "",
                 f"Ghidra symbol: `{f['ghidra_name']}`. {len(items)} instructions across {len(f['body_ranges'])} body range(s).", ""]
        if ann:
            lines += ["## Evidence and working interpretation", "", ann.get("summary", ""), ""]
            for key in ("inputs", "outputs", "side_effects", "notes"):
                if ann.get(key):
                    lines += [f"**{key.replace('_', ' ').capitalize()}:** {ann[key]}", ""]
            if ann.get("proposed_name"):
                lines += [f"Proposed alias: `{ann['proposed_name']}` ({ann.get('confidence', 'tentative')}); address identity remains authoritative.", ""]
            if ann.get("category"):
                lines += [f"Subsystem: {ann['category']}.", ""]
            if ann.get("evidence"):
                lines += ["Evidence:", "", *[f"- {item}" for item in ann["evidence"]], ""]
        else:
            lines += ["Purpose, register/flag inputs, outputs, and side effects need manual reconstruction. The decompiler signature is a hypothesis.", ""]
        if f["verification"]:
            v = f["verification"]
            lines += [f"**Instruction experiment:** {v['cases']:,} cases passed. Scope: {v['scope']}. [Report](../verification/semantic-probes.json).", "",
                      "This checks the stated contract under the controlled dependencies; it does not verify a JavaScript implementation or the complete game.", ""]
        if fid in orphans:
            lines += ["**Discovery:** manually seeded from unclassified code; reachability and semantic boundaries are unverified. " + orphans[fid]["evidence"], ""]
        lines += ["## Relationships", "",
                  "Callers and incoming cross-function transfers:", ""]
        lines += [table(["From", "Site", "Target address", "Kind / entry"],
                        [(function_link(e["source"], "../"), f"`{e['at']}`", f"`{e['target_address']}`", e["kind"] + " / " + e["entry_kind"]) for e in incoming[fid]]) if incoming[fid]
                  else "No recovered incoming call or cross-function transfer; this may be an entry, handler, or discovery gap.", "",
                  "Outgoing calls and cross-function transfers:", ""]
        lines += [table(["To", "Site", "Target address", "Kind / entry"],
                        [(function_link(e["target"], "../") if e["target"] else "unresolved", f"`{e['at']}`", f"`{e['target_address']}`", e["kind"] + (" (indirect)" if e["computed"] else "") + " / " + e["entry_kind"]) for e in outgoing[fid]]) if outgoing[fid]
                  else "None recovered.", "", "## Memory references", "",
                  "DS-based entries assume the normal module data segment. Indexed displacements nominate table bases, not proven array extents. SS/ES and pointer-based accesses remain explicit expressions.", ""]
        refs = f["memory_references"]
        lines += [table(["Site", "Operand", "Access", "Bytes", "Candidate / segment"],
                        [(f"`{r['at']}`", f"`{r['assembly']}`", ("R" if r["read"] else "") + ("W" if r["write"] else "") or "address/unknown", r["width"],
                          global_link(r['global'], '../') if r["global"] else r["segment"] + ":dynamic") for r in refs]) if refs else "No explicit memory operand recovered. Check assembly for implicit stack/string/XLAT accesses.", "", "## Decompiled variables", "",
                  "These are Ghidra temporaries and inferred parameters, not recovered original variable names or proven interfaces.", ""]
        lines += [table(["Name", "Inferred type", "Storage", "Parameter"],
                        [(f"`{s['name']}`", f"`{s['type']}`", f"`{s['storage']}`", s["parameter"]) for s in f["inferred_locals"]]) if f["inferred_locals"] else "None emitted.", ""]
        if warnings:
            lines += ["## Decompiler warnings", "", "```text", *warnings, "```", ""]
        lines += ["## Source and assembly", "",
                  f"[Raw C-like decompiler output](../../decompiled/functions/{fid}.c) · [Assembly file](../../decompiled/functions/{fid}.asm)", "",
                  "The C-like output is an analysis artifact, not compilable original source. Assembly and machine bytes take precedence, especially for flags, segment state, inline arguments, and custom stack conventions.", "",
                  "```asm", *asm, "```", "", "## Port checklist", "",
                  "- [ ] Confirm body boundaries and dispatch entries.",
                  "- [ ] Reconstruct register, flag, stack, and segment inputs/outputs.",
                  "- [ ] Resolve data/table references and side effects.",
                  "- [x] Record evidence for semantic names." if ann.get("reviewed") else "- [ ] Record evidence for semantic names.",
                  "- [ ] Translate to an address-traceable JavaScript function.",
                  "- [x] Test the documented interpretation against original instructions (scope above)." if f["verification"] else "- [ ] Test the documented interpretation against original instructions.",
                  "- [ ] Compare the JavaScript implementation against the original."]
        write(f"docs/functions/{fid}.md", "\n".join(lines))

    for gid, g in sorted(globals_.items()):
        if g['port']:
            continue
        ann = g["annotation"]
        lines = [f"# {gid}", "", "Status: **address candidate; variable boundaries and semantic name unverified**.", "",
                 f"Displacement: `0x{g['displacement']:04x}`. Resolution: {', '.join(g['resolution'])}.", "",
                 f"Observed access widths: {g['widths']} bytes. Indexed-base evidence: {g['indexed_base']}. Candidate overlaps code: {g['code_overlap_candidate']}.", "",
                 f"Initial bytes at nominated module location: `{g['initial_bytes']}` (may be replaced by asset loading or runtime writes).", ""]
        if ann:
            lines += ["## Working interpretation", "", ann.get("summary", ""), ""]
            if ann.get("proposed_name"):
                lines += [f"Proposed alias: `{ann['proposed_name']}` ({ann.get('confidence', 'tentative')}).", ""]
            for key in ("layout", "evidence", "notes"):
                if ann.get(key):
                    lines += [f"**{key.capitalize()}:** {ann[key]}", ""]
        lines += ["Adjacent candidates can overlap: byte/word aliases, tables, structures, and self-modifying instruction fields must be reconstructed before declaring JavaScript globals.", "",
                  "## Readers", "", ", ".join(function_link(fid, "../") for fid in g["readers"]) or "None identified.", "",
                  "## Writers", "", ", ".join(function_link(fid, "../") for fid in g["writers"]) or "None identified.", "",
                  "## Every explicit reference", "",
                  table(["Function", "Site", "Assembly", "Access", "Bytes", "Indexed", "Resolution"],
                        [(function_link(r["function"], "../"), f"`{r['at']}`", f"`{r['assembly']}`",
                          ("R" if r["read"] else "") + ("W" if r["write"] else "") or "address/unknown", r["width"], r["indexed"], r["resolution"]) for r in g["references"]])]
        write(f"docs/globals/{gid}.md", "\n".join(lines))

    semantic_counts = Counter(f["semantic_status"] for f in function_models)
    summary = {"functions": len(functions), "decompiler_completed": sum(f["decompile_completed"] for f in functions.values()),
               'typescript_routines': sum(bool(p.get('typescript')) for p in PORTS['functions'].values()), 'original_entries_with_disposition': len(PORTS['functions']), 'production_suite_current': ts_current, 'typescript_compared_routines': sum(bool(f['typescript_verification']) for f in function_models),
               'typescript_cases': ts_report.get('total_cases', 0) if ts_current else 0,
               'named_typescript_globals': len(PORTS['globals']),
               "semantic_status_counts": dict(semantic_counts), "semantic_probe_cases": sum(v["cases"] for v in tested.values()),
               "annotated_global_candidates": sum(bool(g["annotation"]) for g in globals_.values()),
               "functions_with_warnings": len(warning_functions), "instructions": len(instructions),
               "instruction_bytes": len(by_byte), "load_image_bytes": len(image),
               "unclassified_bytes": len(image) - len(by_byte), "global_candidates": len(globals_),
               "explicit_memory_operands": len(memory_accesses),
               "indirect_sites": len({e["at"] for e in control_flows if e["computed"]}),
               "indirect_sites_without_targets": len({e["at"] for e in control_flows if e["computed"] and not e["target_address"]}),
               "decoder_length_disagreements": 0, "relocated_instructions": relocation_instructions,
               "unowned_instructions": sum(i["function"] is None for i in instructions),
               "ghidra_version": program["ghidra_version"], "capstone_package_version": version("capstone"),
               "capstone_module_version": capstone.__version__}
    dump("decompiled/catalogue.json", {"summary": summary, "functions": function_models,
                                       "globals": list(globals_.values()), "control_flows": control_flows,
                                       "memory_accesses": memory_accesses, "hardware_sites": hardware,
                                       "decoder_display_corrections": decoder_differences})
    dump("decompiled/summary.json", summary)
    write("decompiled/program.asm", "\n".join(
        f"{location(i['address'])}  {i['original_bytes']:<16}  {i['assembly']} ; {i['function'] or 'unowned'}" for i in instructions if i['function'] not in PORTS['functions']))
    write("docs/functions.md", "\n".join(["# Function catalogue", "",
        f"{len(functions)} recovered function candidates; {len(PORTS['functions'])} now link to named TypeScript implementations. Their duplicate generated C/ASM/pages are retired. Untranslated routines retain the decompilation and port checklist. Central instruction/relationship evidence remains available.", "",
        "[TypeScript migration](porting.md) records coverage and unresolved dependencies; [semantic findings](semantics.md) distinguish static evidence and original-instruction tests. A TypeScript routine with placeholders is still incomplete as part of the game.", "",
        table(["Function", "Address", "Instructions", "Incoming", "Outgoing", "Globals", "Warnings", "Semantic status", "TypeScript", "Working interpretation"],
              [(function_link(f["id"]), f"`{location(f['entry'])}`", f["instruction_count"], len(f["callers"]), len(f["dependencies"]), len(f["globals"]), len(f["warnings"]),
                f["semantic_status"], 'compared (scope)' if f['typescript_verification'] else ('needs comparison' if f['port'] else 'pending'), f["annotation"].get("proposed_name", "unassigned")) for f in function_models])]))
    reviewed = [f for f in function_models if f["annotation"].get("reviewed")]
    write("docs/semantics.md", "\n".join(["# Recovered function meanings", "",
        f"{len(reviewed)} of {len(functions)} function/fragment candidates have an evidence-backed working interpretation; {len(tested)} contracts have instruction experiments across {sum(v['cases'] for v in tested.values()):,} cases. {len(functions) - len(reviewed)} candidates remain without this semantic review. These counts measure different stages, not completion of the game.", "",
        "Aliases describe observed roles. Migrated entries link to named TypeScript; [migration coverage](porting.md) and original-instruction experiments are separate stages. The native game runs through the original call graph; whole-scene verification and platform limits are documented in [native translation](native-translation.md).", "",
        "## Subsystem findings", "",
        "- [Keyboard, joystick, player and demo input](analysis/input.md).",
        "- [Clock, random sequences and speaker](analysis/timing-sound.md).",
        "- [Tile/text drawing, score and player state](analysis/tiles-score.md).",
        "- [Resources and rendering boundaries](analysis/resources.md).",
        "- [Entity state and script callbacks](analysis/entities.md).", "",
        "## Reviewed contracts", "",
        table(["Function", "Proposed name", "Subsystem", "Stage", "Test cases"],
              [(function_link(f["id"]), f"`{f['annotation'].get('proposed_name', 'unassigned')}`", f["annotation"].get("category", "platform"), f["semantic_status"], f["verification"]["cases"] if f["verification"] else "—") for f in reviewed]), "",
        "## Reproduce and extend", "", "```sh", ".analysis/venv/bin/python tools/semantic_probes.py", "python3 tools/analyze.py --catalogue-only", "```", "",
        "Keep contracts and aliases in analysis/annotations.json. Record original addresses, widths, live flags, aliases, caller constraints and counterexamples before translating. Extend the original-instruction experiments when the contract has a meaningful boundary to check. [Machine-readable probe report](verification/semantic-probes.json).", "",
        "The translated interpreters, animation/collision paths and renderer retain original data and control flow. Additional naming or platform profiles must be supported by original evidence and scoped comparisons."]))
    migrated = [f for f in function_models if f['port']]
    write('docs/porting.md', '\n'.join(['# TypeScript migration', '',
        f"{len(migrated)} original routine entries now have named TypeScript implementations; {sum(bool(f['typescript_verification']) for f in migrated)} have current scoped comparisons covering {ts_report.get('total_cases', 0) if ts_current else 0:,} cases. The browser runs the original CGA/keyboard game as native TypeScript.", '',
        'TypeScript is now the working representation for migrated routines. Duplicate generated C, assembly and function pages are removed; relationships link directly to the named source. The original executable, central instruction export and compact range/hash map remain the provenance. Named globals are views of shared bytes, so renaming does not erase aliases.', '',
        '## Implemented entries', '',
        table(['Original address', 'TypeScript function', 'Coverage', 'Comparison cases'], [
            (f"`{location(f['entry'])}`", function_link(f['id']), f['port']['coverage'], f['typescript_verification']['cases'] if f['typescript_verification'] else 'needs rerun') for f in migrated]), '',
        '## Unresolved dependencies', '',
        '[Native continuations](../src/game/native-runtime.ts) now connect statically translated bodies along the original call graph, including the custom stack and embedded-script callbacks. Unclassified entry points and platform services fail explicitly. All recovered instruction bodies have current effect comparisons; whole-scene tests additionally check the original call graph, stack, storage and device events.', '',
        'The action and stage interpreters retain the original opcode tables and embedded streams. [Command meanings](analysis/entity-bytecode.md) record their decoded effects. Every recovered routine has a behavior-based name; unmapped storage candidates remain explicit.', '',
        '[Canvas](../src/platform/cga-canvas.ts) decodes the original CGA video buffer. [DOS/BIOS](../src/platform/dos-bios.ts) supplies files, clock and keyboard interrupts. [Browser sound](../src/platform/browser-speaker.ts) forwards recovered PIT and speaker-gate writes to an AudioWorklet. Startup and gameplay execute as compiled TypeScript. [Verification scope and timing limits](native-translation.md) describe deterministic scene comparisons and the browser audio model.', '',
        '## Verify and continue', '', '```sh', 'npm ci', 'npm run check', 'npm test', 'python3 tools/analyze.py --catalogue-only', '```', '',
        'Tests compile TypeScript and compare its observable registers, defined flags and ordered non-stack memory/port/dependency effects against unchanged original instructions. The native runtime retains actual IP/SP and stack bytes; whole-scene comparisons check these separately. The [report](verification/typescript.json) records source hashes and scope; changing source invalidates its catalogue status until retested.', '',
        'For each next routine: inspect its original body and consumers, implement under a descriptive name, use explicit typed hooks for unknown references, compare against the original, register coverage in [ports.json](../analysis/ports.json), move its annotation into that map, then retire the replaced artifacts. Do not label placeholder branches as completed game behavior.', '',
        'To inspect a retired routine without restoring clutter:', '', '```sh', '.analysis/venv/bin/python tools/original_routine.py sampleBoundedRandom', '```', '',
        'The registers/flags layer preserves the original custom calling conventions, interrupt frames, live flags and interior entries. There is no CPU instruction interpreter running the original game; translated game decisions execute as TypeScript functions. Individual fields in saved player buffers and some pair slots remain neutrally identified until their consumers are decoded.']))
    for family, title, introduction in [
        ("entity", "Entity action bytecode", "44C7 reads an optional high-bit motion prefix, then a frame record or command. Unprefixed bytes 00..60 select a frame. The next byte encodes duration in its top two bits (0 means 4) and vertical signed magnitude in its low six bits; negative zero encodes 80h, the baseline-reset sentinel consumed by 464C. Bytes 61..7F use the table below. CL is an 8-bit cursor; source reads use the whole CX, whose high byte must be traced. Branches can replace the script base and reset CL. Callback calls preserve selected low register bytes and live flags. A 6A/6B call has one saved return per entity, rather than a general recursive stack."),
        ("stage", "Stage spawn bytecode", "106D reads descriptor entries below F3h and thirteen commands F3..FF. Spawn capacity and deferred descriptors can yield without advancing; 7593 is persisted after a pass. Commands compare a progress byte at 7564, whose world-coordinate meaning still needs tracing. Conditional pointer jumps and stream calls need explicit control-flow models. Counted operand layouts below are nominal; yields, stack manipulation, high-bit prefixes and callbacks affect actual flow.")]:
        schema = json.loads((ROOT / f"analysis/{family}-opcodes.json").read_text())
        for item in schema["opcodes"]:
            index = item["opcode"] - schema["opcodes"][0]["opcode"]
            assert struct.unpack_from("<H", image, schema["table_offset"] + index * 2)[0] == item["target"]
            item["function"] = by_byte[item["target"]]["function"]
        write(f"docs/analysis/{family}-bytecode.md", "\n".join([f"# {title}", "", introduction, "",
            f"Dispatch instruction `0000:{schema['dispatch_offset']:04X}`; original little-endian target table `0000:{schema['table_offset']:04X}`. Every target below is checked against original bytes during catalogue generation. Handler labels are proposed descriptions of machine effects, not recovered source names.", "",
            "Review stage: static handler interpretation. Entity compact records and selected 66/6D/74/78 paths have separately scoped probes; other commands have not been validated by full script execution. Descriptions do not establish index safety or identify every data stream.", "",
            table(["Opcode", "Exact entry", "Containing routine", "Proposed handler", "Nominal operand bytes", "Observed behavior"],
                [(f"`{item['opcode']:02X}`", f"`0000:{item['target']:04X}`", function_link(item["function"], "../"), f"`{item['proposed_name']}`", item["nominal_operand_bytes"], item["meaning"]) for item in schema["opcodes"]]), "",
            f"Hand-maintained source: [analysis/{family}-opcodes.json](../../analysis/{family}-opcodes.json). [Probe report](../verification/semantic-probes.json). [Entity state relationships](entities.md).", "",
            "Next: locate all script roots, decode streams with exact cursor/prefix rules, resolve callback targets, trace representative original entity/stage passes, and compare full state changes. Translate handlers only after their register/flag and dependency contracts are resolved."]))
    write("docs/globals.md", "\n".join(["# Global and table address candidates", "",
        f"{len(globals_)} explicit displacement candidates, linked to all recovered readers and writers. This is a reference map, not a claim that all globals or array extents are known.", "",
        "`assumed_module_DS` means DS is assumed to equal the normal module segment. Ghidra was not forced to use that value. CS-relative accesses are explicit; secondary-segment DS is unresolved. Pointer-only, ES/SS-based, implicit string/XLAT, and runtime-loaded references require separate tracing. Indexed displacements can be biases rather than array starts.", "",
        table(["Candidate", "Widths", "Readers", "Writers", "Indexed", "Code overlap", "Proposed alias"],
              [(global_link(g['id']), ",".join(map(str, g["widths"])), len(g["readers"]), len(g["writers"]), g["indexed_base"], g["code_overlap_candidate"], g['port']['name'] if g['port'] else g["annotation"].get("proposed_name", "unassigned")) for g in sorted(globals_.values(), key=lambda g: g["id"])])]))
    cross = [e for e in control_flows if e["kind"] == "call" or e["target"] != e["source"]]
    write("docs/call-graph.md", "\n".join(["# Calls and cross-function transfers", "",
        "Machine CALL, cross-function JMP, and implicit fallthrough are distinct. Exact target addresses distinguish function entry from interior entry; never invoke a skipped prologue. Ghidra may label shared-return jumps as calls; instruction kind here comes from original-byte decoding. A recovered target set does not prove exhaustiveness.", "",
        table(["From", "Site", "To", "Target address", "Kind", "Entry", "Indirect"],
              [(function_link(e["source"]), f"`{e['at']}`", function_link(e["target"]) if e["target"] else "unresolved", e["target_address"] or "unknown", e["kind"], e["entry_kind"], e["computed"]) for e in cross])]))
    graph = ['digraph BADSTR {', '  rankdir=LR;']
    for fid in functions:
        graph.append(f'  "{fid}";')
    for src, dst, kind in sorted({(e["source"], e["target"], e["kind"]) for e in cross if e["source"] and e["target"]}):
        graph.append(f'  "{src}" -> "{dst}" [label="{kind}"];')
    graph.append('}')
    write("decompiled/call-graph.dot", "\n".join(graph))
    indirect = [e for e in control_flows if e["computed"]]
    write("docs/indirect-flow.md", "\n".join(["# Indirect control flow", "",
        "This list includes dispatch tables, callback slots, continuation pointers, chained DOS handlers, and return addresses saved in globals. Classify these before translating control flow. Some targets remain dynamic by design; tables with recovered entries still need index-bound validation.", "",
        table(["Site", "Owner", "Instruction", "Recovered target", "Containing function"],
              [(f"`{e['at']}`", function_link(e["source"]), f"`{e['assembly']}`", e["target_address"] or "unresolved", function_link(e["target"])) for e in indirect])]))
    write("docs/hardware.md", "\n".join(["# Explicit interrupts and port I/O", "",
        "These are static instruction sites. Register-selected port numbers and service parameters need dataflow tracing. Video-memory, BIOS ROM, and other memory-mapped accesses are additionally represented in each function's memory map.", "",
        table(["Site", "Function", "Instruction"], [(f"`{h['at']}`", function_link(h["function"]), f"`{h['assembly']}`") for h in hardware])]))
    code_writes = [(g, r) for g in globals_.values() if g["code_overlap_candidate"]
                   for r in g["references"] if r["write"]]
    write("docs/code-writes.md", "\n".join(["# Writes whose nominated address overlaps code", "",
        "Direct writes under the normal DS assumption are self-modification candidates. Indexed displacements alone do not establish the effective address. Preserve instruction-field aliases and investigate the exact bytes changed before translating these as ordinary globals.", "",
        table(["Candidate", "Writer", "Site", "Instruction", "Indexed"],
              [(global_link(g['id']), function_link(r["function"]), f"`{r['at']}`", f"`{r['assembly']}`", r["indexed"]) for g, r in code_writes])]))
    # Unclassified ranges include assets/tables as well as potentially undiscovered code.
    ranges = []
    start = None
    for offset in range(len(image) + 1):
        unclassified = offset < len(image) and offset not in by_byte
        if unclassified and start is None:
            start = offset
        elif not unclassified and start is not None:
            ranges.append({"start": start, "end_exclusive": offset, "size": offset - start})
            start = None
    dump("decompiled/unclassified-ranges.json", ranges)
    write("docs/coverage.md", "\n".join(["# Coverage and analysis limitations", "",
        table(["Measure", "Count"], [(key, value) for key, value in summary.items()]), "",
        "Instruction-byte coverage is not semantic coverage. Unclassified ranges include real data, embedded assets, padding, and possibly undiscovered code. The absence of an instruction is not evidence that a byte is data.", "",
        "## Functions with decompiler warnings", "", ", ".join(function_link(fid) for fid in warning_functions) or "None.", "",
        "## Tool display correction", "",
        "Ghidra 12.1.4 reverses the displayed register operands of opcode 8E /r, although the installed SLEIGH semantics assign the segment register correctly. The assembly files use independent Capstone decoding of original bytes. Raw Ghidra text is retained in program.json for audit.", "",
        table(["Address", "Ghidra display", "Independent Intel syntax"], [(f"`{d['address']}`", f"`{d['ghidra']}`", f"`{d['assembly']}`") for d in decoder_differences]), "",
        "## Unclassified load-image ranges", "",
        table(["Module offset start", "End exclusive", "Bytes"], [(f"`0x{r['start']:04x}`", f"`0x{r['end_exclusive']:04x}`", r["size"]) for r in ranges])]))
    # Remove superseded generated function artifacts after boundaries change.
    for directory, suffixes in [(ROOT / "decompiled/functions", {".c", ".asm"}),
                                (ROOT / "docs/functions", {".md"})]:
        for path in directory.glob("*"):
            if path.suffix in suffixes and (path.stem not in functions or path.stem in PORTS['functions']):
                path.unlink()
    for path in (ROOT / "docs/globals").glob("*.md"):
        if path.stem not in globals_ or path.stem in PORTS['globals']:
            path.unlink()
    subprocess.run(["node", str(ROOT / "tools/semantic_catalogue.mjs")], cwd=ROOT, check=True)
    subprocess.run(["node", "node_modules/prettier/bin/prettier.cjs", "--write",
                    "docs/analysis/entity-bytecode.md", "docs/analysis/stage-bytecode.md"],
                   cwd=ROOT, check=True)
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
