"""Collect the licenses of everything that is built into the Windows program: build/Licenses.txt"""
import glob, os, subprocess
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); env = {**os.environ, 'GOOS': 'windows', 'GOARCH': 'amd64'}
go = lambda *a: subprocess.run(['go', *a], cwd=ROOT + '/windows', env=env, capture_output=True, text=True, check=True).stdout
mods = sorted(set(go('list', '-tags', 'desktop,production', '-deps', '-f', '{{with .Module}}{{if not .Main}}{{.Path}} {{.Version}}|{{.Dir}}{{end}}{{end}}', '.').split('\n')) - {''})
out = ['Stickify for Windows is built with the parts below. The credits of the app itself (sounds, pictures, fonts) are in About Stickify.']
for name, d in [('Go', go('env', 'GOROOT').strip()), *[m.split('|') for m in mods]]:
    L = [f for f in glob.glob(d + '/*') if os.path.basename(f).lower().startswith(('licen', 'copying'))]; assert L, 'no license found for ' + name
    out.append('=' * 70 + '\n' + name + '\n\n' + '\n\n'.join(open(f, encoding='utf-8', errors='replace').read().strip() for f in L))
os.makedirs(ROOT + '/build', exist_ok=True); open(ROOT + '/build/Licenses.txt', 'w', encoding='utf-8', newline='\r\n').write('\n\n'.join(out) + '\n'); print('build/Licenses.txt', len(mods) + 1, 'parts')
