#!/usr/bin/env python3
"""Compare compiled TypeScript with original instructions, registers and ordered effects."""
from collections import Counter
import hashlib
import itertools
import json
from pathlib import Path
import subprocess
import struct

from inspect_originals import inspect
from semantic_probes import Machine, BASE, bcd_bytes

ROOT = Path(__file__).resolve().parents[1]
REGS = ['AX', 'BX', 'CX', 'DX', 'SI', 'DI', 'BP', 'CS', 'DS', 'ES', 'SS']
CASES = ROOT / '.analysis/typescript-cases.ndjson'
REPORT = ROOT / 'docs/verification/oracle-typescript.json'
COUNTS = Counter()
SCOPES = {}


def scalar(offset, value, width=1):
    return [offset, (struct.pack('<H', value & 65535) if width == 2 else bytes([value & 255])).hex()]


def generate():
    stream = CASES.open('w')
    previous = None
    machine = None

    def case(offset, name, data=(), registers=None, mask=0x8D5, scope='original body; normal module DS', boundary=None):
        nonlocal previous, machine
        reset = previous != offset
        if reset:
            machine = Machine(); previous = offset
        m = machine
        m.reset(**(registers or {})); m.stubs = {}; m.stop_at = None
        m.stop_after = 0; m.memory_read = None; m.interrupt = None
        for address, encoded in data:
            m.data(address, bytes.fromhex(encoded))
        initial = {reg: m.reg(reg) for reg in REGS}
        initial['EFLAGS'] = m.reg('EFLAGS')
        dependencies = []

        def flush(uc):
            dependencies.append(['rectangle', list(uc.bytes(0x855D, 4))])
            uc.reg('AX', 0x1234); uc.reg('BX', 0xBCDE); uc.reg('CX', 0xBEEF)
            if offset == 0x2767:
                uc.reg('BX', initial['BX'] & 0xFF00 | 0xFF)
            uc.reg('SI', 0x9876); uc.reg('EFLAGS', 0x8D7); uc.near_return()

        def lives(uc):
            dependencies.append(['lives', uc.u8(0x7599)]); uc.near_return()

        def callback(uc):
            dependencies.append(['callback', uc.reg('CX') & 255])
            uc.reg('AX', 0xBEEF); uc.reg('BX', 0xAA55); uc.reg('CX', 0xBE66)
            uc.reg('EFLAGS', 0xA83); uc.near_return()

        def key(uc):
            dependencies.append(['key']); uc.reg('AX', 0xF123); uc.reg('EFLAGS', 0x243); uc.near_return()

        m.stubs = {0x7AE0: flush, 0x09EB: lives, 0x8000: callback, 0x8EB6: key}
        if boundary:
            m.stop_at = BASE + boundary
        port_value = 0xA6
        m.port_in = lambda port, size: port_value if (port, size) == (0x61, 1) else (_ for _ in ()).throw(AssertionError(port))
        m.run(offset)
        expected = {'registers': {reg: m.reg(reg) for reg in REGS}, 'flags': m.reg('EFLAGS') & mask,
                    # Unicorn's write hook can expose a wider intermediate;
                    # only the stated operand width is committed to memory.
                    'writes': [(a, width, value & ((1 << (width * 8)) - 1)) for a, width, value in m.writes],
                    'events': m.events, 'dependencies': dependencies}
        stream.write(json.dumps({'routine': name, 'offset': offset, 'reset': reset, 'registers': initial,
                                 'data': data, 'flagsMask': mask, 'portValue': port_value, 'expected': expected}) + '\n')
        COUNTS[name] += 1
        SCOPES[name] = scope

    for state in range(65536):
        case(0x901A, 'stepPollingRandom', [scalar(0x88CD, state, 2)])
    for state, bound in itertools.product(range(256), [1, 2, 3, 7, 15, 16, 31, 127, 128, 129, 254, 255]):
        case(0x0061, 'sampleBoundedRandom', [scalar(0x7542, state), scalar(0x7543, bound)])
    for offset, name in [(0x0086, 'readActiveControls'), (0x2704, 'readFireHistory')]:
        for raw, a, b in itertools.product(range(32), [0, 1, 90, 255], [0, 1, 165, 255]):
            case(offset, name, [scalar(0x759E, 0), scalar(0x854A, raw), scalar(0x756F, a), scalar(0x7570, b)])
    for mask in range(256):
        case(0x4172, 'classifyDirectionConflict', registers={'AX': 0xA500 | mask}, mask=0x8C5)
    for offset, name in [(0x07AA, 'countActiveNonplayerEntities'), (0x4C54, 'findFreeEntitySlot')]:
        for occupancy, player in itertools.product(range(32), range(5)):
            # Nonzero active roles detect retained AL on allocation failure.
            roles = bytes(7 + i if occupancy & (1 << i) else 255 for i in range(5))
            case(offset, name, [[0x75B2, roles.hex()], scalar(0x7577, player)], mask=0x8C5)
    for counter, occupancy, player in itertools.product([0, 1, 2, 16, 255], range(32), range(5)):
        roles = bytes(0 if occupancy & (1 << i) else 255 for i in range(5))
        case(0x12CD, 'advanceEntityTimeouts', [scalar(0x1301, counter), [0x75B2, roles.hex()],
             [0x783B, '000102feff'], [0x780E, '0000000000'], scalar(0x7577, player)])
    pairs = [(0x75A0,0x75A1),(0x762B,0x762C),(0x7598,0x75A9),(0x7589,0x75A4),(0x7620,0x7621),
             (0x1028,0x75A2),(0x1029,0x75A3),(0x7599,0x75A5),(0x7556,0x75A6),(0x7557,0x75A7),(0x7558,0x75A8)]
    for mode, lives, player in itertools.product([0,1,2],[0,1,5],[1,2]):
        data = [scalar(a, i + 32) for i,(a,b) in enumerate(pairs)] + [scalar(b, i + 64) for i,(a,b) in enumerate(pairs)]
        data += [scalar(0x759D,mode),scalar(0x75A5,lives),scalar(0x759C,player),scalar(0x762E,7),scalar(0x75AA,11),
                 [0x7860,bytes(range(20)).hex()],[0x7874,bytes(range(40,60)).hex()]]
        case(0x0818,'switchPlayerState',data)
    for cursor in [0,39,255,256,999,0xFFFF]:
        case(0x252B,'biasTileCursor',[scalar(0x7548,cursor,2)])
    for cell in range(1000):
        case(0x24DE,'flushTileRectangle',[scalar(0x7540,cell,2)],registers={'CX':0xABCD},scope='entire40x25 grid; rectangle callback controlled and clobbering registers/flags')
    for offset, name, base, pointer in [(0x24C3,'writePrimaryTile',0xD400,0x7548),(0x2492,'writeOverlayTile',0xE800,0x7544)]:
        for cell, old, new in itertools.product([0,39,40,499,999],[0,13],[0,1,13,255]):
            case(offset,name,[scalar(pointer,base+cell,2),scalar(base+cell,old)],registers={'AX':0xA500|new},scope='actual cell/rectangle bodies; flush callback controlled and clobbering')
    for score, addition, lives in itertools.product([0,9,99,999,49999,50000,59999,99999,100000,109999,999999],[0,1,10,99,100,999,9999],[0,1,4,5]):
        amount=bcd_bytes(addition)
        case(0x272F,'addPackedBcdScore',[[0x7556,bcd_bytes(score).hex()],scalar(0x7599,lives),scalar(0x7631,0xAA)],
             registers={'AX':0xA500|amount[0],'BX':amount[1]},scope='validBCD additions, bonus ranges and wrap; lives callback controlled')
    for score in [0,1,9,10,99,100,101,999,12345,50000,100000,999999]:
        case(0x2767,'drawBcdScore',[[0x7556,bcd_bytes(score).hex()],scalar(0x7548,0x29,2),[0xD429,'ffffffffffff']],
             registers={'BX':0x35,'CX':0x67},scope='formatter and real tile bodies; flush preserves BH=0 and clobbers other registers/flags')
    for length, high in itertools.product([0,1,8,12],[0,1]):
        count=(high<<8)|length; data=bytes((i*17+3)&255 for i in range(count))
        case(0x9032,'buildResourceFilename',[[0x6000,data.hex()]],registers={'AX':0xA500|length,'BX':0,'CX':(high<<8)|0x60})
    for mode in range(256):
        case(0x9226,'selectSpanDrawer',[scalar(0x8570,mode)],registers={'SS':0x4000})
    for offset,name in [(0x8E9C,'programSpeakerDivisor'),(0x8EAF,'silenceSpeaker')]:
        for divisor in [0,1,256,1193,0x1234,0x8000,65535]:
            case(offset,name,registers={'AX':divisor},mask=0x8C5,scope='controlled port61; exact ordered PIT/gate writes')
    for start,slot in itertools.product([0,1,254,255],[0,4]):
        data=[scalar(0x7573,0x6000,2),scalar(0x7576,slot),scalar(0x6000+start,0),scalar(0x6000+((start+1)&255),0x80)]
        case(0x4C6D,'readScriptCallback',data,registers={'CX':start},scope='callback8000 controlled; cursor wrap and partial-register restoration')
        case(0x4C87,'invokeScriptCallback',[scalar(0x4C9B,0x8000,2),scalar(0x7576,slot)],registers={'CX':start},scope='callback8000 controlled; liveflags and partial-register restoration')
    for start,param,slot in itertools.product([0,1,255],[0,1,128,255],[0,4]):
        case(0x47E3,'initializeScriptLoopCounter',[scalar(0x7573,0x6000,2),scalar(0x6000+start,param),scalar(0x7773+slot,0x40)],
             registers={'BX':slot,'CX':start},mask=0x8C5)
    for offset,name in [(0x253D,'readCachedKey'),(0x2544,'refreshCachedKey')]:
        case(offset,name,scope='BIOS poll controlled at8EB6; original thunks included')
    for current,operand in itertools.product(range(16),range(256)):
        case(0x4EF7,'selectSoundSequence',[scalar(0x7631,current),scalar(0x7632,0x55),scalar(0x7573,0x6000,2),scalar(0x6000,operand),scalar(0x7576,2)],
             registers={'BX':2},boundary=0x44C7,scope='all16 current selectors x256 operands; stopped at next44C7 dispatch')
    for frame,param in itertools.product(range(0x61),range(256)):
        case(0x44C7,'interpretEntityActions',[scalar(0x7573,0x6000,2),[0x6000,bytes([frame,param]).hex()],scalar(0x7764+2,frame^1),scalar(0x778C+2,0x55)],
             registers={'BX':2},mask=0x8C5,scope='all97 compact selectors x256 parameters; prefixed and selected-command paths below')
    # High-bit prefix followed by a compact record exercises its full arithmetic.
    for direction,prefix,param in itertools.product([0,255],range(256),[0,32,63,255]):
        case(0x44C7,'interpretEntityActions',[scalar(0x7573,0x6000,2),[0x6000,bytes([0x88,prefix,param]).hex()],scalar(0x7616+2,direction),scalar(0x7764+2,0)],
             registers={'BX':2},mask=0x8C5,scope='compact records, full high-bit motion prefix; selected commands66/6D/74/78 then a terminating frame record')
    for opcode,param,state,direction in itertools.product([0x66,0x6D,0x74,0x78],[0,1,31,32,127,128,255],[0,1,64,255],[0,255]):
        data=[scalar(0x7573,0x6000,2),[0x6000,bytes([opcode,param,8,0]).hex()],scalar(0x75FD+2,state),scalar(0x7611+2,state),
              scalar(0x7616+2,direction),scalar(0x778C+2,0x55),scalar(0x761B+2,0xAA),scalar(0x77B4+2,0),scalar(0x77B9+2,0),scalar(0x7764+2,0)]
        case(0x44C7,'interpretEntityActions',data,registers={'BX':2},mask=0x8C5,scope='compact records, full high-bit motion prefix; selected commands66/6D/74/78 then a terminating frame record')
    case(0x201E,'clearViewportRightColumn',mask=0x8D5)
    stream.close()


