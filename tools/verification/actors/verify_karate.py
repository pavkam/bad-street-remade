"""Verify the Level 6 karate tape and the two original linked-action callbacks.

From the evidence checkout, run npm run build:reference, then
.analysis/venv/bin/python tools/verification/actors/verify_karate.py
"""

from pathlib import Path
import subprocess
import sys

TOOLS = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(TOOLS))
from semantic_probes import Machine

LINKED_SLOT = 0x77AA
PREVIOUS_ACTION = 0x7778
KARATE_SLOT = 2
PLAYER_SLOT = 0


def verify_callbacks():
    machine = Machine()
    machine.w8(LINKED_SLOT + KARATE_SLOT, PLAYER_SLOT)
    for command in range(256):
        machine.w8(PREVIOUS_ACTION + PLAYER_SLOT, command)
        for incoming_carry in (0, 1):
            # The interpreter reads only carry at 4ca6. The second callback's
            # AND clears it even when the low action bit is set.
            for entry, expected in ((0x5E2D, command != 2), (0x5E3D, False)):
                machine.reset(BX=KARATE_SLOT, CX=0, EFLAGS=0x202 | incoming_carry)
                machine.run(entry, budget=20)
                carry = bool(machine.reg("EFLAGS") & 1)
                if carry != expected:
                    raise AssertionError(
                        f"{entry:04x} with saved action {command} and incoming "
                        f"carry {incoming_carry} returned carry {int(carry)}"
                    )
    print("Both original callbacks matched all 256 saved actions and both incoming carries.")


if __name__ == "__main__":
    # The scene recorder verifies the executable hash and checks every captured interval.
    subprocess.run(
        ["node", "tests/replays/capture-original.mjs", "--verify", "karate-followup"],
        cwd=TOOLS.parent,
        check=True,
    )
    verify_callbacks()
