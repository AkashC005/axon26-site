# AXON ’26 site — run it on your computer

You need **Node.js 20 or newer** (https://nodejs.org, the LTS version).

1. Unzip `axon26-site.zip` and open a terminal in the unzipped `axon26-site` folder.
2. Install the packages (once, takes a minute or two):

       npm install

3. Start the site:

       npm run dev

4. Open the address it prints, usually http://localhost:5173/ — then go to:

   - http://localhost:5173/#/cortex — the Cortex full site (with the invitation opening screen)
   - http://localhost:5173/#/versions — every version and prototype side by side
   - http://localhost:5173/#/xa , /#/xb , /#/xc — the three hero prototypes

   Edits to files in `src/` show up in the browser straight away.

The invitation plays once per browser tab. To see it again, open the page in a new tab.

## Where things are

- `src/xp/SiteCortex.tsx` — the Cortex page (sections and their order)
- `src/xp/cortex.css` — its colours, type and layout
- `src/xp/InviteLoader.tsx`, `src/xp/invite.css` — the invitation opening screen
- `src/xp/scenes/cortex.tsx` — the 3D hero (landscape, letters, neurons, camera path)
- `src/data/axon.ts` — all conference facts (events, times, fees, contacts)

## Build for hosting

    npm run build

The finished site is written to `dist/`. `npm run preview` serves that build locally.
