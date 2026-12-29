# `public/gallery/` — Unreal web export drop zone

This folder is where the Unreal Engine web build goes when the walkable museum is ready to replace the catalogue homepage.

## What to drop here

Export the Unreal web build (WebGL / WebGPU / Pixel Streaming front-end that runs entirely from static files) and copy the contents of its build folder here so that this file exists:

```
public/gallery/index.html
public/gallery/<all assets referenced by index.html>
```

All asset references inside `index.html` must be **relative** (e.g. `./index.js`, `./Content/...`) or under `/atelier-gallery/gallery/...`, because GitHub Pages serves the site at `https://d4vid-le.github.io/atelier-gallery/` and the shell loads this file at `/atelier-gallery/gallery/index.html` in a same-origin iframe.

## What happens automatically

At build time `src/app/page.tsx` checks whether `public/gallery/index.html` exists:

- **No `index.html`** → the root page stays on the catalogue fallback (`CatalogueHome`).
- **`index.html` present** → the root page renders `<UnrealHome />`: a full-viewport iframe of the Unreal build with the Atelier wordmark and a **Catalogue ↗** link to `/catalogue/`.

The static catalogue is always preserved at `/atelier-gallery/catalogue/` and every exhibit page stays at `/atelier-gallery/architectures/<slug>/`.

## Painting → exhibit links inside Unreal

Use `unreal_handover/artwork_manifest.json` (in the 3D workspace) for each artwork's:

- `link_url` — absolute, canonical URL (e.g. `https://d4vid-le.github.io/atelier-gallery/architectures/qwen4-35b-a3b/`)
- `link_relative` — same-origin path for a JS/navigation bridge (`/atelier-gallery/architectures/qwen4-35b-a3b/`)
- `root_location`, `root_rotation_z_rad`, `hotspot_center`, `hotspot_size`, `proximity_radius_m`

In a browser/iframe build, opening `link_url` or setting `window.location.href = link_relative` navigates to the exhibit page. If the Unreal web export cannot open external URLs from the canvas, add a small JS bridge in `public/gallery/index.html` that listens for `postMessage({ type: "atelier-open", url })` from the Unreal WebGL build and performs `window.location.assign(url)` (or opens a new tab). The same bridge is the place to hide the Unreal loading screen once the first frame is rendered.

## Hosting notes

- **Cross-origin isolation:** threaded Unreal WebAssembly builds require COOP/COEP response headers (`Cross-Origin-Opener-Policy: same-origin`, `Cross-Origin-Embedder-Policy: require-corp`). GitHub Pages does not let you set arbitrary response headers. Export a single-threaded/non-threaded web build, or serve the Unreal build from a host that supports those headers (and keep the catalogue + exhibit routes on Pages).
- **Pixel Streaming:** the iframe can point at a Pixel Streaming frontend URL instead of static `index.html`; if you do that, change `gallerySrc` in `src/components/UnrealHome.tsx` (or host the frontend under `public/gallery/`). External links from a Pixel Streaming page need the same JS bridge or an overlay.
- **File size:** GitHub Pages allows large sites, but keep the web build under GitHub Pages' soft limits and avoid committing debug symbols or multi-GB `.pak`/`.wasm` files. Use the Shipping / compressed build.
- **Base path:** build/serve all Unreal assets relative to `/atelier-gallery/gallery/`; absolute `/Content/...` references will 404 on the project site.

## Verification before merging to `main`

1. `public/gallery/index.html` opens locally at `/gallery/index.html` with no console errors or failed requests.
2. In the Unreal scene, walk within 1.6 m of each of the six paintings or click it → the correct `/architectures/<slug>/` page opens (see the mapping in `unreal_handover/artwork_manifest.json`).
3. Root `/` shows the full-bleed iframe + minimal top chrome; `Catalogue ↗` resolves to `/catalogue/`; the catalogue and all six exhibit pages still load with their 3D scenes.
4. Mobile 390×844 and desktop 1440×1000: no horizontal overflow; pointer lock / click-to-enter works; `prefers-reduced-motion` respected where practical.
5. `NEXT_PUBLIC_BASE_PATH=/atelier-gallery npm run build` succeeds and `out/gallery/index.html`, `out/catalogue/index.html`, `out/architectures/<slug>/index.html` all exist.
