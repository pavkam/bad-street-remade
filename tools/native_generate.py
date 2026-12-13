#!/usr/bin/env python3
"""Generate an instruction-effect oracle for verification only.

Production game code is hand-recovered TypeScript with domain signatures. This
generator may write only to the ignored analysis directory, never to src/.
"""
from collections import defaultdict
import json
from pathlib import Path
import re
import capstone
import argparse
from capstone.x86 import X86_OP_REG,X86_OP_IMM,X86_OP_MEM,X86_REG_BP

ROOT=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--output-directory',type=Path,default=ROOT/'.analysis/abi-reference')
args=parser.parse_args()
OUTPUT=args.output_directory.resolve()
if not OUTPUT.is_relative_to(ROOT/'.analysis'):
    parser.error('Reference output must be inside .analysis; production generation is disabled')
program=json.loads((ROOT/'decompiled/program.json').read_text())
ports=json.loads((ROOT/'analysis/ports.json').read_text())
annotations=json.loads((ROOT/'analysis/annotations.json').read_text())
decoder=capstone.Cs(capstone.CS_ARCH_X86,capstone.CS_MODE_16);decoder.detail=True
image=(ROOT/'game/badstr.exe').read_bytes()[512:]
views={}
for match in re.finditer(r'this\.(\w+) = new (ByteCell|WordCell|ByteTable)\(this.memory, this.segment, (0x[0-9a-f]+)\)', (ROOT/'tools/verification/reference-template/game/state.ts').read_text()):
    name,kind,offset=match.groups()
    if name in ('tileIndex','sourceOrOverlay','tileCursor','cursorCopy'):name='scratch.'+name
    views.setdefault((int(offset,16),16 if kind=='WordCell' else 8),(name,kind))
    if kind=='WordCell':
        views.setdefault((int(offset,16),8),(name+'.low','ByteCell'))
        views.setdefault((int(offset,16)+1,8),(name+'.high','ByteCell'))

def state_view(op):
    if op.type!=X86_OP_MEM or segment(op)!='r.ds' or op.mem.index:return None
    role=views.get((op.mem.disp & 0xffff,op.size*8))
    if not role:return None
    name,kind=role
    if op.mem.base and kind!='ByteTable':return None
    index='r.'+decoder.reg_name(op.mem.base) if op.mem.base else '0'
    return (f'g.state.{name}',index if kind=='ByteTable' else None)
owners=defaultdict(list)
for ins in program['instructions']:owners[ins['function']].append(ins)


def name_for(f):
    fid=f['id'];known=ports['functions'].get(fid,{}).get('name') or annotations['functions'].get(fid,{}).get('proposed_name')
    if known:return re.sub(r'_([a-z0-9])',lambda m:m[1].upper(),known)
    return 'recovered'+fid[2:].replace('_','At')


def reg(op):return 'r.'+decoder.reg_name(op.reg)


def address(op):
    m=op.mem;parts=[]
    if m.base:parts.append('r.'+decoder.reg_name(m.base))
    if m.index:parts.append('r.'+decoder.reg_name(m.index)+(f'*{m.scale}' if m.scale!=1 else ''))
    if m.disp or not parts:parts.append(str(m.disp))
    return '+'.join(parts).replace('+-','-')


def segment(op):
    m=op.mem
    return 'r.'+(decoder.reg_name(m.segment) if m.segment else ('ss' if m.base==X86_REG_BP else 'ds'))


def read(op):
    if op.type==X86_OP_REG:return reg(op)
    # Capstone gives implicit rotate-by-one operands size=0. That is still
    # the value one; masking it with a zero-width mask would discard carry.
    if op.type==X86_OP_IMM:return str(op.imm & ((1<<(max(1,op.size)*8))-1))
    if op.type==X86_OP_MEM:
        view=state_view(op)
        if view:return view[0]+(f'.get({view[1]})' if view[1] else '.value')
        return f'm.read{op.size*8}({segment(op)}, {address(op)})'
    raise ValueError(op.type)


def write(op,value):
    if op.type==X86_OP_REG:return f'{reg(op)} = {value};'
    if op.type==X86_OP_MEM:
        view=state_view(op)
        if view:return view[0]+(f'.set({view[1]}, {value});' if view[1] else f'.value = {value};')
        return f'm.write{op.size*8}({segment(op)}, {address(op)}, {value});'
    raise ValueError(op.type)