def main():
    source_snapshot={str(p.relative_to(ROOT)):hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted((ROOT/'.analysis/abi-reference/src').rglob('*.ts'))}
    inspect(); REPORT.write_text('{"status":"in_progress"}\n')
    generate()
    print(f'Generated {sum(COUNTS.values()):,} original-instruction cases',flush=True)
    subprocess.run(['node',str(ROOT/'tests/compare-original.mjs'),str(CASES)],cwd=ROOT,check=True)
    sources={str(p.relative_to(ROOT)):hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted((ROOT/'.analysis/abi-reference/src').rglob('*.ts'))}
    assert source_snapshot==sources,'Source changed during comparison; rerun'
    report={'role':'verification-only instruction oracle','status':'passed','executable_sha256':hashlib.sha256((ROOT/'game/badstr.exe').read_bytes()).hexdigest(),
            'total_cases':sum(COUNTS.values()),'routines':{name:{'cases':count,'scope':SCOPES[name]} for name,count in sorted(COUNTS.items())},
            'source_sha256':sources,'compared':'all general/segment registers excluding stack/IP; defined flag mask; ordered non-stack memory writes, port writes and dependency events',
            'limits':'Controlled per-routine dependencies. Native continuations retain the real stack; this isolated corpus excludes stack/IP from assertions. Whole-scene comparisons are separate. Device timing and browser output need independent validation.'}
    effects_path=ROOT/'docs/verification/oracle-native-effects.json'
    effects=json.loads(effects_path.read_text()) if effects_path.exists() else {}
    if effects.get('status')=='passed' and effects.get('source_sha256')==sources:
        report['isolated_routines']=report['routines'].copy()
        names={v['original']:v['name'] for v in json.loads((ROOT/'.analysis/abi-reference/native-routines.json').read_text())}
        for fid,count in effects['functions'].items():
            name=names[fid];previous=report['routines'].get(name,{'cases':0,'scope':''})
            report['routines'][name]={'cases':previous['cases']+count,'scope':'Every recovered instruction effect with four controlled register/flag sets. Mock INT boundaries; faulting operands excluded. '+previous['scope'],'isolated_cases':previous['cases'],'native_effect_cases':count}
        report['total_cases']+=effects['cases']
    REPORT.write_text(json.dumps(report,indent=2)+'\n');inspect()
    CASES.unlink()  # Reproducible transient fixtures; keep only the compact result.
    print(f'Passed {len(COUNTS)} TypeScript contracts in {sum(COUNTS.values()):,} cases',flush=True)


if __name__=='__main__':main()
