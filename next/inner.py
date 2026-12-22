#!/usr/bin/env python3
"""Puts every inner page of the website into the new design.

  python3 next/inner.py <folder>   rewrites the finished pages of <folder> in place

It runs after build/build.py has written the pages. It never touches <head> data, headings,
body copy, structured data or links: only the opening picture, the closing band, the header logo,
the stylesheet and the cartoons change. New blog posts and city pages need no extra work.
"""
import pathlib, re, sys

SKIP = {'index.html', 'googlef80928618868f709.html'}
LIGHT = {'city', 'half', 'search', 'reels', 'lost', 'ghat', 'gynae'}   # pictures dark enough for white words
SHOWS = {
    'city': 'a doctor waving to a happy crowd on a river ghat at night', 'half': 'a half-visible doctor in front of a crowd at night', 'search': 'an invisible doctor beside a giant phone that lists other clinics',
    'reels': 'a doctor surrounded by phones playing reels', 'edit': 'a doctor beside a raw clip turning into an edited reel', 'seo': 'a map pin and a search bar above a doctor in a busy city square',
    'web': 'a doctor next to two clinic websites', 'fame': 'two doctors under hoardings with doctors’ photos', 'lost': 'an invisible doctor alone in an empty square at night', 'ghat': 'a doctor on the ghats of Varanasi at night',
    'gynae': 'a smiling doctor on a lotus podium', 'ivf': 'a doctor with open arms on a lotus podium', 'ortho': 'a doctor waving from a lotus podium', 'dental': 'a cheerful doctor on a lotus podium',
}
PAGES = {
    'about': 'ghat', 'audit': 'half', '404': 'lost', 'contact': 'city', 'services': 'edit', 'work': 'fame', 'blog': 'seo', 'privacy': 'ghat', 'terms': 'ghat', 'gynae': 'gynae', 'ivf': 'ivf', 'ortho': 'ortho', 'dental': 'dental',
    'google-business-profile-management-for-doctors': 'search', 'instagram-reels-for-doctors': 'reels', 'seo-services-for-doctors': 'seo',
}
# For pages not named above (blog posts, city pages): the first word found in the address decides
WORDS = [('google', 'search'), ('seo', 'seo'), ('instagram', 'reels'), ('social-media', 'reels'), ('dental', 'dental'), ('gynae', 'gynae'), ('ivf', 'ivf'), ('ortho', 'ortho'), ('nmc', 'half'), ('cost', 'web'), ('packages', 'web'),
         ('website', 'web'), ('freelancer', 'edit'), ('how-to', 'half'), ('remote', 'web'), ('hospital', 'city'), ('nursing', 'city'), ('varanasi', 'ghat'), ('purvanchal', 'ghat'), ('mirzapur', 'ghat'), ('healthcare-marketing-agency', 'fame')]
TURN = ['fame', 'city', 'edit', 'half', 'seo', 'reels']

# Real doctors' films only: file, poster, speciality, name, degree, place
FILMS = {
    'devyani-iui': ('ivf', 'Dr. Devyani Mukherjee', 'IVF specialist', 'Delhi'),
    'tanu-asherman': ('ivf', 'Dr. Tanu Sharma', 'MBBS, MS (Obs &amp; Gynae), Fellowship in Reproductive Medicine', 'IVF Specialist'),
    'manisha-rating': ('gynae', 'Dr. Manisha Chaudhary', 'MBBS, MS (Obs &amp; Gynae)', 'Meerut'),
    'alka-chai': ('gynae', 'Dr. Alka Sony Chaudhary', 'MD (Obs &amp; Gynae), KGMC Lucknow', 'Siwan'),
}
# Doctors who are not shown for now
HIDDEN = ['Dr. Sunaina Gupta']


def still(slug):
    if slug in PAGES: return PAGES[slug]
    for word, name in WORDS:
        if word in slug: return name
    return TURN[sum(map(ord, slug)) % len(TURN)]


def picture(name, cls, first):
    load = 'fetchpriority="high"' if first else 'loading="lazy"'
    alt = f'3D scene: {SHOWS[name]}' if first else ''
    return f'<picture class="{cls}"><source media="(max-width:820px)" srcset="img/hero/{name}-m.webp" width="780" height="1000"><img src="img/hero/{name}.webp" alt="{alt}" width="1800" height="900" {load}></picture>'


def cut(html, start, tag):
    """Removes the first element that opens with `start`, including nested elements of the same tag."""
    i = html.find(start)
    if i < 0: return html
    depth = 0
    for m in re.finditer(rf'<(/?){tag}\b', html[i:]):
        depth += -1 if m[1] else 1
        if depth == 0:
            return html[:i] + html[html.index('>', i + m.start()) + 1:]
    return html


