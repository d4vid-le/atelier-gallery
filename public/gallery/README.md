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

The static catalogue is always preserved at `/atelier-gallery/catalogue/` and every exhibit page stays at `/atelier-gallery/architectures/<slug>/`. The bridge validates the message origin, source frame and an allow-list under `withBasePath("/architectures/")`; see "Painting → exhibit links inside Unreal" below.

## Painting → exhibit links inside Unreal

`src/components/UnrealHome.tsx` already owns the **top-level navigation bridge**. When the visitor walks up to or clicks a painting, the Unreal canvas posts a message to its parent window:

```js
// from the Unreal web build / its JS shim (parent = the UnrealHome top window)
window.parent.postMessage(
  { type: "atelier-open", url: "/atelier-gallery/architectures/qwen4-35b-a3b/" },
  window.location.origin,
);
```

Use the manifest's `link_relative` for `url` (`/atelier-gallery/architectures/<slug>/` when `NEXT_PUBLIC_BASE_PATH=/atelier-gallery`; `/architectures/<slug>/` when the base path is empty). The top window listens for `message` and validates **all** of:

- `event.origin === window.location.origin`
- `event.source === frameRef.current.contentWindow` (only the embedded gallery frame)
- `data.type === "atelier-open"` and `data.url` is a string
- the URL resolves same-origin and its pathname starts with `withBasePath("/architectures/")`
- no `..`, backslash or control characters in the raw URL, and the path below `/architectures/` matches `^[A-Za-z0-9._/-]+$` (percent-encoded traversal is rejected)

It then calls `window.location.assign(resolved.pathname + resolved.search + resolved.hash)` in the **top window**, so the address bar, sharing and Back button behave correctly. The exhibit pages open same-tab; pressing Back returns to the gallery. No message handler is needed in `public/gallery/index.html`.

If you instead point `gallerySrc` at a separate Pixel Streaming frontend page, add the same listener (origin/source/allow-list checks, then top-level `window.location.assign`) to that frontend's top page; do not navigate the iframe itself.

Manifest fields per artwork (in `unreal_handover/artwork_manifest.json`):

- `link_url` — absolute canonical URL
- `link_relative` — same-origin path for the `atelier-open` message
- `root_location`, `root_rotation_z_rad`, `root_parents_children`
- `hotspot_center`, `hotspot_size` (`[width, depth, height]` in metres), `hotspot_world_size_xyz_m`
- `proximity_radius_m` (1.3 m), `proximity_center_height_m` (0.95 m chest height), `proximity_center_drop_m`, `proximity_center_local_cm`
- `accent_light` — name of the Blender accent light for that painting

In the Blender file the six `ART_<id>_ROOT` empties are real parents of their artwork meshes and hotspot (with `matrix_parent_inverse` preserving baked world geometry), and `link_target` is `_self` (same-tab navigation), matching the bridge.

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
