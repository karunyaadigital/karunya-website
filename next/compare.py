#!/usr/bin/env python3
"""Checks that the new design keeps what Google and visitors rely on: python3 next/compare.py <old folder> <new folder>"""
import html as H, json, pathlib, re, sys

old, new = map(pathlib.Path, sys.argv[1:3]); bad = 0
one = lambda rx, t: (re.findall(rx, t, re.S) or [''])[0]
words = lambda t: re.sub(r'\s+', ' ', H.unescape(re.sub(r'<[^>]+>', ' ', re.sub(r'<(svg|script|style).*?</\1>', ' ', t, flags=re.S)))).strip()
links = lambda t: {x.split('#')[0] for x in re.findall(r'<a [^>]*href="([^"]+)"', t)} - {''}
files = lambda d: {f.name for f in d.glob('*.html')} - {'googlef80928618868f709.html'}
def say(*a):
    global bad; bad += 1; print(*a)
if files(old) != files(new): say('pages differ:', files(old) ^ files(new))
for f in sorted(files(old) & files(new)):
    a, b = (old / f).read_text(), (new / f).read_text()
    for name, rx in {'title': '<title>(.*?)</title>', 'description': '<meta name="description" content="(.*?)"', 'canonical': '<link rel="canonical" href="(.*?)"', 'robots': '<meta name="robots" content="(.*?)"', 'og:image': '<meta property="og:image" content="(.*?)"'}.items():
        if one(rx, a) != one(rx, b): say(f, name, 'changed:', one(rx, a)[:90], '->', one(rx, b)[:90])
    for t in re.findall(r'<script type="application/ld\+json">(.*?)</script>', b, re.S): json.loads(t)
    kinds = lambda t: sorted(re.findall(r'"@type"\s*:\s*"(\w+)"', ''.join(re.findall(r'<script type="application/ld\+json">(.*?)</script>', t, re.S))))
    if set(kinds(a)) - set(kinds(b)): say(f, 'structured data lost:', set(kinds(a)) - set(kinds(b)))
    if len(re.findall('<h1', b)) != 1: say(f, 'needs exactly one h1')
    lost = links(a) - links(b)
    if lost: say(f, 'links lost:', sorted(lost))
    for x in links(b):
        if re.fullmatch(r'[\w-]+\.html', x) and not (new / x).exists(): say(f, 'broken link', x)
    for x in re.findall(r'href="([\w-]*\.html)?#([\w-]+)"', b):
        target = (new / (x[0] or f)).read_text()
        if f'id="{x[1]}"' not in target: say(f, 'missing anchor', x)
    if f != 'index.html':
        main = lambda t: words(one(r'<main[^>]*>(.*?)</main>', t))
        gone = [s for s in re.split(r'(?<=[.?!]) ', main(a)) if len(s) > 25 and s not in main(b)]
        if gone: print(f, 'copy that changed:', [s[:110] for s in gone])
    for img in re.findall(r'<img\b[^>]*>', b):
        if ' alt=' not in img: say(f, 'image without alt', img[:90])
print('checked', len(files(new)), 'pages,', bad, 'problems')
