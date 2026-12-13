#!/usr/bin/env python3
"""Resolve recovered control flow and data interfaces before removing the old ABI.

Registers and addresses occur only in this analysis export, never as an excuse
for introducing a hidden shared machine frame in the semantic TypeScript.
"""
import json,collections
from pathlib import Path
import capstone
from capstone.x86 import X86_OP_IMM
ROOT=Path(__file__).resolve().parents[1]
p=json.loads((ROOT/'decompiled/program.json').read_text());ports=json.loads((ROOT/'analysis/ports.json').read_text())['functions']
image=(ROOT/'game/badstr.exe').read_bytes()[512:];decoder=capstone.Cs(capstone.CS_ARCH_X86,capstone.CS_MODE_16);decoder.detail=True
owners={i['address']['module_offset']:i['function'] for i in p['instructions']};bodies=collections.defaultdict(list)
for i in p['instructions']:bodies[i['function']].append(i)
result={};external=[]
for f in p['functions']:
 fid=f['id'];reads=set();writes=set();calls=[];tails=[];stack=[];conditions=[]
 for i in bodies[fid]:
  a=i['address'];d=next(decoder.disasm(image[a['module_offset']:a['module_offset']+i['length']],a['offset']))
  rr,ww=d.regs_access();reads.update(d.reg_name(r) for r in rr if d.reg_name(r) not in ('sp','ip','flags'));writes.update(d.reg_name(r) for r in ww if d.reg_name(r) not in ('sp','ip','flags'))
  if d.mnemonic in ('push','pop','pushf','popf','retf','iret') or any(d.reg_name(o.reg) in ('sp','bp') for o in d.operands if o.type==1):stack.append({'site':a['module_offset'],'operation':d.mnemonic+' '+d.op_str})
  if d.mnemonic.startswith('j') and d.mnemonic not in ('jmp','ljmp'):conditions.append({'site':a['module_offset'],'test':d.mnemonic})
  if d.mnemonic in ('call','lcall','jmp','ljmp'):
   destinations=sorted(set(x['module_offset'] for x in i['flows'] if 'module_offset' in x))
   targets=[{'name':ports[owners[t]]['name'],'entry':t,'interior':next(x for x in p['functions'] if x['id']==owners[t])['entry']['module_offset']!=t} for t in destinations if t in owners]
   row={'site':a['module_offset'],'targets':targets,'computed':i['computed']}
   if 'call' in d.mnemonic:calls.append(row)
   elif any(owners.get(t)!=fid for t in destinations):tails.append(row)
   if i['computed'] and not targets:external.append({'caller':ports[fid]['name'],**row})
 result[fid]={'name':ports[fid]['name'],'entry':f['entry']['module_offset'],'observed_reads':sorted(reads),'observed_writes':sorted(writes),'calls':calls,'shared_tails':tails,'stack_operations':stack,'branch_tests':conditions,'stage':'interface recovery; semantic implementation must specify explicit domain parameters/results'}
# A reverse map distinguishes primary entries from shared/interior entries.
entries=collections.defaultdict(list)
for fid,r in result.items():
 for c in r['calls']+r['shared_tails']:
  for t in c['targets']:entries[t['entry']].append({'caller':r['name'],'site':c['site']})
out={'routines':result,'entry_callers':dict(sorted(entries.items())),'external_or_dynamic_continuations':external,'limits':'Instruction read/write sets are candidates, not final parameters: saved locals, aliases and overwritten temporaries must be eliminated; flags must become explicit meaningful result fields.'}
(ROOT/'analysis/typescript-interfaces.json').write_text(json.dumps(out,indent=2)+'\n')
print('Resolved',len(result),'named routine interfaces,',len(entries),'called/tail entries,',len(external),'external/dynamic continuations')
