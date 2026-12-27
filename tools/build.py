#!/usr/bin/env python3
"""把 src/*.js 逐檔內嵌成單一頁面 dist/index.html，並只保留遊戲用到的字。
用法：SF_MODULES=<含 node_modules 的資料夾> python3 tools/build.py（字型只在缺字時重做）"""
import base64, glob, io, os, re, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); W = os.environ.get('SF_MODULES') or ('/home/user/work' if os.path.isdir('/home/user/work/node_modules') else R); FD = f'{W}/node_modules/@fontsource/noto-sans-tc/files'
import hashlib
js = [(os.path.basename(p), open(p, encoding='utf8').read()) for p in sorted(glob.glob(f'{R}/src/*.js'))]
# 戰鬥程式的指紋：兩支手機的指紋一樣才能連線，因為兩邊要算出一模一樣的結果
sim = hashlib.sha256(''.join(s for n, s in js if int(n[:2]) <= 8).encode()).hexdigest()[:10]; js = [(n, s.replace("'/*SIMV*/dev'", f"'{sim}'")) for n, s in js]
# 版本編號寫在 src/VERSION，每次更新給玩家前要加一；BUILD 是這一份內容的短編號
rel = open(f'{R}/src/VERSION').read().strip(); build = hashlib.sha256((rel + ''.join(s for _, s in js) + ''.join(open(f'{R}/src/{f}', encoding='utf8').read() for f in ('index.html', 'pwa/pwa.js', 'pwa/sw.js', 'pwa/head.html', 'pwa/body.html'))).encode()).hexdigest()[:6]
js = [(n, s.replace('/*REL*/0.0.0', rel).replace('/*BUILD*/dev', build)) for n, s in js]
# tailcat 的檔案放在 assets/tailcat（main.wasm.gz、wasm_exec.js、LICENSES.txt），沒有就先關閉連線功能
TC = f'{R}/assets/tailcat' if os.path.isdir(f'{R}/assets/tailcat') else f'{R}/tailcat'; tcok = all(os.path.exists(f'{TC}/{f}') for f in ('main.wasm.gz', 'wasm_exec.js', 'LICENSES.txt')); tcv = hashlib.sha256(open(f'{TC}/main.wasm.gz', 'rb').read() + open(f'{TC}/wasm_exec.js', 'rb').read()).hexdigest()[:10] if tcok else ''
online = [(n, s.replace('/*ONLINE*/0', '1' if tcok else '-1').replace('/*TCV*/', tcv)) for n, s in js]
# 註解裡的字不算
rd = lambda f: open(f'{R}/src/{f}', encoding='utf8').read()
text = rd('pwa/body.html') + rd('index.html') + ''.join(re.sub(r'(^|\s)//.*|/\*[\s\S]*?\*/', '', s, flags=re.M) for _, s in js); chars = sorted({c for c in text if ord(c) > 0x7e} | {chr(i) for i in range(0x20, 0x7f)})
def font(w):
    from fontTools.ttLib import TTFont; from fontTools import subset, merge
    out = f'{R}/assets/sf-{w}.ttf'; os.makedirs(f'{R}/assets', exist_ok=True)
    if os.path.exists(out) and all(ord(c) in TTFont(out).getBestCmap() for c in chars): return out
    need = {ord(c) for c in chars}; parts = []
    for p in sorted(glob.glob(f'{FD}/noto-sans-tc-*-{w}-normal.woff2')):
        f = TTFont(p); hit = need & set(f.getBestCmap())
        if not hit: continue
        need -= hit; o = subset.Options(); o.layout_features = []; o.hinting = False; o.notdef_outline = True; o.drop_tables += ['GSUB', 'GPOS', 'GDEF', 'BASE', 'VORG', 'vhea', 'vmtx']; s = subset.Subsetter(o); s.populate(unicodes=hit); s.subset(f); f.flavor = None; t = f'/tmp/_p{len(parts)}_{w}.ttf'; f.save(t); parts.append(t)
    if need: print('missing glyphs', w, ''.join(map(chr, sorted(need))))
    m = merge.Merger().merge(parts); 
    for n in m['name'].names: n.string = ('SF Sans' if n.nameID in (1, 16) else str(n)) if n.nameID != 4 else f'SF Sans {w}'
    m['OS/2'].usWeightClass = w; m.save(out); return out
def b64(p):
    from fontTools.ttLib import TTFont
    f = TTFont(p); f.flavor = 'woff2'; b = io.BytesIO(); f.save(b); return base64.b64encode(b.getvalue()).decode()
