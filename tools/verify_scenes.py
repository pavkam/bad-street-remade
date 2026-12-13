#!/usr/bin/env python3
"""Compare unchanged original code with native TypeScript at whole-scene boundaries.

Stage/lifecycle seeds are identical controlled input to both programs. The browser
contains no seeds/cheats. Queries advance a deterministic testing clock; realtime
CGA and speaker observations are separate. Unicorn RETF workaround is documented
in reference_game.py and does not replace game behavior.
"""
import hashlib,json,subprocess
from pathlib import Path
from reference_game import ReferenceGame,NAMES,BASE
ROOT=Path(__file__).resolve().parents[1]
TARGET=ROOT/'.analysis/scenes-verification'

def state(g,frame):
 raw=bytes(g.cpu.mem_read(0,0x100000))
 return {'frame':frame,'sha256':hashlib.sha256(raw).hexdigest(),'registers':{n:g.reg(n) for n in NAMES},'ticks':g.ticks,'queries':g.clock_queries,
         'stage':g.cpu.mem_read(BASE+0x7589,1)[0],'players':g.cpu.mem_read(BASE+0x759d,1)[0],'player':g.cpu.mem_read(BASE+0x759c,1)[0],
         'lives':g.cpu.mem_read(BASE+0x7599,1)[0], 'video':{'mode':g.mode,'palette':g.palette,'background':g.background},'messages':g.messages[:]}

def main():
 source_snapshot={str(p.relative_to(ROOT)):hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted((ROOT/'.analysis/abi-reference/src').rglob('*.ts'))}
 TARGET.mkdir(exist_ok=True);scenarios=[]
 for stage in range(1,11):
  scenario={'name':f'stage{stage}','seed':[[0x7589,stage-1],[0x1029,0x30+stage-1]],'inputs':{'5':[[0x4d,0]],'25':[[0x1c,13]],'40':[[0x9c,0],[0xcd,0]]},'frames':60}
  scenarios.append(scenario)
 scenarios.extend([
  {'name':'two-player-death','seed':[[0x759d,2]],'inputs':{},'frames':220,'mutations':{'5':[['player-health',0]],'120':[['player-health',0]]}},
  {'name':'last-life-death','seed':[],'inputs':{},'frames':220,'mutations':{'5':[[0x7599,1],['player-health',0]]}},
  {'name':'high-score-name','seed':[],'inputs':{},'frames':150,'mutations':{'5':[[0x7599,1],[0x7556,0x99],[0x7557,0x99],[0x7558,0x99],['player-health',0]]},'name_keys':[[0x1e,65],[0x30,66],[0x2e,67],[0x0e,8],[0x20,68],[0x1c,13]]},
  {'name':'keyboard-exit','seed':[],'inputs':{'1':[[0x1d,0],[0x2d,0x18],[0xad,0],[0x9d,0]]},'frames':20,'exit':True},
  {'name':'stage-transition','seed':[],'inputs':{},'frames':80,'mutations':{'5':[[0x7598,0]]}},
 ])
 manifest=[]
 for s in scenarios:
  g=ReferenceGame('queries',0x0e84);g.timer_interrupts=True;g.run(5000000)
  for off,value in s['seed']:g.cpu.mem_write(BASE+off,bytes([value]))
  g.keys=[0x0534];g.stop_at=0x0658;g.run(5000000);frames=[state(g,0)]
  name_key=0
  for frame in range(1,s['frames']):
   if g.reg('IP')==0x265a and not g.hardware_keys and not g.keys and name_key<len(s.get('name_keys',[])):
    scan,ascii=s['name_keys'][name_key];name_key+=1;s['inputs'][str(frame)]=[[scan,ascii],[scan|0x80,0]]
   for scan,ascii in s['inputs'].get(str(frame),[]):g.hardware_keys.append((scan,ascii))
   for off,value in s.get('mutations',{}).get(str(frame),[]):
    if off=='player-health':off=0x75fd+g.cpu.mem_read(BASE+0x7577,1)[0]
    g.cpu.mem_write(BASE+off,bytes([value]))
   g.stop_at=None;g.run(1);g.stop_at={0x0658,0x0dcf}|({0x265a} if 'name_keys' in s else set())|({0x8f2f} if s.get('exit') else set());g.run(10000000)
   if g.reg('CS')!=0x1000 or g.reg('IP') not in (0x0658,0x265a):
    frames.append(state(g,frame));s['ended_early']=True;break
   frames.append(state(g,frame))
  if 'name_keys' in s:
   assert name_key==6,'Name-entry path was not exercised'
   name=list(g.cpu.mem_read(BASE+0x232b,3));assert name==[18,19,21],name
   s['entered_name']='ABD'
  if s.get('exit'):
   assert g.reg('IP')==0x8f2f,'Exit boundary not reached'
   g.stop_at=None;g.run(500000);assert g.exited and g.mode==2
  row={**s,'scenes':frames,'events':g.port_events,'visited':g.visited}
  manifest.append(row);print(s['name'],len(frames),'scenes',frames[-1]['players'],frames[-1]['player'],frames[-1]['lives'],flush=True)
  (TARGET/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n')
 subprocess.run(['node','tests/compare-scenes.mjs',str(TARGET/'manifest.json')],cwd=ROOT,check=True)
 sources={str(p.relative_to(ROOT)):hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted((ROOT/'.analysis/abi-reference/src').rglob('*.ts'))}
 assert source_snapshot==sources,'Source changed during comparison; rerun'
 report={'role':'verification-only instruction oracle','status':'passed','executable_sha256':hashlib.sha256((ROOT/'game/badstr.exe').read_bytes()).hexdigest(),'source_sha256':sources,
         'scenarios':[{k:v for k,v in s.items() if k not in ('scenes','events','visited')}|{'checkpoints':len(s['scenes']),'port_events':len(s['events']),'original_instructions':len(s['visited'])} for s in manifest],
         'compared':'Full1MiB RAM SHA256 at each checkpoint, every general/segment register includingIP/SP, defined condition flags, video mode/palette/background, DOS messages and ordered port events with deterministic tick stamps.',
         'limits':'Controlled DOS/BIOS/CGA profile and identical seeded lifecycle/stage state. External services/timing have scoped adapters. Unicorn RETF restart workaround. Independent DOSBox-X used for visual observation; no exhaustive paths or electrical speaker/prefetch model claimed.'}
 (ROOT/'docs/verification/oracle-scenes.json').write_text(json.dumps(report,indent=2)+'\n')
if __name__=='__main__':main()
