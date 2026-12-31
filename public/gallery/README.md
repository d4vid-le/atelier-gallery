# `public/gallery/` — Unreal museum drop zone

The walkable Unreal Engine 5.9 museum (Wasm + WebGPU) is **not committed** to git — its
Shipping stage is ~228 MB. Instead it ships as a GitHub Release asset and the Pages
workflow unpacks it here before `next build`, so the export lands at
`out/gallery/index.html` and the live URL is:

```
https://d4vid-le.github.io/atelier-gallery/gallery/index.html
```

Everything in this folder other than this README is ignored by git (see `.gitignore`).

## How the museum fits the site

| URL | What it is |
| --- | --- |
| `/atelier-gallery/` | The museum gate (`src/components/MuseumHandoff.tsx`). As soon as the page can, it hands the visitor to `/gallery/index.html` — a **top-level** navigation, not an iframe. |
| `/atelier-gallery/gallery/index.html` | The Unreal museum. Walk with `W A S D`; **hold the scroll-wheel button (or right / left) and drag** to look around (free cursor, no pointer lock). Aim at a painting and click / press `E`, or stand close, keep looking and stand still, to open its exhibit. `?at=<slug>` lands in front of that plate; Back / **← Museum** (`/?at=<slug>`) and reloads resume the visitor's spot and view (kept in `sessionStorage`). `H` re-shows the controls, `M` mutes. |
| `/atelier-gallery/architectures/<slug>/` | The six existing exhibits. Each has **← Museum** (back to `/`, which re-enters the museum) and **Catalogue**. Browser Back also returns to the museum. |
| `/atelier-gallery/catalogue/` | The catalogue of plates (`CatalogueHome`), with links into the museum and every exhibit. |

If `public/gallery/index.html` is missing (fresh clone, local `npm run dev`), `/` falls
back to the catalogue. `/catalogue/` always works.

### Why a top-level handoff, not an iframe

The Wasm build uses wasm64 threads, which need a cross-origin isolated page
(`COOP: same-origin` + `COEP: require-corp`) and SharedArrayBuffer. GitHub Pages cannot
set response headers and a cross-origin isolated iframe cannot be achieved there. The
UE 5.9 stage solves this itself: `bInjectIsolationHeaders=True` makes its service
worker (`sw.js`) inject the isolation headers — but only when the gallery page **is the
top-level document**. That is why `/` redirects instead of embedding the canvas.

Inside the page, `AAtelierArtworkActor::OpenExhibit` fades to black (`AAtelierPlayerController::BeginExhibitTransition`)
and then `NavigateToExhibit` calls `window.top.location.assign(link_path)` with the manifest's
`/atelier-gallery/architectures/<slug>/` path, so exhibit pages open in the same tab and Back returns
to the museum (a cached restart takes ~3 s) at the spot where the visitor stood. The stage's loading /
click-to-play cover is styled by the project's page-template override
(`atelier/Build/Wasm/Template/index.html` in the UE project; UAT prefers it over the engine template).

## Publishing a new museum stage

The UE project lives outside this repo at
`Unreal Project/atelier-gallery/atelier/atelier.uproject` (see
`atelier-gallery-ue/unreal_handover/README.md`). Build the Shipping stage:

```bash
export WASM_EMSDK_ROOT=/Users/dblab/Development/Operations/unreal-engine/wasm-sdk/emsdk
RunUAT.sh BuildCookRun -project=<atelier.uproject> -platform=Wasm -clientconfig=Shipping \
  -build -cook -stage -pak -iostore -package -archive -archivedirectory=<out> \
  -map=/Game/Atelier/Maps/L_Museum -unattended -utf8output \
  -AdditionalCookerOptions="-unattended -nopause -nosplash -nullrhi"
python3 UE_5.9/Engine/Platforms/Wasm/Build/Tools/deploy/check_stage.py <out>/Wasm
```

Zip the *contents* of `<out>/Wasm` (so `index.html` is at the zip root), then publish a
release and point the workflow's `MUSEUM_STAGE_TAG` at it:

```bash
(cd <out>/Wasm && zip -q -r -9 atelier-museum-stage.zip .)
gh release create museum-stage-v1 atelier-museum-stage.zip \
  --title "Unreal museum stage v1 (Shipping)" \
  --notes "Wasm + WebGPU Shipping stage for /gallery/"
```

The deploy workflow (`.github/workflows/deploy.yml`) runs:

```bash
gh release download "$MUSEUM_STAGE_TAG" --pattern atelier-museum-stage.zip --dir "$RUNNER_TEMP/museum-stage"
mkdir -p public/gallery
unzip -q "$RUNNER_TEMP/museum-stage.zip" -d public/gallery
test -f public/gallery/index.html
```

Bump `MUSEUM_STAGE_TAG` in the workflow (or re-use the tag with
`gh release upload <tag> atelier-museum-stage.zip --clobber`) to ship a new build.

## Hosting notes

- **Top-level only.** Opening `/gallery/index.html` inside an iframe or from `file://`
  will not become cross-origin isolated and the game will not start.
- **`.br` files.** GitHub Pages does not serve `Content-Encoding: br`, so the loader
  downloads the uncompressed `.wasm` (Pages may compress it in transit). The `.br`
  siblings in the stage are harmless and help on hosts that do support Brotli.
- **Base path.** Assets in the stage are relative; the exhibit URLs baked into the map
  (`AAtelierArtworkActor::LinkPath`) are `/atelier-gallery/architectures/<slug>/`,
  matching `NEXT_PUBLIC_BASE_PATH=/atelier-gallery`. Rebuilding for a different base
  path means updating `LinkPath` in `ApplyLayout`.
- **Local preview of the full site.** Build with a stage in `public/gallery`, then serve
  the exported `out/` at `/atelier-gallery/` with
  `UE_5.9/Engine/Platforms/Wasm/Build/Tools/web/serve.py --root <dir> --port 8951`
  (it adds COOP/COEP and `.br` support, like a host that supports them).

## Verification before merging to `main`

1. `NEXT_PUBLIC_BASE_PATH=/atelier-gallery npm run build` succeeds with and without a
   stage in `public/gallery`; `out/index.html`, `out/catalogue/index.html`,
   `out/architectures/<slug>/index.html` and (with a stage) `out/gallery/index.html` exist.
2. On the served export: `/atelier-gallery/` lands on `/atelier-gallery/gallery/index.html`;
   the museum boots to the Narthex; walking up to a painting or aiming + clicking opens
   the right `/architectures/<slug>/`; Back returns to the museum; the exhibit's
   **← Museum** link does too; **Catalogue** opens `/catalogue/`.
3. `check_stage.py` passes the release scan and `webrun.py run --stage <out>/Wasm --fixture boot`
   passes (`webgpu_errors: 0`).
