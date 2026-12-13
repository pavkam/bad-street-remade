#!/usr/bin/env python3
"""Infer live inputs/results across named recovered calls, including shared entries.

This is analysis of the old ABI, not a runtime ABI or a hidden machine frame.
The export guides domain signatures; hand-written contracts remain authoritative.
"""
import json,collections
from pathlib import Path
import capstone
import capstone.x86_const as xc
ROOT=Path(__file__).resolve().parents[1]
program=json.loads((ROOT/'decompiled/program.json').read_text());ports=json.loads((ROOT/'analysis/ports.json').read_text())['functions']
raw=(ROOT/'game/badstr.exe').read_bytes()[512:];dec=capstone.Cs(capstone.CS_ARCH_X86,capstone.CS_MODE_16);dec.detail=True
rows={i['address']['module_offset']:i for i in program['instructions']};owners={n:i['function'] for n,i in rows.items()}
primary={f['id']:f['entry']['module_offset'] for f in program['functions']}
entries=set(primary.values())
for i in rows.values():
 for flow in i['flows']:
  target=flow.get('module_offset')
  if target in rows and (i['call'] or owners[target]!=i['function']):entries.add(target)
parts={'ax':{'al','ah'},'bx':{'bl','bh'},'cx':{'cl','ch'},'dx':{'dl','dh'}}
tracked=set().union(*parts.values())|{'si','di','bp'}
conditionNames=['CF','PF','AF','ZF','SF','OF','DF']
flagBits={f:sum(getattr(xc,'X86_EFLAGS_'+kind+'_'+f,0) for kind in ['TEST','PRIOR']) for f in conditionNames}
flagWrites={f:sum(getattr(xc,'X86_EFLAGS_'+kind+'_'+f,0) for kind in ['MODIFY','RESET','SET','UNDEFINED']) for f in conditionNames}

def atoms(ids):
 result=set()
 for r in ids:
  n=dec.reg_name(r);result.update(parts.get(n,{n})&tracked)
 return result
nodes={}
for off,i in rows.items():
 a=i['address'];d=next(dec.disasm(raw[off:off+i['length']],a['offset']));rr,ww=d.regs_access()
 use=atoms(rr)|{f for f,b in flagBits.items() if d.eflags&b};defs=atoms(ww)|{f for f,b in flagWrites.items() if d.eflags&b}
 targets=[x['module_offset'] for x in i['flows'] if x.get('module_offset') in rows]
 following=i.get('fallthrough',{}).get('module_offset')
 if d.mnemonic in ('ret','retf','iret'):kind='return';targets=[]
 elif i['call']:kind='call'
 elif i['jump']:kind='branch' if 'CONDITIONAL' in i['flow_type'] else 'jump'
 else:kind='ordinary'
 # Routine return words, saved values and interrupt frames are not domain inputs.
 if d.mnemonic in ('ret','retf','iret','push','pop','pushf','popf'):use.discard('si') if d.mnemonic=='ret' else None
 nodes[off]={'use':use,'defs':defs,'kind':kind,'targets':targets,'next':following,'owner':i['function']}

# Traverse each callable entry through its owner's control flow. Calls are edges
# in the relationship graph but resume at their actual recovered continuation.
regions={};calls={};tails={}
for entry in entries:
 seen=set();todo=[entry];c=[];t=[];owner=owners[entry]
 while todo:
  n=todo.pop()
  if n in seen:continue
  if owners.get(n)!=owner:t.append(n);continue
  seen.add(n);v=nodes[n]
  if v['kind']=='call':c.extend(v['targets']);successors=[v['next']]
  elif v['kind']=='return':successors=[]
  else:successors=v['targets']+([v['next']] if v['next'] is not None else [])
  for target in successors:
   if target in nodes:
    if owners[target]!=owner:t.append(target)
    else:todo.append(target)
 regions[entry]=seen;calls[entry]=set(c);tails[entry]=set(t)
 # A CALL followed by a shared continuation is still an ordinary named call.
 for target in c+t:
  assert target in entries,(entry,target)
modified={e:set().union(*(nodes[n]['defs'] for n in reg)) for e,reg in regions.items()}
changed=True
while changed:
 changed=False
 for e in entries:
  combined=modified[e]|set().union(*(modified[t] for t in calls[e]|tails[e]))
  if combined!=modified[e]:modified[e]=combined;changed=True
inputs={e:set() for e in entries};outputs={e:set() for e in entries};liveMaps={}
for iteration in range(200):
 changed=False
 for e in sorted(entries):
  reg=regions[e];live={n:set() for n in reg}
  for _ in range(200):
   local=False
   for n in sorted(reg,reverse=True):
    v=nodes[n];targets=v['targets'];following=v['next'];after=set()
    def successor(t):
     if t in reg:return live[t]
     if t in entries:
      nonlocal_out=outputs[e]&modified[t]
      if not nonlocal_out<=outputs[t]:outputs[t].update(nonlocal_out)
      return (outputs[e]-modified[t])|inputs[t]
     return set()
    if v['kind']=='return':after|=outputs[e]
    elif v['kind']=='call':
     if following in nodes:after|=successor(following)
     available=targets
     for t in available:
      requested=after&modified[t]
      if not requested<=outputs[t]:outputs[t].update(requested);changed=True
     kill=set.intersection(*(modified[t] for t in available)) if available else set()
     before=(after-kill)|set().union(*(inputs[t] for t in available))|v['use']
     if before!=live[n]:live[n]=before;local=True
     continue
    else:
     for t in targets+([following] if following is not None else []):after|=successor(t)
    before=(after-v['defs'])|v['use']
    if before!=live[n]:live[n]=before;local=True
   if not local:break
  else:raise RuntimeError('local liveness failed to converge')
  discovered=live[e]
  if not discovered<=inputs[e]:inputs[e].update(discovered);changed=True
  liveMaps[e]=live
 if not changed:break
else:raise RuntimeError('interprocedural liveness failed to converge')
result=[]
for e in sorted(entries):
 owner=owners[e];name=ports[owner]['name'];result.append({'entry':e,'name':name,'interior':primary[owner]!=e,'input_candidates':sorted(inputs[e]),'result_candidates':sorted(outputs[e]),'direct_methods':sorted({ports[owners[t]]['name'] for t in calls[e]}),'tail_methods':sorted({ports[owners[t]]['name'] for t in tails[e]}),'instruction_count':len(regions[e])})
(ROOT/'analysis/semantic-liveness.json').write_text(json.dumps({'stage':'analysis candidates; saved locals and domain outcomes still require interpretation','iterations':iteration+1,'entries':result},indent=2)+'\n')
print('Live parameter/result candidates for',len(result),'named/shared entries;',iteration+1,'iterations')
