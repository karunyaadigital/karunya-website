# New website (preview, not live)

The homepage of the new Karunya Digital site: "the invisible doctor", a real-time 3D story.
The live site in `site/` is untouched; nothing here is published by Netlify.

- `build.py`: all words, doctors, reels, FAQ. Run `python3 next/build.py` (add `--preview` for a self-contained copy in `next/dist/`).
- `js/world.js`: the 3D stage. `SCENES` holds colours, camera and what appears in each scene.
- `js/page.js`: scroll, slider, rails, video player. `css/next.css`: styling.
- `js/vendor/`: three.js r180 (MIT).

Before going live: move into `site/` through `build/build.py` (which writes `site/index.html`), keep all existing URLs,
restyle the inner pages, keep the city and guide links from the old footer, and check that the CSP in `site/_headers` allows the page.
