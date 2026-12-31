# Atelier Gallery

**Machine architectures, made visible.**

Atelier Gallery is an independent, growing collection of AI architectures rebuilt as three-dimensional objects you can turn over, open and read. Each exhibit pairs a real-time 3D sculpture with a guided tour, technical notes, parameter maps and primary sources.

**Live:** https://d4vid-le.github.io/atelier-gallery/

On view:

- **Plate 01 — Qwen 4 35B-A3B** · *The Hybrid Column* · Alibaba Qwen, 4 December 2026
- **Plate 02 — DeepSeek V4.1 Flash 1214** · *The Causal Bridge* · DeepSeek, 14 December 2026
- **Plate 03 — GLM-5.4** · *The Returning Spine* · Z.ai (Zhipu AI), 23 November 2026
- **Plate 04 — JEPA (I-JEPA → LeJEPA)** · *The Twin Branch* · Assran et al. · Balestriero & LeCun, 2023–2025
- **Plate 05 — LeWM (LeWorldModel)** · *The Latent Orrery* · Maes, Le Lidec et al., 13 March 2026
- **Plate 06 — Muse Glimmer 1.5** · *The Sliding Spire* · Meta Superintelligence Labs, 18 December 2026
- **Plate 07 — Gemini Carbon** · *Unrecovered Weight* · missing frame (Google DeepMind, 2026) — the empty gilded frame hangs in the Rotunda’s north-east bay
- **Plate 08 — Gemini Hydrogen** · *Trace Element* · stolen frame (Google DeepMind, 2026) — the empty gilded frame hangs in the Main Painting Gallery, bay 02, two degrees crooked

Nothing is on the easel right now; the next plate will be announced here.

> **The empty frames (Plates 07 & 08).** On 24–25 December 2026 a hacker stole copies of code from two Gemini models, Gemini 4 Carbon and Gemini 4 Hydrogen, from a Google cloud testing environment. The gallery’s answer is a fiction in the spirit of the Isabella Stewart Gardner Museum’s five empty frames: two gilded frames — the same moulding and engraved brass plaques as the six hung plates, with no print, mat or glass — hang empty in the walkable museum, the brass wall lamps above them switched on so they light only bare plaster. **Gemini Carbon — “Unrecovered Weight”** (missing) hangs in the Rotunda’s north-east bay on the alabaster wall; **Gemini Hydrogen — “Trace Element”** (stolen) hangs on the lavender wall of the Main Painting Gallery, bay 02, tilted two degrees as if rushed off the wall. Each opens a page with its plaque note and the redacted incident report (`Press E` in the page or in the museum). The frames are the gallery’s own fiction; the December 2026 theft is on the record (sources on the pages).

