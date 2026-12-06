# AXON ’26 · Cortex — run it on your computer

You need **Node.js 20 or newer** (https://nodejs.org, the LTS version).

1. Unzip `axon26-cortex.zip` and open a terminal in the unzipped folder.
2. Install the packages (once, takes a minute or two):

       npm install

3. Start the site:

       npm run dev

4. Open the address it prints, usually http://localhost:5173/. The Cortex site is the only page.

The invitation plays once per browser tab. To see it again, open the page in a new tab.

## Where things are

- `src/xp/SiteCortex.tsx` — the page: sections, their order and the text shown over each scene
- `src/co/` — the scroll-driven 3D system
  - `World.tsx` — the one shared WebGL canvas, pinned sequences (`Seq`), panes and still fallbacks
  - `scenes/` — one file per section (emblem, anatomy, crt, casefile, research, auditorium, globe, meraki, calendar, skyline, pass, coda)
  - `motion.ts` — split-letter headings and portrait reveals (GSAP ScrollTrigger)
  - `co.css` — layout for the sequences
- `src/xp/scenes/cortex.tsx` — the 3D hero
- `src/data/axon.ts` — all conference facts (events, times, fees, contacts)
- `public/assets/co/stills/` — still images shown instead of the 3D scenes on low-power devices and with reduced motion

## Build for hosting

    npm run build

The finished site is written to `dist/`. `npm run preview` serves that build locally.
