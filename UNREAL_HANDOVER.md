# UNREAL HOME — handover for the walkable gallery

This branch (`unreal-home`) prepares the static site for the moment the Unreal Engine web build replaces the catalogue homepage. It does **not** ship the Unreal build; until `public/gallery/index.html` exists, the root page stays on the catalogue fallback and the live site keeps working.

## What is already wired

- `src/app/page.tsx` checks at build time for `public/gallery/index.html`.
  - Missing → renders `<CatalogueHome />` (the original catalogue landing page, untouched content).
  - Present → renders `<UnrealHome />` (full-viewport iframe of `/gallery/index.html` + Atelier wordmark + **Catalogue ↗** link).
- `src/app/catalogue/page.tsx` — the catalogue is preserved at `/catalogue/`; its header anchors point to `/catalogue/#collection` and `/catalogue/#method`; hero CTA links updated in `src/components/CatalogueHome.tsx` style.
- `src/components/UnrealHome.tsx` + `src/styles/unreal-home.css` — client shell: iframe with `allow="fullscreen; autoplay; gamepad; pointer-lock; xr-spatial-tracking"`, loading veil, 9-second slow-load notice with catalogue link, minimal top chrome, no horizontal overflow.
- `public/gallery/README.md` — drop-zone instructions for the Unreal web export and JS bridge.

All exhibit routes stay at `/atelier-gallery/architectures/<slug>/` (unchanged); `/catalogue/` is additive.

## What the next agent adds when Unreal is ready

1. Export the Unreal web build (Shipping, relative asset paths). Copy the build contents into `public/gallery/` so `public/gallery/index.html` exists with its `_next`-independent assets. See `public/gallery/README.md` for the GitHub Pages base-path/COOP-COEP caveats.
2. In the Unreal scene, place six clickable/walk-up actors from `unreal_handover/artwork_manifest.json` (3D workspace). Each actor opens its `link_url` or JS-bridged `link_relative`:

   | Plate | Title | Destination |
   |---|---|---|
   | 01 | Qwen 4 35B-A3B — *The Hybrid Column* | `/atelier-gallery/architectures/qwen4-35b-a3b/` |
   | 02 | DeepSeek V4.1 Flash 1214 — *The Causal Bridge* | `/atelier-gallery/architectures/deepseek-v41-flash-1214/` |
   | 03 | GLM-5.4 — *The Returning Spine* | `/atelier-gallery/architectures/glm-5.4/` |
   | 04 | JEPA I-JEPA → LeJEPA — *The Twin Branch* | `/atelier-gallery/architectures/jepa/` |
   | 05 | LeWM LeWorldModel — *The Latent Orrery* | `/atelier-gallery/architectures/lewm/` |
   | 06 | Muse Glimmer 1.5 · 30B — *The Sliding Spire* | `/atelier-gallery/architectures/muse-glimmer-1-5/` |

3. Browser-bridge fallback: if Unreal's canvas cannot open URLs directly, add to `public/gallery/index.html`:

   ```js
   window.addEventListener("message", (event) => {
     if (event.origin !== window.location.origin) return;
     const data = event.data;
     if (data && data.type === "atelier-open" && typeof data.url === "string") {
       // Allow only stable exhibit routes under the site base path.
       if (data.url.startsWith("/atelier-gallery/architectures/")) {
         window.location.assign(data.url);
       }
     }
   });
   ```

   and have Unreal call the matching JS bridge / `postMessage`. For new-tab behavior, use `window.open(data.url, "_blank", "noopener")`.

4. Build and verify:

   ```bash
   NEXT_PUBLIC_BASE_PATH=/atelier-gallery npm run build
   ```

   Check `out/index.html` renders `unreal-home__frame` pointing to `/atelier-gallery/gallery/index.html`; `/catalogue/` still exists; `/architectures/<slug>/` pages untouched. Then run the checklist in `public/gallery/README.md` and merge this branch to `main` (push to `main` triggers GitHub Pages deployment).

## Notes

- Root `/` only switches when the Unreal web export is actually present. A partial or dummy `index.html` would switch the homepage, so do not merge a dummy file to `main`.
- Threaded Unreal WASM builds need COOP/COEP headers GitHub Pages cannot set; export non-threaded, use a header-capable host for the Unreal build, or use a Pixel Streaming frontend (point `gallerySrc` in `UnrealHome.tsx` at it).
- When Unreal is loaded in the iframe, the **Catalogue ↗** link and wordmark remain available outside the iframe; painting links should navigate the top window (same tab) or open a new tab explicitly.
- This branch was tested with `npx tsc --noEmit`, `npm run lint`, and `NEXT_PUBLIC_BASE_PATH=/atelier-gallery npm run build` in both states (fallback without `public/gallery/index.html`, and UnrealHome with a dummy `index.html` that was removed afterwards).
