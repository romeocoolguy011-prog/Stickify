"""Make build/Stickify.exe the version that everybody's Stickify updates to.   python3 tools/release.py "What is new, in a sentence or two."
It writes download/ and updates/. The update goes out when these are pushed to main."""
import glob, hashlib, json, os, re, sys, zipfile
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
notes = sys.argv[1].strip() if len(sys.argv) == 2 else ''; assert 10 <= len(notes) <= 300, 'say what is new, in 10 to 300 letters'
version = json.load(open('windows/wails.json'))['info']['productVersion']; assert re.fullmatch(r'\d+\.\d+\.\d+', version)
exe = open('build/Stickify.exe', 'rb').read(); assert exe[:2] == b'MZ' and version.encode('utf-16-le') in exe, 'build/Stickify.exe is not this version: run tools/build.sh'
if os.path.exists('updates/latest.json'):
    was = json.load(open('updates/latest.json'))['version']; num = lambda v: [int(x) for x in v.split('.')]
    assert num(version) > num(was), f'{version} is not newer than {was}: raise the number in windows/wails.json, windows/update.go and app/js/ui.js'
for f in glob.glob('updates/*.zip'): os.remove(f)
name = f'Stickify-{version}.zip'
with zipfile.ZipFile('updates/' + name, 'w', zipfile.ZIP_DEFLATED, compresslevel=9) as z: z.write('build/Stickify.exe', 'Stickify.exe'); z.write('build/Licenses.txt', 'Licenses.txt')
b = open('updates/' + name, 'rb').read(); open('download/Stickify-Windows.zip', 'wb').write(b) # the same file under a name that never changes, for people
json.dump({'version': version, 'file': name, 'size': len(b), 'sha256': hashlib.sha256(b).hexdigest(), 'notes': notes}, open('updates/latest.json', 'w'), indent=2); print(open('updates/latest.json').read())
