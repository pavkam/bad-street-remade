#!/usr/bin/env python3
"""Show original-byte instructions for an address or named TypeScript routine."""
import argparse
import json
from pathlib import Path
import capstone
from capstone.x86 import X86_OP_IMM

ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser(description=__doc__); parser.add_argument('routine'); args = parser.parse_args()
    ports = json.loads((ROOT/'analysis/ports.json').read_text())
    fid = next((fid for fid,p in ports['functions'].items() if p['name']==args.routine), None)
    if fid is None:
        if args.routine.startswith('f_'): fid=args.routine
        else:
            segment,offset=args.routine.split(':') if ':' in args.routine else ('0',args.routine)
            fid=f'f_{int(segment,16):04x}_{int(offset,16):04x}'
    program=json.loads((ROOT/'decompiled/program.json').read_text())
    function=next((f for f in program['functions'] if f['id']==fid),None)
    if not function:parser.error(f'No original routine {fid}')
    binary=(ROOT/'game/badstr.exe').read_bytes();image=binary[512:]
    decoder=capstone.Cs(capstone.CS_ARCH_X86,capstone.CS_MODE_16);decoder.detail=True
    print(f"; Original body {fid}; executable file offset 0x{function['entry']['module_offset']+512:x}")
    for ins in program['instructions']:
        if ins['function']!=fid:continue
        a=ins['address'];off=a['module_offset'];raw=image[off:off+ins['length']]
        decoded=next(decoder.disasm(raw,a['offset'],count=1));operand=decoded.op_str
        if len(decoded.operands)==1 and decoded.operands[0].type==X86_OP_IMM and (decoded.group(capstone.CS_GRP_CALL) or decoded.group(capstone.CS_GRP_JUMP)):
            operand=f'0x{decoded.operands[0].imm & 65535:x}'
        print(f"{a['relative_segment']:04x}:{a['offset']:04x}  {raw.hex():<16}  {decoded.mnemonic} {operand}")


if __name__=='__main__':main()
