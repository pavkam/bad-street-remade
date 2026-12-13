#!/usr/bin/env python3
"""Rebuild the isolated test oracle; it is never imported by the browser game."""
from pathlib import Path
import json, shutil, subprocess, sys
ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / '.analysis' / 'abi-reference'
TEMPLATE = ROOT / 'tools' / 'verification' / 'reference-template'

def main():
    python = ROOT / '.analysis' / 'venv' / 'bin' / 'python'
    if not python.exists():
        subprocess.run([sys.executable,'-m','venv',str(python.parent.parent)],check=True)
        subprocess.run([str(python),'-m','pip','install','-r',str(ROOT/'tools/requirements-analysis.txt')],check=True)
    if (OUTPUT / 'src').exists(): shutil.rmtree(OUTPUT / 'src')
    if (OUTPUT / 'dist').exists(): shutil.rmtree(OUTPUT / 'dist')
    shutil.copytree(TEMPLATE,OUTPUT / 'src')
    (OUTPUT / 'package.json').write_text(json.dumps({'private':True,'type':'module'})+'\n')
    (OUTPUT / 'tsconfig.json').write_text(json.dumps({'extends':str(ROOT/'tsconfig.json'),'compilerOptions':{'rootDir':'src','outDir':'dist'},'include':['src/**/*.ts']},indent=2)+'\n')
    subprocess.run([str(python),str(ROOT/'tools/native_generate.py'),'--output-directory',str(OUTPUT)],check=True,cwd=ROOT)
    subprocess.run(['node',str(ROOT/'node_modules/typescript/bin/tsc'),'--project',str(OUTPUT/'tsconfig.json')],check=True,cwd=ROOT)
    print('Reference rebuilt from unchanged executable instructions; production code is separate.')

if __name__ == '__main__': main()