def lower(ins,d):
    mn=d.mnemonic;op=d.operands;bits=op[0].size*8 if op else 0
    a=ins['address'];ip=a['offset'];nxt=(ip+ins['length'])&65535
    if mn=='mov':return [write(op[0],read(op[1]))]+(['g.interruptShadow = 1;'] if op[0].type==X86_OP_REG and decoder.reg_name(op[0].reg)=='ss' else [])
    if mn=='lea':return [write(op[0],f'word({address(op[1])})')]
    if mn in ('add','adc','sub','sbb'):return [write(op[0],f'f.{mn}{bits}({read(op[0])}, {read(op[1])})')]
    if mn=='cmp':return [f'f.compare{bits}({read(op[0])}, {read(op[1])});']
    if mn in ('and','or','xor','test'):
        operator={'and':'&','or':'|','xor':'^','test':'&'}[mn];value=f'f.logic{bits}({read(op[0])} {operator} {read(op[1])})'
        return [value+';' if mn=='test' else write(op[0],value)]
    if mn in ('inc','dec','neg'):return [write(op[0],f'f.{mn}{bits}({read(op[0])})')]
    if mn=='not':return [write(op[0],f'{"byte" if bits==8 else "word"}(~{read(op[0])})')]
    if mn in ('shr','shl','rol','ror','rcl','rcr'):return [write(op[0],f"f.shift({read(op[0])}, {read(op[1])}, {bits}, '{mn}')")]
    if mn=='xchg':return [f'const exchange = {read(op[0])};',write(op[0],read(op[1])),write(op[1],'exchange')]
    if mn=='push':return [f'g.push({read(op[0])});']
    if mn=='pop':return [write(op[0],'g.pop()')]+(['g.interruptShadow = 1;'] if op[0].type==X86_OP_REG and decoder.reg_name(op[0].reg)=='ss' else [])
    if mn=='pushf':return ['g.push(f.value);']
    if mn=='popf':return ['f.value = g.pop() | 2;']
    if mn=='lahf':return ['r.ah = (f.value & 0xd5) | 2;']
    if mn=='sahf':return ['f.value = (f.value & ~0xd5) | (r.ah & 0xd5) | 2;']
    if mn in ('cli','sti','clc','stc','cmc','std','cld'):
        return [dict(cli='f.interrupts = false;',sti='f.interrupts = true; g.interruptShadow = 1;',clc='f.carry = false;',stc='f.carry = true;',cmc='f.carry = !f.carry;',std='f.direction = true;',cld='f.direction = false;')[mn]]
    if mn=='daa':return ['r.al = f.decimalAdjust(r.al);']
    if mn=='mul':
        return ([f'const product = f.multiply(r.al, {read(op[0])}, 8);','r.ax = product;'] if bits==8 else
                [f'const product = f.multiply(r.ax, {read(op[0])}, 16);','r.ax = word(product);','r.dx = Math.floor(product / 65536);'])
    if mn=='div':
        numerator='r.ax' if bits==8 else 'r.dx * 65536 + r.ax'
        return [f'const divisor = {read(op[0])};',f'const numerator = {numerator};','const quotient = Math.floor(numerator / divisor);',
                f"if (!divisor || quotient > {255 if bits==8 else 65535}) throw new Error('Original divide error at {ip:04x}');",
                'r.al = quotient; r.ah = numerator % divisor;' if bits==8 else 'r.ax = quotient; r.dx = numerator % divisor;']
    if mn=='lds':return [f'const offset = {address(op[1])};',f'const pointerSegment = {segment(op[1])};',write(op[0],'m.read16(pointerSegment, offset)'), 'r.ds = m.read16(pointerSegment, offset + 2);']
    if mn=='call':return [f'g.push({nxt});',f'return {read(op[0]) if op[0].type!=X86_OP_IMM else d.operands[0].imm&65535};']
    if mn=='lcall':return ['g.push(r.cs);',f'g.push({nxt});',f'r.cs = g.loadSegment + {int.from_bytes(image[a["module_offset"]+3:a["module_offset"]+5],"little")};',f'return {op[1].imm&65535};']
    if mn=='jmp':return [f'return {read(op[0]) if op[0].type!=X86_OP_IMM else op[0].imm&65535};']
    if mn=='ljmp':
        if op[0].type==X86_OP_MEM:return [f'const pointer = {address(op[0])};',f'const pointerSegment = {segment(op[0])};','const destination = m.read16(pointerSegment, pointer);','r.cs = m.read16(pointerSegment, pointer + 2);','return destination;']
        return [f'r.cs = {op[0].imm};',f'return {op[1].imm&65535};']
    if mn in ('ret','retf','iret'):
        out=['const destination = g.pop();']
        if mn in ('retf','iret'):out.append('r.cs = g.pop();')
        if mn=='iret':out.append('f.value = g.pop() | 2;')
        if op:out.append(f'r.sp = word(r.sp + {op[0].imm});')
        return out+['return destination;']
    condition={'je':'f.zero','jne':'!f.zero','jb':'f.carry','jae':'!f.carry','ja':'!f.carry && !f.zero','jbe':'f.carry || f.zero',
               'js':'f.sign','jns':'!f.sign','jl':'f.sign !== f.overflow','jge':'f.sign === f.overflow',
               'jle':'f.zero || f.sign !== f.overflow','jg':'!f.zero && f.sign === f.overflow'}
    if mn in condition:return [f'if ({condition[mn]}) return {op[0].imm&65535};']
    if mn in ('loop','loopne','loope'):return ['r.cx = word(r.cx - 1);',f'if (r.cx !== 0{ " && !f.zero" if mn=="loopne" else " && f.zero" if mn=="loope" else ""}) return {op[0].imm&65535};']
    if mn=='int':return [f'g.platform.interrupt({op[0].imm}, g);']
    if mn=='in':return [write(op[0],f'g.platform.readPort({read(op[1])}, {op[0].size})')]
    if mn=='out':return [f'g.platform.writePort({read(op[0])}, {op[1].size}, {read(op[1])});']
    if mn=='xlatb':
        seg='cs' if 0x2e in d.prefix else 'ds'
        return [f'r.al = m.read8(r.{seg}, r.bx + r.al);']
    if mn in ('stosb','stosw','lodsb','lodsw','movsb','movsw','cmpsb','cmpsw') or mn.startswith('rep '):
        repeated=mn.startswith('rep ');kind=mn.split()[-1];width=2 if kind.endswith('w') else 1
        seg='cs' if 0x2e in d.prefix else 'ss' if 0x36 in d.prefix else 'ds'
        return [f"g.stringOperation('{kind[:-1]}', {width}, {'true' if repeated else 'false'}, r.{seg}, {ip});"]
    if mn=='nop':return []
    raise ValueError((a,mn,d.op_str))