> The home page (`/`) is the **walkable museum**: a real-time Unreal Engine 5.9 build (Wasm + WebGPU) that hands off top-level to `/gallery/index.html`. The six exhibit pages are its destinations, and the catalogue stays at [`/catalogue/`](https://d4vid-le.github.io/atelier-gallery/catalogue/). See [The walkable museum](#the-walkable-museum) below and [`HANDOVER.md`](HANDOVER.md) for the full project state and architecture notes.

## The walkable museum

`/` is a small gate (`MuseumHandoff`) that navigates the same tab to `/gallery/index.html` — a Shipping Unreal Engine 5.9 build of the Atelier museum (Blender → Unreal, wasm64 + threads + WebGPU, two cooked mobile renderer tiers, no plugin or streamed rendering). It has to be the **top-level** document: the stage's service worker injects the cross-origin isolation headers (`COOP`/`COEP`) the threaded Wasm build needs, which cannot be done inside an iframe on GitHub Pages.

**Getting around.** `W A S D` (or arrows) walk. **Hold the scroll-wheel button — or the right or left button — and drag to look around** (the Blender / Unreal viewport habit): the cursor stays free (no pointer lock), bare mouse movement never turns the view, and a left click that travels under 5 px opens rather than turns. Dragging is tied to the window — 288° per screen width (0.2°/px at 1440×900) — and eased onto the camera; `Config/DefaultInput.ini` sets the `Mouse2D` axis sensitivity to 1.0, because the engine default of 0.07 was silently scaling every look to 7 % (the old pointer-lock look really moved 0.007°/px). The centre reticle focuses a painting (white dot → gold ring) and names its wall label: room plus one lineage line (GLM borrows DeepSeek's sparse attention; DeepSeek helped build the museum). Aim at a painting and **click** (or press `E`) to step into its exhibit; or **stand still inside its floor zone and keep looking** — a gold arc draws around the reticle for ~1.25 s and opens it. Either way the view fades to black through an "Entering the exhibit" card and opens the existing `/architectures/<slug>/` page in the same tab. **Coming back** — Browser Back, **← Museum** on the exhibit page (`/?at=<slug>`), or a reload — fades in **at the spot where you stood**, still facing the plate you left, with no welcome card and no prompt flash; walking refreshes that spot every half second. Crossing into a room shows its name for a few seconds (Narthex, Rotunda, Main Painting Gallery, North Salon Cabinet, Sculpture Court, West Sculpture Loggia). Footsteps on marble, a soft focus tick, a low swell into the fade and a room tone are synthesised; `H` re-shows the controls card and `M` mutes.

The museum's own UI is glass: frosted in-game cards for the controls card, the wall-label prompt, the room title card and the transition card, with a gold hold-look arc around the reticle; a glass loading / click-to-play cover with no start-up checklist (a project override of the UE Wasm page template at `Unreal Project/atelier-gallery/atelier/Build/Wasm/Template/index.html`; `#steps` hidden, leaving the title, bar and status line); and `/`, which is a pass-through redirect to the stage (paints no screen of its own — the stage cover is the one loading screen; forwards `?at=<slug>`), with the glass gate card shown only when the browser has no WebGPU (then it points at the catalogue).

**Hang (two courts, two rooms):**

| Room | Work |
| --- | --- |
| Main Painting Gallery (purple) | **Qwen 4 35B-A3B** — west bay 03 · **Muse Glimmer 1.5** — east bay 03 |
| North Salon Cabinet (red) | **GLM-5.4** — north bay 02 |
| Sculpture Court (large court) | **DeepSeek V4.1 Flash 1214** — grand east niche |
| West Sculpture Loggia (second court) | **LeWM** — grand west niche · **JEPA** — north side niche 02 |
| Rotunda and Narthex | empty architecture and light; PlayerStart is in the Narthex facing the Rotunda |

**Not in git.** The Shipping stage is about 228 MB, so it lives as the GitHub Release asset `atelier-museum-stage-v1` (`atelier-museum-stage.zip`). The Pages workflow downloads and unpacks it into `public/gallery/` before `next build`. Without it (fresh clone, `npm run dev`), `/` simply falls back to the catalogue and `/catalogue/`, `/architectures/<slug>/` still work. See [`public/gallery/README.md`](public/gallery/README.md) for the stage contract, local preview and how to publish a new build from the UE project.

**Requirements.** A desktop browser with WebGPU (current Chrome, Edge or Safari 26+) and cross-origin isolation enabled by the gallery's service worker. On other browsers the catalogue holds every plate as a page.

## Brand, icons & share cards

- **Mark:** ink tile, bone chevron "A", lilac dot (`#a79bff`). Shipped as `public/favicon.ico` (16/32/48 px, with a bolder cut for the two smallest sizes), `public/icon.svg`, `public/icon-192.png`, `public/icon-512.png`, `public/icon-maskable-512.png` and the iOS touch icon `public/apple-touch-icon.png`. The walkable museum stage (`/gallery/`) carries the same favicon, SVG icon and 192 px icon from its own page template, so the browser tab stays branded while you walk.
- **Share cards (1200×630 JPEG):** `public/og/atelier-gallery.jpg` for the home page, catalogue and fallback; `public/og/exhibit-<slug>.jpg` per plate (poster, plate number, sculpture, lineage note, exhibit accent) wired into each exhibit's Open Graph and Twitter metadata with `summary_large_image`.
- **Metadata routes:** `src/app/manifest.ts` (standalone web app manifest with maskable icon and a Catalogue shortcut), `robots.ts`, `sitemap.ts`, and per-page canonical URLs. Every URL is built from `NEXT_PUBLIC_BASE_PATH`; the origin defaults to `https://d4vid-le.github.io` and can be overridden with `NEXT_PUBLIC_SITE_URL` (`src/lib/site.ts`).

## Run it

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

```bash
npm run build   # static export to ./out
npm run lint
npx tsc --noEmit
```

The site builds as a fully static export and can be hosted on any static file host.

### GitHub Pages

Pushes to `main` deploy automatically through [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) to GitHub Pages (Pages source: GitHub Actions; live at <https://d4vid-le.github.io/atelier-gallery/>). The workflow fetches the Unreal museum stage from the GitHub Release tag `museum-stage-v1` (`MUSEUM_STAGE_TAG` in the workflow) with `gh release download`, unzips it into `public/gallery/` and then builds the static export, so `out/gallery/` ships next to `out/catalogue/` and the six exhibit pages.

Because a project site lives under `/<repo>/`, the workflow sets `NEXT_PUBLIC_BASE_PATH=/atelier-gallery` while building. `next.config.ts` passes that to Next's `basePath`, and `src/lib/basePath.ts` (`withBasePath`) prefixes the few raw public-file references that Next does not rewrite itself — poster images and the `/LICENSE.txt` link. To reproduce the Pages build locally:

```bash
NEXT_PUBLIC_BASE_PATH=/atelier-gallery npm run build
```

Leave the variable unset for local development and root-domain hosting.

## The exhibit experience

- **Full-bleed artwork first.** The 3D model fills the viewport edge to edge before any title or body copy.
- **A tour in eight stops.** Each exhibit has its own sculpture and sequence: Qwen 4 climbs ten turns of Gated DeltaNet, sparse attention and experts around an n-gram library; DeepSeek V4.1 splits into a causal encoder tower and a decoder tower joined by a projected KV bridge; GLM-5.4 threads a 78-layer spine whose middle 28 layers carry two braided strands joined by a return arc and two iris β valves; **JEPA** is a tall Y — two views feed a live cyan context encoder and its slate EMA ghost, the violet predictor bridges them, and prediction and target meet at a diamond inside a Gaussian lens whose rose slices are SIGReg; **LeWM** is a horizontal orrery — filmstrip → encoder spring → Gaussian globe → violet predictor gimbal → a fan of imagined futures, with the slate EMA ghost (kept as the classical JEPA branch) feeding the loss-joint diamond from the other side; **Muse Glimmer 1.5** is a 13-floor spire of 52 rings in a 3:1 rhythm — three cyan sliding-window coils, one pale full-attention lighthouse ring — fed by a 50-ring perception-encoder barrel, ringed by a radial KV dial whose 13 global spokes grow with context while 39 local spokes stay capped under a rose ring, with a pink DFlash-2 dart fan at the crown and a BF16-to-4-bit ingot dock at its foot.
- **Direct manipulation.** Orbit, zoom, click parts of the sculpture, or use the overlay HUD and the buttons below the artwork. Hovering a part names it in place (Qwen 4); clicking it jumps to the tour stop that explains it.
- **Scrubbable probes.** Eight probe kinds render inside the tour strip without re-rendering the canvas: GLM-5.4's token pulse across 106 executed layer calls and its KV context sweep; LeWM's SIGReg weight λ (cloud collapses when λ → 0) and CEM-iteration fan; JEPA's projection-slice sweep and λ balance dial (prediction vs. isotropy); Muse Glimmer's memory sweep (4K → 1M tokens: 13 global KV spokes grow from 13 KiB/token to 13.0 GiB, 39 local windows stay at 78 MiB) and draft-block slider (1–16 pink speculative darts, verified in parallel).
- **The collapse tug.** LeWM and JEPA loop a collapse demonstration in which the latent cloud shrinks and the target diamond drifts toward the predictor — then the slate EMA ghost flares and yanks it back. Drag λ to zero and the diamond stays collapsed.
- **One shared mechanism palette.** Colour means the same thing on every plate: violet = recurrence / predictors, cyan = attention, vision and encoders, amber = routed experts, bone = residual streams, embeddings and latent state, emerald = lookup memory, rose = indexers / selection and statistical judges (SIGReg), pink = speculative drafters and imagined futures, slate = cached or reused state — including the EMA ghost target encoder of classic JEPA. Position means execution vs. storage; sculptural scale encodes stored-parameter share, not compute.
- **Truth vs. Metaphor.** Every reading room ends its notes with a two-column statement of what is literal in the scene and what is sculptural licence.
- **Text beneath the artwork.** The guided explanation sits directly under the canvas, followed by the exhibit title, quick facts, a one-line formula, a parameter chart, specification, notes and sources.
- **Reduced motion respected.** With `prefers-reduced-motion`, camera changes snap instantly and idle rotation is disabled.

## Stack

- Next.js (App Router, static export) + React + TypeScript
- Three.js via React Three Fiber and Drei
- **Vanilla CSS** with design tokens (`src/styles/tokens.css`), no Tailwind
- Fonts self-hosted through `next/font` (Instrument Serif, Geist, Geist Mono)
- Playwright used ad hoc during development for visual checks (not a project dependency)

## Structure

```text
public/
  gallery/                           Unreal museum drop zone (stage unpacked by CI; README only in git)
  favicon.ico, icon.svg, icon-192.png, icon-512.png, icon-maskable-512.png, apple-touch-icon.png
                                     brand icon set (ink tile, bone chevron A, lilac dot)
  og/                                share cards (1200×630): atelier-gallery.jpg + exhibit-<slug>.jpg per plate
src/
  app/
    layout.tsx                       fonts + site metadata (icons, Open Graph, Twitter, theme colour, manifest)
    manifest.ts, robots.ts, sitemap.ts  web app manifest, robots.txt, sitemap.xml (static export)
    page.tsx                         home: MuseumHandoff when a gallery stage exists, else CatalogueHome
    catalogue/page.tsx               the catalogue index (all live plates + the empty frames section)
    architectures/[slug]/page.tsx    exhibit route (static params; live plates + the two stolen frames)
    not-found.tsx
  components/
    MuseumHandoff.tsx                top-level gate from / to /gallery/index.html
    CatalogueHome.tsx                catalogue landing (hero, collection, method)
    ExhibitStage.tsx                 full-bleed 3D hero + HUD + tour panel (scene switch)
    ExhibitNotes.tsx                 reading room, formula, charts, specs, sources
    StolenExhibit.tsx                Plates 07 & 08: empty-frame stage, Press E redacted report, plaque note, record
    SiteHeader.tsx / SiteFooter.tsx  shell for the catalogue index
  lib/
    basePath.ts                      NEXT_PUBLIC_BASE_PATH + withBasePath() for raw public files
    site.ts                          canonical origin, absolute URLs, share-image helpers
  content/
    gallery.ts                       live exhibits + forthcoming shelf
    exhibits/qwen4.ts                Qwen 4 content
    exhibits/deepseek41.ts           DeepSeek V4.1 Flash 1214 content
    exhibits/glm54.ts                GLM-5.4 content
    exhibits/lewm.ts                 LeWM content
    exhibits/jepa.ts                 JEPA / LeJEPA content
    exhibits/muse.ts                 Muse Glimmer 1.5 content
    exhibits/index.ts                slug → content registry
    stolen.ts                        Plates 07 & 08: Gemini Carbon / Gemini Hydrogen empty-frame content
    types.ts                         typed content model (chapters, probes, truth blocks)
  scenes/
    qwen4/                           Plate 01: The Hybrid Column
    deepseek41/                      Plate 02: The Causal Bridge
      DeepSeekCanvas.tsx             Canvas, lighting, environment, callouts
      layout.ts                      layers, modes, emphasis, cameras, callouts
      Stations.tsx                   40 CSA2 / SWA layer lenses + 384-expert crowns
      Helices.tsx                    4 braided mHC streams per tower + Sinkhorn clasps
      Bridge.tsx                     KV bridge ribbons + projection aperture
      Engram.tsx                     two Engram triptych wings + lookup beams
      Periphery.tsx                  DeepSeek-ViT prism / patch mosaic + DSpark cluster
      Base.tsx                       stepped plinth, tick ring, KV buses, candidate pool halo
      CameraRig.tsx                  camera flights + OrbitControls
    glm54/                           Plate 03: The Returning Spine
      Glm54Canvas.tsx                Canvas, lighting, environment, callouts
      layout.ts                      78-layer table, sections, token/context probes, loop demo cycle
      Base.tsx                       dais, 78 rim ticks, indexer bus network, halos
      Stations.tsx                   78 layer rings, 21 rose indexer eyes, 75 expert crowns
      Loop.tsx                       return arc, braided pass-1/pass-2 strands, iris β valves, spine + bead
      Memory.tsx                     main KV rail, cache crystal, cache feed, fixed 128-token window
      Sidecars.tsx                   24-layer vision tower + mosaic, MTP crown pod
      CameraRig.tsx                  camera flights + OrbitControls
    lewm/                            Plate 05: The Latent Orrery (LeWM)
      LeWmCanvas.tsx                 Canvas, lighting, environment, callouts
      layout.ts                      phases, probe helpers (sigreg λ, CEM), collapse tug cycle
      Base.tsx                       observatory dais, rim ticks, four arena pucks
      Encoder.tsx                    filmstrip views, 12-ring encoder mast, projection beam
      Globe.tsx                      Gaussian cloud, armillary SIGReg slices, histogram gauge
      Predictor.tsx                  six-layer predictor gimbal, action bus, latent bead
      Planning.tsx                   CEM candidate fan, chosen beam, orbs, loss-joint diamond
      TargetBranch.tsx               slate EMA ghost target encoder, stop-grad gate, target beam
      Probes.tsx                     three physical-probe needles
    jepa/                            Plate 04: The Twin Branch (JEPA)
      JepaCanvas.tsx                 Canvas, lighting, environment, callouts
      layout.ts                      Y geometry, collapse tug, slice & λ probes
      Base.tsx                       dais, 64 rim ticks (active slice marker), well glow
      InputFrames.tsx                context view + echoed target view on stands
      ContextSpring.tsx              live cyan context encoder on its own pole
      GhostSpring.tsx                slate EMA ghost spring, blurred echoes, stop-grad gate, target beam
      PredictorArms.tsx              violet predictor gimbal, prediction beam, joint diamond
      Orb.tsx                        Gaussian lens: cloud, gimbal, rose slices, active histogram
      CameraRig.tsx                  camera flights + OrbitControls
    muse/                            Plate 06: The Sliding Spire (Muse Glimmer 1.5)
      MuseCanvas.tsx                 Canvas, lighting, environment, callouts
      layout.ts                      52-layer table, KV/context math, probe helpers, cameras
      Base.tsx                       observatory dais, rim ticks, well glow
      Encoder.tsx                    50-ring ViT-G/14 barrel, two-frame mosaic tile, projector beam
      Spire.tsx                      52 rings (39 local + 13 global), token beads, rose window cage
      MemoryDial.tsx                 39 clamped local KV bars + 13 growing global spokes
      Drafter.tsx                    pink DFlash-2 pod, 16-dart block fan, verification sweep
      QuantDock.tsx                  BF16 slab stack → 4-bit crystal
      CameraRig.tsx                  camera flights + OrbitControls
  styles/
    tokens.css, base.css, gallery.css, museum-handoff.css, stage.css, exhibit.css, stolen.css
```

## Adding another exhibit

1. Add the live exhibit manifest to `src/content/gallery.ts` (slug, plate, name, suffix, sculpture, family, tags, facts, stats, accent colours, poster, scene id, tourStops, stageNote). Move its row off the forthcoming shelf.
2. Add its content in `src/content/exhibits/<id>.ts` (chapters, lead, formula, ideas, chart, specs, sources, disclaimer, **truth**) and register it in `src/content/exhibits/index.ts`. A chapter may carry `probe: "token" | "context"` if the scene reads a scrubber through `probeRef`.
3. Add the scene id to `SceneId` in `src/content/types.ts`.
4. Build a bespoke scene under `src/scenes/<id>/` exporting a client-only Canvas component with props `chapterId`, `resetSignal`, `reducedMotion`, `onSelectChapter` (and optional `probeRef`). Keep the shared mechanism palette; add a matching legend in the chapter copy and a Truth vs. Metaphor pair.
5. Import it dynamically in `src/components/ExhibitStage.tsx` and add it to the scene switch. Use `prefetch={false}` on heavy exhibit links from the index so Three.js is not prefetched onto the landing page.
6. Capture a 4:5 poster still from the actual scene (hide overlays; 1000×1250; JPEG) into `public/posters/`.
7. Run `npx tsc --noEmit`, `npm run lint`, `npm run build`.

Chart supports two shapes: `kind: "share"` (stacked whole, e.g. Qwen 4's parameter shares) and `kind: "bars"` (magnitude against a base, e.g. DeepSeek's stored vs active parameters or GLM-5.4's stored / active / compute accounting).

## Accuracy

Every claim in an exhibit is tied to primary sources linked in its reading room. The sculptures are diagrammatic: they encode topology, hierarchy and relative emphasis, not literal proportions or physical shape. Each reading room states its accounting conventions explicitly and separates what is literal from what is sculptural. Independent exhibits state that they are unofficial and attribute the model to its maker (Qwen 4 © Alibaba Qwen, Apache 2.0; DeepSeek V4.1 Flash © DeepSeek-AI, MIT; GLM-5.4 © Z.ai / Zhipu AI, GLM-5.4 License; LeWM code MIT, paper CC BY 4.0; JEPA papers under their respective arXiv licenses — LeJEPA CC BY-SA 4.0; Muse Glimmer 1.5 © Meta Superintelligence Labs, Apache 2.0).

## License

**MIT License** — see [`LICENSE`](LICENSE).

Copyright © 2026 Atelier Gallery contributors. Permission is granted under the standard MIT License (SPDX: `MIT`): use, copy, modify, merge, publish, distribute, sublicense and sell, provided the copyright and permission notice are included in all copies or substantial portions of the Software. The same text is served at `/LICENSE.txt`. Model weights, papers and other third-party material referenced by individual exhibits remain under their own licences (see Accuracy above).
