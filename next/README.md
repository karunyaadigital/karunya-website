# The new website (2027 design)

- `build.py` writes `index.html` (home page) and `js/clients.js`. `build.py --preview` also writes `dist/`: the whole new site, inner pages included.
- `inner.py <folder>` puts finished pages from `build/build.py` into the new design. It keeps head data, headings, copy, structured data and links. New blog posts and city pages need nothing extra; `PAGES` and `WORDS` choose the opening picture.
- `compare.py ../site dist` checks titles, descriptions, canonicals, structured data, links, anchors and copy against the live pages. Run it after every change.
- `stills.js` renders the opening pictures (`img/hero/`) from the 3D city.
- `js/world.js` is the 3D city: `SCENES` is the wide composition, `PHONE` the phone one. `js/page.js` maps scroll to scenes. On a phone the picture has the top of the screen and the words sit below it; `phoneRoom()` keeps the two apart.
- `css/next.css` is for the home page, `css/inner.css` for the inner pages (after `style.css` and `chars.css`).

## Content rules
- Only real doctors' films. No motion-graphic, animation or character films, no two films with the same edit.
- `DOCTORS`, `MORE`, `CITIES`, `REELS` and `SITES` in `build.py` hold the clients. Never add Apna Hospital or Golden Hospital. Dr. Sunaina Gupta, Dr. Greeshma Singh and Dr. Tanuj Verma stay out until the owner decides.
- In `SITES`, only `live` sites may link out, and `concept` designs must say so in words.

## Going live (only after the owner says yes)
1. Copy `css/next.css`, `css/inner.css`, `js/*`, `img/*` and the new `media/*` (real files, not the links) into `site/`.
2. At the end of `build/build.py`, before the banned-names check, run `inner.convert` on the pages and write `next/index.html` over `site/index.html`. Take the head data for the home page from `build.py`, not from the old page.
3. Run `compare.py`, then check `site/_headers` (the new home page needs no inline script).