def audio_cycles(ins,d,body):
    """Intel8086 zero-wait instruction timings for the software-noise path.

    CPU clock is a platform parameter. Bus contention/prefetch are not modeled;
    the recovered delay LOOPs and branch-dependent cycle counts are retained.
    Intel1979 Family User's Manual, instruction timing tables.
    """
    ip=ins['address']['module_offset'];mn=d.mnemonic
    if not (0x8d36<=ip<=0x8d67 or 0x901a<=ip<=0x902c):return '0'
    if mn=='loop':return '(r.cx !== 1 ? 17 : 5)'
    if mn.startswith('j') and mn!='jmp':
        condition=re.search(r'if \((.*)\) return', '\n'.join(body)).group(1)
        return f'({condition} ? 16 : 4)'
    if mn=='mov':
        memory=next((o for o in d.operands if o.type==X86_OP_MEM),None)
        if memory:return f'(10 + (({address(memory)}) & 1 ? 4 : 0))' if memory.size==2 else '10'
        return '4' if any(o.type==X86_OP_IMM for o in d.operands) else '2'
    # Intel's odd-address word-transfer adjustment also applies to this game's
    # deliberately oddSP. CMP memory/immediate is10+EA (direct EA=6).
    if mn in ('push','pop','call','ret'):
        base={'push':11,'pop':8,'call':19,'ret':16}[mn]
        return f'({base} + (r.sp & 1 ? 4 : 0))'
    return str({'cmp':16,'in':10,'out':10,'jmp':15,'or':4,'xor':4,'and':4,'shl':2,'not':2,'inc':2,'dec':2,'clc':2}[mn])


