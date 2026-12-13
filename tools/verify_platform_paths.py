#!/usr/bin/env python3
"""Check original DOS error paths against native TypeScript without editing assets."""
import hashlib,json,subprocess
from pathlib import Path
from reference_game import ReferenceGame,BASE,NAMES
ROOT=Path(__file__).resolve().parents[1]
def hashes():return {str(p.relative_to(ROOT)):hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted((ROOT/'.analysis/abi-reference/src').rglob('*.ts'))}
def main():
 sources=hashes();rows=[]
 for name in ['brchr.bin','brnib.dat','mindscap.pic','newmat.dat','title.pic',None]:
  g=ReferenceGame('queries',0x9091 if name else 0x8364)
  if name:g.missing_assets.add(name)
  else:g.write16(0xff02,0x1000)
  g.run(5000000);assert g.reg('IP')==g.stop_at and g.messages
  row={'name':name or 'insufficient-memory','missing':name,'point':g.stop_at,'sha256':hashlib.sha256(g.cpu.mem_read(0,0x100000)).hexdigest(),'registers':{n:g.reg(n) for n in NAMES},'messages':g.messages,'events':g.port_events,'video':{'mode':g.mode,'palette':g.palette,'background':g.background}}
  if not name:g.stop_at=None;g.run(1);assert g.exited
  rows.append(row)
 target=ROOT/'.analysis/platform-paths.json';target.write_text(json.dumps(rows))
 subprocess.run(['node','tests/compare-platform-paths.mjs',str(target)],cwd=ROOT,check=True)
 assert hashes()==sources
 report={'role':'verification-only instruction oracle','status':'passed','executable_sha256':hashlib.sha256((ROOT/'game/badstr.exe').read_bytes()).hexdigest(),'source_sha256':sources,'scenarios':[r['name'] for r in rows],'compared':'Full1MiB memory, registers, defined flags, video state, DOS message bytes, and ports at original missing-resource wait and insufficient-memory exit boundaries. No original assets are modified.'}
 (ROOT/'docs/verification/oracle-platform-paths.json').write_text(json.dumps(report,indent=2)+'\n')
if __name__=='__main__':main()
