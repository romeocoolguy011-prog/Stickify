"""Pack app/ into one page that needs no internet: build/Stickify.html"""
import base64, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); APP = ROOT + '/app/'; FONTS = ROOT + '/tools/fonts/'
USED = {'Rubik': (400, 500, 600, 700), 'Bangers': (400,), 'Permanent Marker': (400,), 'Lora': (400, 600)}
ICON = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round"><rect width="24" height="24" rx="5" fill="#f6f5f2"/><path d="M5 19.5 9.8 14l4.6 1.2 1.4 4.6M9.8 14l3-5.2 5 1.3M12.8 8.8 7.8 7.8" stroke="#1b1c1f" stroke-width="2.4"/><circle cx="15" cy="5.2" r="2.4" fill="#1273c4"/></svg>'
read = lambda p: open(p, encoding='utf-8').read()
b64 = lambda b: base64.b64encode(b).decode()
file = lambda n: n.lower().replace(' ', '-')

def faces():
    return ''.join(f"@font-face{{font-family:'{n}';font-weight:{w};font-display:swap;src:url(data:font/woff2;base64,{b64(open(f'{FONTS}{file(n)}-latin-{w}-normal.woff2', 'rb').read())}) format('woff2')}}\n" for n, ws in USED.items() for w in ws)

def licences():
    out, ofl, apache = [], '', ''
    for n in USED:
        t = read(f'{FONTS}{file(n)}-LICENSE.txt').strip()
        if 'SIL' in t[:900]:
            out.append(f'{n}: ' + t.split('\n')[0] + ' (SIL Open Font License 1.1)'); ofl = ofl or t[t.index('-----'):]
        else:
            out.append(f'{n}: Apache License 2.0'); apache = apache or t
    assert ofl
    own = ''.join(read(APP + f).strip() + '\n\n' + '=' * 70 + '\n\n' for f in ('credits.txt', 'lib/apache-2.0.txt'))
    return own + 'Fonts in this file\n' + '\n'.join(out) + '\n\n' + ofl + '\n\n' + apache

js = lambda s: re.sub(r'</(script)', r'<\\/\1', s, flags=re.I).replace('<!--', '<\\!--')
h = re.sub(r'<link rel="stylesheet" href="https://fonts[^>]*>\n', '', read(APP + 'index.html')); style = '<link rel="stylesheet" href="style.css">'; assert h.count(style) == 1
h = h.replace(style, f'<link rel="icon" href="data:image/svg+xml;base64,{b64(ICON.encode())}">\n<style>\n{faces()}{read(APP + "style.css")}\n</style>'); assert '<link rel="stylesheet"' not in h
h = re.sub(r'<script src="([^"]+)"></script>', lambda m: f'<script>\n{js(read(APP + m.group(1)))}\n</script>', h); assert h.count('</body>') == 1
h = h.replace('</body>', f'<script type="text/plain" id="licences">\n{js(licences())}\n</script>\n</body>')
os.makedirs(ROOT + '/build', exist_ok=True); open(ROOT + '/build/Stickify.html', 'w', encoding='utf-8').write(h); print('build/Stickify.html', round(len(h) / 1e6, 2), 'MB')