def main():
    root=OUTPUT/'src/game/recovered';root.mkdir(parents=True,exist_ok=True)
    registry=[];metadata=[]
    for index,f in enumerate(program['functions']):
        fid=f['id'];name=name_for(f);rows=sorted(owners[fid],key=lambda i:i['address']['module_offset']);ported=fid in ports['functions']
        # Native continuations preserve the actual custom stack for integration.
        # Drafts are compared before replacing an existing hand implementation.
        text=["// Generated from recovered original instructions by tools/native_generate.py.",
              "// These are explicit TypeScript effects/continuations; decoding is analysis-time only.",
              "import { byte, word } from '../arithmetic.js';", "import type { NativeRuntime } from '../native-runtime.js';",
              f"/** Original {f['entry']['relative_segment']:04x}:{f['entry']['offset']:04x}; retain exact flags, aliases and custom stack. */",
              f'export function {name}(g: NativeRuntime, entry: number): number {{',
              '  const r = g.registers, f = g.flags, m = g.memory;', '  switch (entry) {']
        emitted=[]
        for j,ins in enumerate(rows):
            a=ins['address'];off=a['module_offset'];d=next(decoder.disasm(image[off:off+15],a['offset'],count=1))
            assert d.size==ins['length'],(fid,off)
            body=lower(ins,d);ip=a['offset'];emitted.append(off)
            cycles=audio_cycles(ins,d,body)
            text.extend([f'    case {ip}: {{ // {a["relative_segment"]:04x}:{ip:04x} {d.mnemonic} {d.op_str}',f'      g.executionPoint({ip}{", "+cycles if cycles!="0" else ""});',*[f'      {line}' for line in body], '    }'])
            terminal=d.mnemonic in ('jmp','ljmp','ret','retf','iret','call','lcall')
            next_ip=(ip+ins['length'])&65535
            if not terminal and (j+1==len(rows) or rows[j+1]['address']['offset']!=next_ip):text.append(f'      return {next_ip};')
        text.extend(['  }',f"  throw new Error('Unmapped continuation in {name}: ' + entry.toString(16));",'}',''])
        # Remove unused local imports to keep strict builds meaningful.
        result='\n'.join(text)
        if not re.search(r'\bbyte\(',result):result=result.replace('byte, word','word')
        if not re.search(r'\bword\(',result):result=result.replace("import { word } from '../arithmetic.js';",'').replace('byte, word','byte')
        locals_=[f'{local} = {expr}' for local,expr in [('r','g.registers'),('f','g.flags'),('m','g.memory')] if re.search(r'\b'+local+r'\.',result)]
        result=result.replace('  const r = g.registers, f = g.flags, m = g.memory;', '  const '+', '.join(locals_)+';' if locals_ else '')
        source=f'src/game/recovered/{name}.ts';(OUTPUT/source).write_text(result)
        registry.append((f['entry']['module_offset'],name,source,False))
        metadata.append({'original':fid,'name':name,'source':source,'instruction_offsets':emitted,'stage':'verification-only reference; source path is relative to the isolated output directory'})
    lines=["import type { NativeRuntime, NativeRoutine } from './native-runtime.js';"]
    for i,(entry,name,source,hand) in enumerate(registry):
        path=Path(source).relative_to('src/game') if source.startswith('src/game') else Path('..')/Path(source).relative_to('src')
        lines.append(f"import {{ {name} as routine{i} }} from './{str(path).removesuffix('.ts')}.js';")
    lines.append('export function installNativeRoutines(g: NativeRuntime): void {')
    for i,(entry,name,source,hand) in enumerate(registry):
        if hand:lines.append(f'  g.registerHandRoutine({entry}, routine{i});')
        else:
            offsets=metadata[next(k for k,x in enumerate(metadata) if x['source']==source)]['instruction_offsets']
            lines.append(f'  g.registerNativeRoutine({json.dumps(offsets)}, routine{i} as NativeRoutine);')
    lines.extend(['}','']);(OUTPUT/'src/game/native-registry.ts').write_text('\n'.join(lines))
    (OUTPUT/'native-routines.json').write_text(json.dumps(metadata,indent=2)+'\n')
    expected={Path(x['source']).name for x in metadata}
    for stale in root.glob('*.ts'):
        if stale.name not in expected:stale.unlink()
    print('Generated',len(metadata),'verification-only reference routines')


if __name__=='__main__':main()
