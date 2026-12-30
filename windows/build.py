"""Turn the packed Stickify.html into the page inside the Windows program."""
import os,re,sys
D=os.path.dirname(os.path.abspath(__file__)); h=open(D+'/../build/Stickify.html').read()
def sub(a,b,n=1):
    global h; assert h.count(a)==n,(a[:90],h.count(a)); h=h.replace(a,b)
sub('Your projects are kept in this browser, on this computer.','Your projects are kept on this computer.')
sub('Clearing the browser’s data also clears your projects. Use <b>Save project…</b> to keep a file, or to move a project to another computer.','Every project is a file in <b>Documents, Stickify, Projects</b>. Press <b>Projects folder</b> to see them. Copy a file from there to keep a spare or to move it to another computer.')
sub('Stickify runs in your browser, so a big project can slow it down.','A big project can slow Stickify down.')
sub('this browser would not keep it','it could not be kept')
sub('This browser cannot make videos. Use Chrome or Edge, or export a GIF instead.','This computer cannot make videos. Export a GIF instead.')
sub('Saved. Look in your Downloads folder.','Saved.')
sub('but this browser would not keep them','but they could not be kept')
sub('is a kind of sound this browser cannot read.','is a kind of sound Stickify cannot read.')
sub('is a kind of picture this browser cannot read.','is a kind of picture Stickify cannot read.')
sub('Not saved here. Use Save project…','Not saved. Press Save project.')
h=re.sub(r'This browser cannot','This computer cannot',h)
h=re.sub(r'<meta name="claude:search"[^>]*>\n','',h); sub('<claude-share></claude-share>','')
i=h.index('<script>'); h=h[:i]+'<script>\n'+open(D+'/win-start.js').read()+'</script>\n'+h[i:]
k=h.rindex('<script type="text/plain" id="licences">'); h=h[:k]+'<script>\n'+open(D+'/win-end.js').read()+'</script>\n'+h[k:]
# names the window needs for talking to Windows: the app must not take them
assert not re.search(r'\b(?:function|const|let|var) (?:chrome|runtime|wails|WailsInvoke|webkit)\b',h), 'the app uses a name that belongs to the window'
# the same version number everywhere
import json
v=json.load(open(D+'/wails.json'))['info']['productVersion']; shown=v[:-2] if v.endswith('.0') else v
assert re.search(r'version\s+= "([^"]+)"',open(D+'/update.go').read()).group(1)==v, 'update.go has another version than wails.json'
assert h.count(f'Stickify {shown}<')==1, 'the page has another version than wails.json'
os.makedirs(D+'/frontend/dist',exist_ok=True); open(D+'/frontend/dist/index.html','w').write(h); print(len(h)); print([m for m in re.findall(r"[^'\"<>]{0,60}[Bb]rowser[^'\"<>]{0,40}",h) if 'BrowserOpenURL' not in m][:12])
