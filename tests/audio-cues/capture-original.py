"""Reproduce the PC speaker transcript from the seven hash-verified DOS inputs.

Run with the evidence checkout's Unicorn environment. Writes TSV to stdout.
"""
import hashlib
import json
import struct
import subprocess
import sys
from pathlib import Path

from unicorn import Uc, UC_ARCH_X86, UC_MODE_16, UC_HOOK_INSN
from unicorn import x86_const as x86

REVISION = "30da342def0e045a49adff4ea7f76b03e1b8fe8d"
BASE = 0x10000


def checked_image(root):
    def git(*args):
        return subprocess.check_output(["git", "-C", root, *args])

    assert git("rev-parse", "HEAD").decode().strip() == REVISION
    manifest = json.loads(git("show", REVISION + ":decompiled/executable.json"))
    assert len(manifest["files"]) == 7
    for entry in manifest["files"]:
        data = (root / "game" / entry["name"]).read_bytes()
        assert hashlib.sha256(data).hexdigest() == entry["sha256"], entry["name"]
    return (root / "game/badstr.exe").read_bytes()


class OriginalSpeaker:
    def __init__(self, executable, cue):
        self.cpu = Uc(UC_ARCH_X86, UC_MODE_16)
        self.cpu.mem_map(0, 0x100000)
        header_size = struct.unpack_from("<H", executable, 8)[0] * 16
        self.cpu.mem_write(BASE, executable[header_size:])
        count = struct.unpack_from("<H", executable, 6)[0]
        table = struct.unpack_from("<H", executable, 24)[0]
        for entry in range(count):
            offset, segment = struct.unpack_from("<HH", executable, table + entry * 4)
            address = BASE + segment * 16 + offset
            word = int.from_bytes(self.cpu.mem_read(address, 2), "little")
            self.cpu.mem_write(address, struct.pack("<H", word + 0x1000))
        self.cpu.mem_write(BASE + 0x7631, bytes([cue, 0]))
        self.gate = 0
        self.output = []
        self.cpu.hook_add(UC_HOOK_INSN, self.read_port, None, 1, 0, x86.UC_X86_INS_IN)
        self.cpu.hook_add(UC_HOOK_INSN, self.write_port, None, 1, 0, x86.UC_X86_INS_OUT)

    def read_port(self, cpu, port, size, _):
        assert (port, size) == (0x61, 1)
        return self.gate

    def write_port(self, cpu, port, size, value, _):
        assert size == 1
        self.output.append((port, value))
        if port == 0x61:
            self.gate = value

    def call(self, ip):
        for name, value in dict(AX=0, BX=0, CX=0, DX=0, SI=0, DI=0, BP=0,
                                CS=0x1000, DS=0x1000, ES=0x1000, SS=0x2000,
                                SP=0x7ffe, EFLAGS=0x202).items():
            self.cpu.reg_write(getattr(x86, "UC_X86_REG_" + name), value)
        self.cpu.mem_write(0x27ffe, b"\xff\xff")
        self.cpu.emu_start(BASE + ip, BASE + 0xffff, count=100000)
        assert self.cpu.reg_read(x86.UC_X86_REG_IP) == 0xffff

    def tick(self):
        self.output.clear()
        self.call(0x64c1)
        self.call(0x64c1)
        self.call(0x8dd6)
        if self.gate & 3 == 0:
            assert self.output == [(0x61, self.gate)]
            return "-"
        assert self.gate & 3 == 3
        assert [p for p, _ in self.output] == [0x43, 0x42, 0x42, 0x61]
        divisor = self.output[1][1] + 256 * self.output[2][1]
        voice = self.cpu.mem_read(BASE + 0x8d6e, 1)[0]
        return f"{voice}/{divisor}"


def main():
    image = checked_image(Path(sys.argv[1]))
    if "--phrasing" in sys.argv:
        # Audible outer voices plus an inner voice that the PC speaker omits.
        for cue, track, steps in [(3, 3, 7), (10, 5, 18), (20, 4, 31), (23, 3, 90)]:
            speaker = OriginalSpeaker(image, cue)
            for step in range(1, steps + 1):
                speaker.call(0x64c1)
                def byte(address):
                    return speaker.cpu.mem_read(BASE + address + track, 1)[0]
                pitch = byte(0x6468) + 256 * byte(0x646e)
                target = byte(0x6474) + 256 * byte(0x647a)
                print(cue, track, step, byte(0x643c), target, pitch, byte(0x638e) & 1,
                      byte(0x6424), byte(0x642a), byte(0x6430), sep="\t")
                if step % 2 == 0:
                    speaker.call(0x8dd6)
        return
    for cue in range(1, 24):
        speaker = OriginalSpeaker(image, cue)
        ticks = 900 if cue == 1 else 180 if cue == 20 else 80
        print(cue, *(speaker.tick() for _ in range(ticks)), sep="\t")


if __name__ == "__main__":
    main()
