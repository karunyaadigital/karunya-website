# The new website (2027 design)

- `build.py` writes `index.html` (home page) and `js/clients.js`. `build.py --preview` also writes `dist/`: the whole new site, inner pages included.
- `inner.py <folder>` puts finished pages from `build/build.py` into the new design. It keeps head data, headings, copy, structured data and links. New blog posts and city pages need nothing extra; `PAGES` and `WORDS` choose the opening picture.
- `compare.py <old site> <new site>` checks titles, descriptions, canonicals, structured data, links, anchors and copy between two copies of the site. Run it after every change.
- `stills.js` renders the opening pictures (`img/hero/`) from the 3D city.
- Phones never run the 3D city: it stalled them. They show one still picture a scene (`img/phone/`, rendered by `phone-stills.js`; run it after changing a scene, then build again). `?3d` in the address forces the live city on a phone.
- `js/world.js` is the 3D city: `SCENES` is the wide composition, `PHONE` the phone one. `js/page.js` maps scroll to scenes. On a phone the picture has the top of the screen and the words sit below it; `phoneRoom()` keeps the two apart.
- `css/next.css` is for the home page, `css/inner.css` for the inner pages (after `style.css` and `chars.css`).

## Content rules
- Only real doctors' films. No motion-graphic, animation or character films, no two films with the same edit.
- `DOCTORS`, `MORE`, `CITIES`, `REELS` and `SITES` in `build.py` hold the clients; `VOICES` holds the three doctor testimonials. Never add Apna Hospital or Golden Hospital. Dr. Sunaina Gupta, Dr. Greeshma Singh and Dr. Tanuj Verma stay out until the owner decides.
- In `SITES`, only `live` sites may link out, and `concept` designs must say so in words.

## How it goes live
`build/build.py` writes the pages as before, then runs `next/build.py --live`, which puts every page into this design, writes the new home page over `site/index.html` and copies the css, js, images and films into `site/`. So one command, `python3 build/build.py`, gives the whole live site. Never edit `site/` by hand.

Before pushing, keep a copy of the old `site/` and run `python3 next/compare.py <old site> site`. The security policy in `site/_headers` allows no new inline scripts.