f9, f7 = b64(font(900)), b64(font(700)); t = open(f'{R}/src/index.html', encoding='utf8').read()
raw = t; t = t.replace('/*F900*/', f9).replace('/*F700*/', f7).replace('<!--SCRIPTS-->', '\n'.join(f'<script>\n/* ==== {n} ==== */\n{s.strip()}\n</script>' for n, s in js))
os.makedirs(f'{R}/dist', exist_ok=True); open(f'{R}/dist/index.html', 'w', encoding='utf8').write(t); print('chars', len(chars), 'fonts', len(f9) // 1024, len(f7) // 1024, 'KB; page', len(t.encode()) // 1024, 'KB')

# 安裝版：3D 函式庫、圖示、離線快取全部放在同一個資料夾，不向外連線
import json, shutil, zipfile
P = f'{R}/dist-pwa'; three = f'{W}/node_modules/three/build/three.min.js'; os.makedirs(P, exist_ok=True)
q = re.sub(r'<script src="https://cdn[\s\S]*?<!--SCRIPTS-->', '<script src="./three.min.js"></script>\n<!--SCRIPTS-->', raw).replace('<claude-share id="share"></claude-share>\n', rd('pwa/body.html')); q = re.sub(r'claude-share\{.*\}\n', '', q); q = re.sub(r'<meta name="claude:search" content="([^"]*)">', r'<meta name="description" content="\1">', q)
q = q.replace('</head>', rd('pwa/head.html') + '</head>').replace('/*F900*/', f9).replace('/*F700*/', f7).replace('<!--SCRIPTS-->', '\n'.join(f'<script>\n/* ==== {n} ==== */\n{s.strip()}\n</script>' for n, s in online + [('pwa.js', rd('pwa/pwa.js'))]))
assert 'https://cdn' not in q and 'unpkg' not in q and 'claude' not in q.lower()
open(f'{P}/index.html', 'w', encoding='utf8').write(q); shutil.copyfile(three, f'{P}/three.min.js'); shutil.copyfile(f'{R}/src/pwa/manifest.webmanifest', f'{P}/manifest.webmanifest'); shutil.copytree(f'{R}/assets/icons' if os.path.isdir(f'{R}/assets/icons') else f'{R}/icons', f'{P}/icons', dirs_exist_ok=True); shutil.copyfile(f'{R}/src/pwa/LICENSES.txt', f'{P}/LICENSES.txt'); open(f'{P}/.nojekyll', 'w').close(); open(f'{P}/version.json', 'w').write(json.dumps({'n': rel, 'build': build}))
files = ['index.html', 'three.min.js', 'manifest.webmanifest'] + sorted('icons/' + os.path.basename(p) for p in glob.glob(f'{P}/icons/*.png')); h = hashlib.sha256(rd('pwa/sw.js').encode())
for f in files: h.update(open(f'{P}/{f}', 'rb').read())
shutil.rmtree(f'{P}/tailcat', ignore_errors=True)
# 聲音：檔名帶雜湊，放在 audio/；安裝時不擋，玩到才抓，抓過就留著
AU = sorted(os.path.basename(p) for p in glob.glob(f'{R}/assets/audio/*.mp3'))
for q_ in (P, f'{R}/dist'):
    shutil.rmtree(f'{q_}/audio', ignore_errors=True); shutil.copytree(f'{R}/assets/audio', f'{q_}/audio')
if tcok: shutil.copytree(TC, f'{P}/tailcat')
open(f'{P}/sw.js', 'w', encoding='utf8').write(rd('pwa/sw.js').replace('/*TCV*/', tcv).replace('/*VER*/', h.hexdigest()[:10]).replace('/*AUDIO*/[]', json.dumps(AU)).replace('/*FILES*/[]', json.dumps(['./' if f == 'index.html' else './' + f for f in files])))
with zipfile.ZipFile(f'{R}/Breakisle-install.zip', 'w', zipfile.ZIP_DEFLATED) as z:
    for f in files + ['sw.js', 'version.json', 'LICENSES.txt', '.nojekyll']: z.write(f'{P}/{f}', f)
    for f in sorted(os.listdir(f'{P}/audio')): z.write(f'{P}/audio/{f}', f'audio/{f}')
    for f in sorted(os.listdir(TC)) if tcok else []: z.write(f'{TC}/{f}', f'tailcat/{f}')
print('version', rel, build, 'pwa', h.hexdigest()[:10], sum(os.path.getsize(f'{P}/{f}') for f in files) // 1024, 'KB')
