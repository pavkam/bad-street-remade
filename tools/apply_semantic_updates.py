#!/usr/bin/env python3
"""Apply reviewed meaning/name changes to the canonical migration map and links."""
import json,re,os
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def main():
 updates=json.loads((ROOT/'analysis/semantic-updates.json').read_text());path=ROOT/'analysis/ports.json';ports=json.loads(path.read_text());moved={}
 for fid,u in updates.items():
  p=ports['functions'][fid];old=(ROOT/p['source']).resolve();new=ROOT/f'src/game/recovered/{u["name"]}.ts'
  if old!=new:moved[old.resolve()]=new
  p['name']=u['name'];p['source']=str(new.relative_to(ROOT));p['semantic_classified']=True
  p['contract']={'proposed_name':u['name'],'reviewed':True,'confidence':'evidence-backed effects; original source name unknown','summary':u['summary'],'category':u['category'],'evidence':u['evidence'],'inputs':'Original register/shared-byte interface retained in the typed source.','outputs':'Original registers, live flags, writes and continuations retained; see effect and scene reports.'}
 path.write_text(json.dumps(ports,indent=2)+'\n')
 for p in [ROOT/'README.md',*(ROOT/'docs').rglob('*.md')]:
  def link(m):
   label,target=m.groups()
   if '://' in target or target.startswith('#'):return m.group(0)
   old=(p.parent/target.split('#',1)[0]).resolve()
   return f'[{label}]({os.path.relpath(moved[old],p.parent)})' if old in moved else m.group(0)
  s=p.read_text();p.write_text(re.sub(r'\[([^\]]+)\]\(([^)]+)\)',link,s))
 print('Applied',len(updates),'evidence-backed semantic contracts')
if __name__=='__main__':main()
