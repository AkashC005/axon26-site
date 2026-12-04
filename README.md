# AXON '26: The Living Universe of Medicine

An unofficial companion site for AXON '26 (PSGIMS&R, May 21–23, 2026). Every fact comes from the brochure in `public/assets/axon26-brochure.pdf`.

    npm install
    npm run dev        # http://localhost:5173
    npm run build      # static build in dist/ (serve with SPA fallback to index.html)

- `src/data/axon.ts`: all brochure data with page references, plus DISCREPANCIES (shown at /notes)
- `src/three/`: BuildingScene (hero façade shader and medallion), Concourse3D, Specimen (X-ray anatomy), Globe (MUN)
- `src/pages/`: Home, Worlds (event worlds), Plan (schedule, itinerary, event pages), Info (all other pages)
- Quality: Cinematic / Balanced / Lightweight is chosen from the device and can be changed in Menu. Reduced motion is respected. Without WebGL the site shows static brochure art.
