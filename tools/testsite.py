#!/usr/bin/env python3
"""把 dist-pwa 變成測試網站用的檔案，和正式網站分開快取與存檔。
同一個網域的網站共用快取，正式版會清掉名字以 breakisle- 開頭的舊快取，所以測試版要用別的名字。
用法：python3 tools/build.py && python3 tools/testsite.py 輸出資料夾"""
import hashlib, os, re, shutil, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); P, O = f'{R}/dist-pwa', sys.argv[1]
def sub(s, a, b, n=1):
    assert s.count(a) >= n, a
    return s.replace(a, b)
rd = lambda f: open(f'{P}/{f}', encoding='utf8').read()
shutil.copytree(P, O, dirs_exist_ok=True)
page = sub(sub(rd('index.html'), "'breakisle.v1'", "'breakisle-test.v1'"), 'apple-mobile-web-app-title" content="Breakisle"', 'apple-mobile-web-app-title" content="碎島測試"'); page = sub(sub(page, "PRE = 'breakisle-'", "PRE = 'testisle-'"), "'breakisle.back'", "'breakisle-test.back'"); page = re.sub(r'<title>[^<]*</title>', '<title>Breakisle 測試版</title>', page, count=1)
man = sub(sub(rd('manifest.webmanifest'), '"Breakisle 碎島狂鬥"', '"Breakisle 測試版"'), '"short_name": "Breakisle"', '"short_name": "碎島測試"')
v = hashlib.sha256((page + man).encode()).hexdigest()[:10]
sw = sub(rd('sw.js'), 'breakisle-', 'testisle-', 3); sw = re.sub(r"const V = 'testisle-[0-9a-f]+'", f"const V = 'testisle-{v}'", sw)
for f, s in (('index.html', page), ('manifest.webmanifest', man), ('sw.js', sw)): open(f'{O}/{f}', 'w', encoding='utf8').write(s)
print('test site', v)