def film(name, sound):
    spec, who, degree, place = FILMS[name]
    return (f'<figure class="reel rc" data-spec="{spec}"><div class="reel-frame"><video src="media/{name}.mp4" poster="media/thumb/{name}.jpg" muted loop playsinline preload="none" data-auto aria-label="Reel by {who}"></video>'
            f'{sound}</div><figcaption><b>{who}</b><small class=deg>{degree}</small><span>{place}</span></figcaption></figure>')


def films(html):
    """Old reel rows: the still-picture clip goes, the new films come first."""
    sound = re.search(r'<button class="sound".*?</button>', html, re.S)
    row = re.search(r'<div class="reel-strip[^>]*>', html)
    if not (sound and row): return html
    here = set(re.findall(r'data-spec="(\w+)"', html[row.end():]))
    html = re.sub(r'<figure class="reel rc"(?:(?!</figure>).)*media/tanu\.mp4.*?</figure>', '', html, count=1, flags=re.S)
    return html.replace(row[0], row[0] + ''.join(film(n, sound[0]) for n in FILMS if FILMS[n][0] in here), 1)


def convert(slug, html):
    name = still(slug); tone = 'light' if name in LIGHT else 'dark'
    html = re.sub(r'<body class="([^"]*)">', rf'<body class="\1 k27 on-{tone}">', html, count=1)
    html = html.replace('<link rel="stylesheet" href="css/chars.css">', '<link rel="stylesheet" href="css/chars.css">\n<link rel="stylesheet" href="css/inner.css">', 1)
    html = re.sub(r'<meta name="theme-color" content="[^"]*">', '<meta name="theme-color" content="#0251B0">', html, count=1)
    html = re.sub(r'(<a class="brand"[^>]*>)<img src="assets/logo-white\.png" alt="Karunya Digital"([^>]*)>', r'\1<img class="lw" src="assets/logo-white.png" alt="Karunya Digital"\2><img class="ln" src="assets/logo-navy.png" alt=""\2>', html, count=1)

    # Opening picture
    m = re.search(r'<section class="((?:page-hero|ghat-wrap|a-hero|nf-hero)[^"]*)"([^>]*)>', html)
    end = html.index('</section>', m.end())
    hero = html[m.end():end]
    for start, tag in (('<div class="ph-doc"', 'div'), ('<div class="spec-hero-art"', 'div'), ('<div class="a-orbs"', 'div'), ('<div class="a-demo', 'div'), ('<div class="nf-art"', 'div')): hero = cut(hero, start, tag)
    # What is left at the end of the section is the old skyline
    hero = re.sub(r'(</div>)\s*<svg(?:(?!<svg).)*</svg>\s*$', r'\1\n', hero, flags=re.S)
    html = f'{html[:m.start()]}<section class="{m[1]} k-hero s-{name}"{m[2]}>{picture(name, "k-still", True)}{hero}{html[end:]}'

    # Closing band
    i = html.find('<section class="cta-band"')
    if i > 0:
        band = html[i:]
        for start in ('<div class="lotus-wrap"', '<div class="cta-docs"', '<div class="cta-pins"', '<div class="f-marquee"', '<div class="dr-walk"'): band = cut(band, start, 'div')
        close = 'half' if name == 'city' else 'city'
        html = html[:i] + re.sub(r'(<section class="cta-band"[^>]*>)', lambda b: b[1] + picture(close, 'k-still', False), band, count=1)

    # Cartoons, motion-graphic films and hidden doctors
    html = cut(html, '<div class="f-docs"', 'div')
    html = cut(html, '<section class="sec originals"', 'section')
    for who in HIDDEN:
        html = re.sub(rf'<article class="doc rv">(?:(?!</article>).)*{re.escape(who)}.*?</article>', '', html, flags=re.S)
        html = re.sub(rf'<a class="pf"(?:(?!</a>).)*{re.escape(who)}.*?</a>', '', html, flags=re.S)
    if slug == 'work': html = html.replace('>Karunya Originals, reels for', '>Reels for', 1)
    html = films(html)
    if slug == 'about':
        html = re.sub(r'<h2 class="rv">Karunya in 45 seconds</h2>\s*<p class="lead rv">.*?</p>\s*<h3[^>]*>Where we work</h3>', '<h2 class="rv">Where we work</h2>', html, flags=re.S)
        html = re.sub(r'<div><figure class="reel about-reel">.*?</figure></div>', f'<div>{picture("fame", "k-photo", False)}</div>', html, flags=re.S)
    return html


if __name__ == '__main__':
    folder = pathlib.Path(sys.argv[1]); n = 0
    for f in sorted(folder.glob('*.html')):
        old = f.read_text()
        if f.name in SKIP or 'k27' in old[:20000] and 'css/inner.css' in old: continue
        f.write_text(convert(f.stem, old)); n += 1
    print(n, 'inner pages in the new design')
