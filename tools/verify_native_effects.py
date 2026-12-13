#!/usr/bin/env python3
"""Compare every recovered instruction's TypeScript effect with original8086 bytes.

This is mechanical translation coverage, not a substitute for semantic contracts
or integration scenarios. DIV faults and undefined flags are recorded separately.
"""
import json,struct,subprocess,hashlib
from pathlib import Path
from unicorn import Uc,UC_ARCH_X86,UC_MODE_16,UC_HOOK_INTR,UC_HOOK_INSN,UC_HOOK_MEM_WRITE,UcError
from unicorn.x86_const import *
import capstone
ROOT=Path(__file__).resolve().parents[1]
NAMES=['AX','BX','CX','DX','SI','DI','BP','SP','CS','DS','ES','SS','IP','EFLAGS']
REG={n:globals()['UC_X86_REG_'+n] for n in NAMES}

def main():
 source_snapshot={str(p.relative_to(ROOT)):hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted((ROOT/'.analysis/abi-reference/src').rglob('*.ts'))}
 program=json.loads((ROOT/'decompiled/program.json').read_text())
 image=(ROOT/'game/badstr.exe').read_bytes()[512:]
 cpu=Uc(UC_ARCH_X86,UC_MODE_16);cpu.mem_map(0,0x110000)
 baseline=bytearray((i*17+3)&255 for i in range(0x100000));baseline[0x10000:0x10000+len(image)]=image
 for off in [0x8907,0x8d17,0x8d23]:struct.pack_into('<H',baseline,0x10000+off,struct.unpack_from('<H',baseline,0x10000+off)[0]+0x1000)
 cpu.mem_write(0,bytes(baseline));writes=[];events=[];fault=[]
 def write(uc,access,address,size,value,data):writes.append([address,size,value&((1<<(size*8))-1)])
 def intr(uc,num,data):
  if num in (0,8) and d.mnemonic=='div':fault.append('divide');uc.emu_stop();return
  uc.reg_write(REG['AX'],(num<<8)|0x55);uc.reg_write(REG['EFLAGS'],uc.reg_read(REG['EFLAGS'])&~1)
 def port_in(uc,port,size,data):return 0xa6 if size==1 else 0xa6a6
 def port_out(uc,port,size,value,data):events.append([port,size,value])
 cpu.hook_add(UC_HOOK_MEM_WRITE,write);cpu.hook_add(UC_HOOK_INTR,intr)
 cpu.hook_add(UC_HOOK_INSN,port_in,None,1,0,UC_X86_INS_IN);cpu.hook_add(UC_HOOK_INSN,port_out,None,1,0,UC_X86_INS_OUT)
 decoder=capstone.Cs(capstone.CS_ARCH_X86,capstone.CS_MODE_16);decoder.detail=True
 fixture=ROOT/'.analysis/native-effects.ndjson';counts={};skipped=[]
 with fixture.open('w') as out:
  for ins in program['instructions']:
   if not ins['function']:continue
   a=ins['address'];d=next(decoder.disasm(image[a['module_offset']:a['module_offset']+15],a['offset'],count=1))
   for scenario in range(4):
    # An isolated instruction requires a fresh oracle: partial REP execution
    # and fault restarts retain internal translation-block state in Unicorn.
    cpu=Uc(UC_ARCH_X86,UC_MODE_16);cpu.mem_map(0,0x110000);cpu.mem_write(0,bytes(baseline))
    cpu.hook_add(UC_HOOK_MEM_WRITE,write);cpu.hook_add(UC_HOOK_INTR,intr)
    cpu.hook_add(UC_HOOK_INSN,port_in,None,1,0,UC_X86_INS_IN);cpu.hook_add(UC_HOOK_INSN,port_out,None,1,0,UC_X86_INS_OUT)
    initial=dict(AX=[0,0xffff,0x1281,0x7f04][scenario],BX=scenario,CX=scenario,DX=[0,1,0x1234,0][scenario],SI=0x300+scenario,DI=0x480+scenario,BP=0x700+scenario,SP=0xff00,CS=0x1000+a['relative_segment'],DS=0x1000,ES=0xb800,SS=0x3000,IP=a['offset'],EFLAGS=[0x202,0xed7,0x246,0xa83][scenario])
    data=[[0x3ff00,struct.pack('<HHH',0x1234,0x1000,0x202).hex()]]
    for address,encoded in data:cpu.mem_write(address,bytes.fromhex(encoded))
    for n,v in initial.items():cpu.reg_write(REG[n],v)
    writes.clear();events.clear();fault.clear()
    # REP is an instruction; Unicorn count executes one element, so compare
    # complete REP separately using its next original instruction as boundary.
    try:
     if d.mnemonic.startswith('rep '):
      cpu.emu_start(a['linear'],a['linear']+d.size,count=16)
     else:cpu.emu_start(a['linear'],0,count=1)
    except UcError as e:fault.append(str(e))
    expected={n:cpu.reg_read(REG[n]) for n in NAMES}
    mask=0xed5
    if d.mnemonic in ('and','or','xor','test'):mask&=~0x10
    if d.mnemonic=='daa':mask&=~0x800
    if d.mnemonic=='mul':mask=0x801|0x600
    if d.mnemonic=='div':mask=0x600
    if d.mnemonic in ('shl','shr','rol','ror','rcl','rcr','sar'):
     count=1 if d.bytes[0] in (0xd0,0xd1) else initial['CX']&255
     if count>1:mask&=~0x800
     if count and d.mnemonic in ('shl','shr','sar'):mask&=~0x10
    if fault:skipped.append({'offset':a['module_offset'],'scenario':scenario,'reason':fault.copy()})
    else:
     out.write(json.dumps({'module_offset':a['module_offset'],'initial':initial,'data':data,'mask':mask,'expected':expected,'writes':writes,'events':events})+'\n')
     counts[ins['function']]=counts.get(ins['function'],0)+1
    for address,width,value in writes:cpu.mem_write(address,bytes(baseline[address:address+width]))
    for address,encoded in data:cpu.mem_write(address,bytes(baseline[address:address+len(bytes.fromhex(encoded))]))
    if fault:
     # A stopped exception leaves Unicorn's pending trap machinery active.
     # Start a clean oracle after a deliberate faulting-operand experiment.
     cpu=Uc(UC_ARCH_X86,UC_MODE_16);cpu.mem_map(0,0x110000);cpu.mem_write(0,bytes(baseline))
     cpu.hook_add(UC_HOOK_MEM_WRITE,write);cpu.hook_add(UC_HOOK_INTR,intr)
     cpu.hook_add(UC_HOOK_INSN,port_in,None,1,0,UC_X86_INS_IN);cpu.hook_add(UC_HOOK_INSN,port_out,None,1,0,UC_X86_INS_OUT)
 print('Generated',sum(counts.values()),'effect comparisons;',len(skipped),'faulting operand cases',flush=True)
 subprocess.run(['node','tests/compare-native-effects.mjs',str(fixture)],cwd=ROOT,check=True)
 assert source_snapshot=={str(p.relative_to(ROOT)):hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted((ROOT/'.analysis/abi-reference/src').rglob('*.ts'))},'Source changed during comparison; rerun'
 report={'role':'verification-only instruction oracle','status':'passed','cases':sum(counts.values()),'functions':counts,'faulting_cases':skipped,'executable_sha256':hashlib.sha256((ROOT/'game/badstr.exe').read_bytes()).hexdigest(),'source_sha256':{str(p.relative_to(ROOT)):hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted((ROOT/'.analysis/abi-reference/src').rglob('*.ts'))},'scope':'Each recovered instruction with four controlled register/flag sets; all registers inclIP/SP, defined flags, ordered writes including stack, port events. Mock external INT services. Faulting operands excluded and listed. This establishes mechanical effects, not semantic meaning or whole-game path coverage.'}
 (ROOT/'docs/verification/oracle-native-effects.json').write_text(json.dumps(report,indent=2)+'\n');fixture.unlink()
if __name__=='__main__':main()
