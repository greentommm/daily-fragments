# Daily Fragments

A personal generative typography journal that transforms everyday thoughts, sentences, and notes into experimental monochrome typographic artworks.

## Philosophy

- **Randomness** — Deterministic, seed-driven compositions emerge from randomized scale, rotation, alignment, font family, and placement.
- **Typography Only** — Text itself is the sole visual material. No illustrations, shapes, icons, or decorative borders inside the artwork.
- **Preservation** — Original fragments are never rewritten or summarized, and saved artworks preserve an immutable text snapshot and layout.

## Stack

- **Framework**: Next.js (App Router) + TypeScript
- **Styling**: Tailwind CSS (strictly monochromatic `#F5F4F0` / `#171717` / `#777777` / `#D8D7D2`)
- **Typography**: Inter, Playfair Display, IBM Plex Mono (with Japanese/CJK fallback support)
- **Rendering & Export**: HTML Canvas API (`1080 × 1350 px`, 4:5 portrait PNG)
- **Storage**: Client-side IndexedDB via `idb` (no backend, no API keys, no authentication)

## Running Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Scripts

- `npm run dev` — Start development server
- `npm run build` — Create production build
- `npm run start` — Start production server
- `npm run typecheck` — Run TypeScript type checking (`tsc --noEmit`)
- `npm run lint` — Run ESLint

## Privacy

All fragments and saved artworks are stored locally in your browser's IndexedDB. Clearing browser site storage may delete saved data.