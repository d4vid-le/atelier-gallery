# UNREAL HOME — handover for the walkable gallery

This branch (`unreal-home`) prepares the static site for the moment the Unreal Engine web build replaces the catalogue homepage. **No pull request has been opened and nothing has been merged to `main`.** Until `public/gallery/index.html` exists, the root page stays on the catalogue fallback and the live homepage is unchanged.

## What is wired on this branch

- `src/app/page.tsx` checks at build time for `public/gallery/index.html`.
  - Missing → renders `<CatalogueHome />` (original catalogue landing, content untouched).
  - Present → renders `<UnrealHome />` (full-viewport iframe of `/gallery/index.html` + Atelier wordmark + **Catalogue ↗** link).
- `src/app/catalogue/page.tsx` + `src/components/CatalogueHome.tsx` — the catalogue is preserved at `/catalogue/`; catalogue header anchors point to `/catalogue/#collection` and `/catalogue/#method`.
- `src/components/UnrealHome.tsx` + `src/styles/unreal-home.css` — client shell:
  - iframe at `withBasePath("/gallery/index.html")` with `allow="fullscreen; autoplay; gamepad; pointer-lock; xr-spatial-tracking"`;
  - loading veil + 9-second slow-load notice with catalogue link; minimal top chrome; no horizontal overflow;
  - **top-level navigation bridge** implemented as a `message` listener on `window`: requires `event.origin === window.location.origin`, `event.source === frameRef.current.contentWindow`, `data.type === "atelier-open"`, a string `data.url` starting with `/`, no `..` / backslash / control characters, same-origin resolution, pathname starting with `withBasePath("/architectures/")`, and path below that prefix matching `^[A-Za-z0-9._/-]+$` (rejects percent-encoded traversal). It then navigates the **top window** with `window.location.assign(resolved.pathname + resolved.search + resolved.hash)`.
- `public/gallery/README.md` — drop-zone and bridge contract for the Unreal web export.
- All exhibit routes remain at `/atelier-gallery/architectures/<slug>/`; `/catalogue/` is additive.

## What the next agent adds when Unreal is ready

1. Export the Unreal web build (Shipping, relative asset paths). Copy its contents into `public/gallery/` so `public/gallery/index.html` exists. See `public/gallery/README.md` for the GitHub Pages base-path and COOP/COEP caveats.
2. In the Unreal scene, place six walk-up/click actors from `unreal_handover/artwork_manifest.json` in the 3D workspace. Each painting now has its own room:

   | Plate | Painting | Room | Destination |
   |---|---|---|---|
   | 01 | Qwen 4 35B-A3B — *The Hybrid Column* | Entrance Gallery / Narthex | `/atelier-gallery/architectures/qwen4-35b-a3b/` |
   | 02 | DeepSeek V4.1 Flash 1214 — *The Causal Bridge* | Grand Rotunda (NE curved panel) | `/atelier-gallery/architectures/deepseek-v41-flash-1214/` |
   | 03 | GLM-5.4 — *The Returning Spine* | Main Painting Gallery (centre bay) | `/atelier-gallery/architectures/glm-5.4/` |
   | 04 | JEPA → LeJEPA — *The Twin Branch* | North Salon Cabinet | `/atelier-gallery/architectures/jepa/` |
   | 05 | LeWM — *The Latent Orrery* | Sculpture Court (grand east niche) | `/atelier-gallery/architectures/lewm/` |
   | 06 | Muse Glimmer 1.5 · 30B — *The Sliding Spire* | West Sculpture Loggia (grand west niche) | `/atelier-gallery/architectures/muse-glimmer-1-5/` |

3. In the Unreal web build / JS shim, send the link request to the parent window using `link_relative` from the manifest:

   ```js
   window.parent.postMessage(
     { type: "atelier-open", url: "/atelier-gallery/architectures/<slug>/" }, // withBasePath prefix
     window.location.origin,
   );
   ```

   `UnrealHome.tsx` validates and performs the top-window navigation. Do **not** call `window.location.assign` inside the iframe and do not hard-code `/atelier-gallery/...` when `NEXT_PUBLIC_BASE_PATH` is empty — use the same `withBasePath("/architectures/")` prefix. No handler is needed in `public/gallery/index.html`. If a separate Pixel Streaming frontend hosts the canvas, add the same validated top-level listener to that frontend's top page.

   Same-tab navigation is the contract (`link_target = _self`): the exhibit page replaces the gallery view in the top window; browser Back returns to the gallery. If a new tab is preferred, open it explicitly from the top-level listener.

4. Build and verify:

   ```bash
   npx tsc --noEmit
   npm run lint
   NEXT_PUBLIC_BASE_PATH=/atelier-gallery npm run build
   ```

   Check `out/index.html` renders `unreal-home__frame` pointing to `/atelier-gallery/gallery/index.html`; `/catalogue/` exists; `/architectures/<slug>/` pages are unchanged. Then run the checklist in `public/gallery/README.md`, open a pull request from `unreal-home` (none opened yet), and merge to `main` only after all six walk-up/click links are verified on the real Unreal web build. Pushing to `main` triggers GitHub Pages deployment.

## Notes

- Root `/` only switches when the Unreal web export is actually present. Do not merge a dummy or partial `index.html` to `main`.
- Threaded Unreal WASM builds need COOP/COEP headers GitHub Pages cannot set; export non-threaded, use a header-capable host for the Unreal build, or use a Pixel Streaming frontend (change `gallerySrc` in `UnrealHome.tsx`).
- The **Catalogue ↗** link and wordmark stay outside the iframe as a fallback path.
- Branch verification: `tsc`, `lint`, and `NEXT_PUBLIC_BASE_PATH=/atelier-gallery npm run build` were run in both states (fallback without `public/gallery/index.html`, and UnrealHome with a dummy `index.html` that was removed afterwards). The two-state build passed; listener behavior in a real Unreal browser build still needs the next agent's end-to-end test.
