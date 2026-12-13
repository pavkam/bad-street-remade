#!/usr/bin/env python3
"""Execute selected original 8086 instructions to check a recovered interpretation.

This is a small routine-level reference probe, not a DOS emulator or a game port.
"""
import hashlib
import json
from pathlib import Path
import struct

import unicorn
from unicorn import Uc, UC_ARCH_X86, UC_MODE_16, UC_HOOK_MEM_WRITE
from unicorn.x86_const import *

ROOT = Path(__file__).resolve().parents[1]


def sample_model(state, bound):
    while True:
        high = state & 0x80
        state = (state << 1) & 0xFF
        if high:
            state ^= 0x1D
        mask = 0
        while True:
            mask = ((mask << 1) | 1) & 0xFF
            if mask >= bound:
                break
        result = mask & state
        if result < bound:
            return state, result


def main():
    binary = (ROOT / "game/badstr.exe").read_bytes()
    assert hashlib.sha256(binary).hexdigest() == "8ac5b2f6a82de59ea939eda9a86454f060236d2d2c74d13bd8439d830577611b"
    cpu = Uc(UC_ARCH_X86, UC_MODE_16)
    cpu.mem_map(0, 0x40000)
    cpu.mem_write(0x10000, binary[0x200:])
    cpu.reg_write(UC_X86_REG_CS, 0x1000)
    cpu.reg_write(UC_X86_REG_DS, 0x1000)
    cpu.reg_write(UC_X86_REG_SS, 0x2000)
    expected_write_addresses = {0x17542, 0x17543}

    def memory_write(uc, access, address, size, value, user_data):
        if not set(range(address, address + size)) <= expected_write_addresses:
            raise AssertionError(f"Unexpected original-code memory write at {address:x}")

    cpu.hook_add(UC_HOOK_MEM_WRITE, memory_write)
    bounds = [1, 2, 3, 7, 15, 16, 31, 127, 128, 129, 254, 255]
    cases = [(state, bound) for state in range(256) for bound in bounds]
    digest = hashlib.sha256()
    for state, bound in cases:
        expected = sample_model(state, bound)
        cpu.mem_write(0x17542, bytes([state, bound]))
        cpu.reg_write(UC_X86_REG_AX, 0xA5CC)
        cpu.reg_write(UC_X86_REG_SP, 0xFF00)
        cpu.mem_write(0x2FF00, struct.pack("<H", 0xFFF0))
        cpu.reg_write(UC_X86_REG_EFLAGS, 2)
        cpu.emu_start(0x10061, 0x1FFF0, count=10000)
        assert cpu.reg_read(UC_X86_REG_IP) == 0xFFF0, (state, bound, "did not return")
        actual = tuple(cpu.mem_read(0x17542, 2))
        assert actual == expected, (state, bound, expected, actual)
        assert cpu.reg_read(UC_X86_REG_AX) == (0xA500 | expected[1])
        assert cpu.reg_read(UC_X86_REG_SP) == 0xFF02
        assert cpu.reg_read(UC_X86_REG_EFLAGS) & 0x41 == 1  # CMP leaves CF=1 and ZF=0.
        digest.update(bytes([state, bound, *actual]))
    cpu.mem_write(0x17542, bytes([1, 0]))
    cpu.reg_write(UC_X86_REG_SP, 0xFF00)
    cpu.mem_write(0x2FF00, struct.pack("<H", 0xFFF0))
    cpu.emu_start(0x10061, 0x1FFF0, count=2048)
    assert cpu.reg_read(UC_X86_REG_IP) != 0xFFF0
    report = {
        "scope": "Original machine-code routine 0000:0061 only; not a complete DOS/game run",
        "executable_sha256": hashlib.sha256(binary).hexdigest(),
        "unicorn_version": unicorn.__version__,
        "function": "f_0000_0061", "cases": len(cases), "states": "all 256 byte values",
        "bounds": bounds, "comparison": "literal recovered Python model vs original 8086 instructions",
        "checked": ["updated state", "stored result", "AL", "preserved AH", "stack return", "CF", "ZF", "memory write addresses"],
        "case_digest_sha256": digest.hexdigest(),
        "zero_bound_probe": "Did not return within 2048 instructions; static unsigned comparison rejects every result for bound zero",
        "javascript_implemented": False,
    }
    output = ROOT / "docs/verification/routine-probes.json"
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(report, indent=2) + "\n")
    print(f"Matched original 0000:0061 for {len(cases)} cases; recorded docs/verification/routine-probes.json")


if __name__ == "__main__":
    main()
