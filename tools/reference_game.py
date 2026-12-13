#!/usr/bin/env python3
"""Execute unchanged original code with deterministic DOS/BIOS boundaries for comparison."""
import argparse
import json
from pathlib import Path
import struct
from collections import Counter
from unicorn import Uc, UC_ARCH_X86, UC_MODE_16, UC_HOOK_CODE, UC_HOOK_INTR, UC_HOOK_INSN, UC_HOOK_MEM_READ
from unicorn.x86_const import *

ROOT=Path(__file__).resolve().parents[1]
BASE=0x10000
NAMES=['AX','BX','CX','DX','SI','DI','BP','SP','CS','DS','ES','SS','IP','EFLAGS']
REG={n:globals()['UC_X86_REG_'+n] for n in NAMES}


class ReferenceGame:
    def __init__(self,clock='instructions',stop_at=None):
        self.cpu=Uc(UC_ARCH_X86,UC_MODE_16);self.cpu.mem_map(0,0x110000)
        executable=(ROOT/'game/badstr.exe').read_bytes();self.cpu.mem_write(BASE,executable[512:])
        for off in (0x8907,0x8D17,0x8D23):self.write16(BASE+off,self.read16(BASE+off)+0x1000)
        self.cpu.mem_write(0xF0000+0xFFFE,b'\xfe')
        self.write16(0xFF00+2,0xA000);self.cpu.mem_write(0xFF00+0x80,b'\0')
        for vector in [9,0x1C]:
            self.write16(vector*4,vector);self.write16(vector*4+2,0xF000)
            self.cpu.mem_write(0xF0000+vector,b'\xcf')
        for name,value in dict(AX=0,BX=0,CX=0,DX=0,SI=0,DI=0,BP=0,CS=0x1000,DS=0xFF0,ES=0xFF0,SS=0x1000,SP=0x912F,IP=0x834C,EFLAGS=0x202).items():self.reg(name,value)
        self.ticks=0;self.instructions=0;self.mode=3;self.palette=1;self.background=0;self.port61=0
        self.next_handle=5;self.files={};self.services=Counter();self.visited={};self.keys=[];self.exited=False
        self.clock=clock;self.clock_queries=0;self.stop_at=stop_at
        self.resume_far_return=False
        self.timer_interrupts=False;self.pending_ticks=0;self.hardware_keys=[];self.active_key=None;self.port_events=[];self.keyboard_in_flight=False;self.interrupt_shadow=0;self.missing_assets=set();self.messages=[]
        self.cpu.hook_add(UC_HOOK_CODE,self.code)
        self.cpu.hook_add(UC_HOOK_INTR,self.interrupt)
        self.cpu.hook_add(UC_HOOK_INSN,self.port_in,None,1,0,UC_X86_INS_IN)
        self.cpu.hook_add(UC_HOOK_INSN,self.port_out,None,1,0,UC_X86_INS_OUT)
        self.cpu.hook_add(UC_HOOK_MEM_READ,self.memory_read)

    def reg(self,n,value=None):
        if value is not None:self.cpu.reg_write(REG[n],value)
        return self.cpu.reg_read(REG[n])
    def read16(self,address):return struct.unpack('<H',self.cpu.mem_read(address,2))[0]
    def write16(self,address,value):self.cpu.mem_write(address,struct.pack('<H',value&65535))
    def carry(self,value):self.reg('EFLAGS',(self.reg('EFLAGS')&~1)|int(value))
    def zero(self,value):self.reg('EFLAGS',(self.reg('EFLAGS')&~64)|(64 if value else 0))
    def ptr(self,seg='DS',off='DX'):return (self.reg(seg)<<4)+self.reg(off)
    def code(self,cpu,address,size,data):
        if address-BASE==self.stop_at or isinstance(self.stop_at,set) and address-BASE in self.stop_at:self.cpu.emu_stop();return
        if address in (0xF0009,0xF001C):
            if address==0xF0009:
                if self.active_key and not self.active_key[0]&0x80 and self.active_key[0] not in (0x1d,0x2a,0x36,0x38,0x3a) and len(self.keys)<15:
                    self.keys.append((self.active_key[0]<<8)|self.active_key[1])
                self.keyboard_in_flight=False
            # The external BIOS boundary performs its IRET before acknowledging
            # another IRQ of the same level. Original game bytes are untouched.
            stack=(self.reg('SS')<<4)+self.reg('SP')
            ip=self.read16(stack);cs=self.read16(stack+2);flags=self.read16(stack+4)
            self.reg('SP',(self.reg('SP')+6)&65535);self.reg('CS',cs);self.reg('IP',ip);self.reg('EFLAGS',flags|2)
            self.resume_far_return=True;cpu.emu_stop();return
        inhibited=self.interrupt_shadow>0
        if inhibited:self.interrupt_shadow-=1
        if not inhibited and self.reg('EFLAGS')&0x200 and ((self.hardware_keys and not self.keyboard_in_flight) or self.pending_ticks):
            if self.hardware_keys and not self.keyboard_in_flight:self.active_key=self.hardware_keys.pop(0);self.keyboard_in_flight=True;vector=9
            else:self.pending_ticks-=1;vector=0x1C
            for value in [self.reg('EFLAGS'),self.reg('CS'),self.reg('IP')]:
                self.reg('SP',(self.reg('SP')-2)&65535);self.write16((self.reg('SS')<<4)+self.reg('SP'),value)
            self.reg('EFLAGS',self.reg('EFLAGS')&~0x200)
            self.reg('CS',self.read16(vector*4+2));self.reg('IP',self.read16(vector*4))
            self.resume_far_return=True;cpu.emu_stop();return
        self.instructions+=1
        self.visited.setdefault(address-BASE,bytes(cpu.mem_read(address,size)).hex())
        opcode=bytes(cpu.mem_read(address,min(size,2)))
        if opcode[0] in (0xFB,0x17) or opcode[0]==0x8E and len(opcode)>1 and (opcode[1]>>3)&7==2:self.interrupt_shadow=1
        # Unicorn2.1.4 can resume a far RET at the callee's following IP after
        # memory-read-hook cache invalidation, despite the correct stack word.
        # Apply the documented16-bit RETF stack effect and restart at its actual
        # CS:IP. DOSBox-X remains the independent complete-machine reference.
        if cpu.mem_read(address,1)[0]==0xCB:
            stack=(self.reg('SS')<<4)+self.reg('SP')
            ip=self.read16(stack);cs=self.read16(stack+2)
            self.reg('SP',(self.reg('SP')+4)&65535);self.reg('CS',cs);self.reg('IP',ip)
            self.resume_far_return=True;cpu.emu_stop();return
        # Testing clock only: a reproducible tick every10000 executed instructions.
        # Real DOSBox captures independently validate visible/timing behavior.
        tick=self.instructions//10000
        if self.clock=='instructions' and tick!=self.ticks:
            self.ticks=tick;cpu.mem_write(0x46C,struct.pack('<I',tick))
    def clock_query(self):
        self.clock_queries+=1;next_tick=self.clock_queries//8
        if self.timer_interrupts:self.pending_ticks+=next_tick-self.ticks
        self.ticks=next_tick
        self.cpu.mem_write(0x46C,struct.pack('<I',self.ticks))
    def memory_read(self,cpu,access,address,size,value,data):
        if self.clock=='queries' and address==0x46C:self.clock_query()
    def port_in(self,cpu,port,size,data):
        if port==0x61:return self.port61
        if port==0x201:return 0xF0
        if port in (0x3DA,0x3BA):return 0
        if port==0x60:return self.active_key[0] if self.active_key else 0
        raise RuntimeError(f'Unmapped port input {port:x}')
    def port_out(self,cpu,port,size,value,data):
        if port==0x61:self.port61=value&255
        self.port_events.append([port,size,value,self.ticks])
    def interrupt(self,cpu,number,data):
        ax=self.reg('AX');ah=ax>>8;al=ax&255;self.services[(number,ah)]+=1
        if number==0x10:
            if ah==0:self.mode=al;self.cpu.mem_write(0xB8000,bytes(0x8000))
            elif ah==0x0B:
                if self.reg('BX')>>8==0:self.background=self.reg('BX')&255
                else:self.palette=self.reg('BX')&255
            elif ah==0x0F:self.reg('AX',(40<<8)|self.mode);self.reg('BX',self.reg('BX')&255)
            elif ah==0x12:pass # CGA profile: EGA query leaves BH=FF.
            else:raise RuntimeError(f'Unmapped BIOS video service {ax:04x}')
        elif number==0x16:
            if ah==1:
                self.zero(not self.keys)
                if self.keys:self.reg('AX',self.keys[0])
            elif ah==0:
                if not self.keys:raise RuntimeError('Original requested a blocking key')
                self.reg('AX',self.keys.pop(0))
            else:raise RuntimeError(f'Unmapped keyboard service {ah:x}')
        elif number==0x1A:
            if ah!=0:raise RuntimeError(f'Unmapped clock service {ah:x}')
            if self.clock=='queries':self.clock_query()
            self.reg('CX',self.ticks>>16);self.reg('DX',self.ticks&65535);self.reg('AX',ax&0xFF00)
        elif number==0x21:
            if ah==0x3D:
                pointer=self.ptr();name=bytearray()
                while self.cpu.mem_read(pointer,1)[0]:name.extend(self.cpu.mem_read(pointer,1));pointer+=1
                path=ROOT/'game'/name.decode().lower()
                if path.exists() and path.name not in self.missing_assets:
                    handle=self.next_handle;self.next_handle+=1;self.files[handle]=[path.read_bytes(),0];self.reg('AX',handle);self.carry(False)
                else:self.reg('AX',2);self.carry(True)
            elif ah==0x3F:
                body,pos=self.files[self.reg('BX')];out=body[pos:pos+self.reg('CX')]
                self.cpu.mem_write(self.ptr(),out);self.files[self.reg('BX')][1]+=len(out);self.reg('AX',len(out));self.carry(False)
            elif ah==0x3E:self.files.pop(self.reg('BX'));self.carry(False)
            elif ah==0x35:self.reg('BX',self.read16(al*4));self.reg('ES',self.read16(al*4+2))
            elif ah==0x25:self.write16(al*4,self.reg('DX'));self.write16(al*4+2,self.reg('DS'))
            elif ah==0x19:self.reg('AX',ax&0xFF00|2)
            elif ah==0x47:self.cpu.mem_write(self.ptr(off='SI'),b'\0');self.carry(False)
            elif ah in (0x1A,0x3B):self.carry(False)
            elif ah==9:
                message=bytearray();pointer=self.ptr()
                for i in range(65536):
                    ch=self.cpu.mem_read(pointer+i,1)[0]
                    if ch==0x24:break
                    message.append(ch)
                self.messages.append(message.decode('latin1'))
            elif ah==0x4C:self.exited=True;self.cpu.emu_stop()
            else:raise RuntimeError(f'Unmapped DOS service {ax:04x}')
        else:raise RuntimeError(f'Unmapped INT {number:x},AX={ax:04x}')

    def run(self,instructions=2000000):
        target=self.instructions+instructions
        while self.instructions<target:
            self.resume_far_return=False
            self.cpu.emu_start((self.reg('CS')<<4)+self.reg('IP'),0,count=target-self.instructions)
            if not self.resume_far_return:break


def main():
    parser=argparse.ArgumentParser();parser.add_argument('--instructions',type=int,default=2000000);parser.add_argument('--clock',default='instructions');parser.add_argument('--stop-at',type=lambda x:int(x,16));args=parser.parse_args()
    game=ReferenceGame(args.clock,args.stop_at);game.run(args.instructions)
    target=ROOT/'.analysis/reference';target.mkdir(exist_ok=True)
    (target/'video.bin').write_bytes(game.cpu.mem_read(0xB8000,0x8000))
    (target/'memory.bin').write_bytes(game.cpu.mem_read(0,0x100000))
    (target/'trace.json').write_text(json.dumps({'registers':{n:game.reg(n) for n in NAMES},'instructions':game.instructions,'ticks':game.ticks,
          'mode':game.mode,'palette':game.palette,'background':game.background,'visited':game.visited,
          'services':{f'{i:02x}/{a:02x}':v for (i,a),v in game.services.items()},'exited':game.exited},indent=2)+'\n')
    print('Reference',game.instructions,'instructions,mode',game.mode,'ticks',game.ticks,'uniqueinstructions',len(game.visited),'PC',hex(game.reg('CS')),hex(game.reg('IP')))


if __name__=='__main__':main()
