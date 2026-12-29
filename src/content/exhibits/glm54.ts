import { getExhibit } from "../gallery";
import type { ExhibitContent } from "../types";

const exhibit = getExhibit("glm-5.4");

if (!exhibit) {
  throw new Error("GLM-5.4 exhibit metadata is missing.");
}

const loop = { color: "#a79bff", label: "Loop core · shared layers" };
const loopPass2 = { color: "#b8c8ff", label: "Pass 2 · ghost traversal · no indexer" };
const attention = { color: "#7fe3dc", label: "DSA attention & vision" };
const indexer = { color: "#ff8b78", label: "Indexer · top-k selection" };
const experts = { color: "#f0b36a", label: "Routed experts" };
const residual = { color: "#ece7dc", label: "Residual stream / token" };
const speculation = { color: "#ff9dbf", label: "MTP drafter" };
const dense = { color: "#c2beb3", label: "Dense MLP · layers 1–3" };

export const glm54: ExhibitContent = {
  exhibit,
  chapters: [
    {
      id: "overview",
      kicker: "The whole object",
      title: "One spine, folded once",
      body: "GLM-5.4 is a 754-billion-parameter multimodal mixture-of-experts model that does something no earlier GLM flagship did: it takes the middle twenty-eight layers of its seventy-eight-layer spine and runs them twice. Twenty-six prelude layers read the input. The loop core refines it for two passes. Twenty-four coda layers write the answer. A compact 24-layer vision tower feeds the base; a one-layer MTP head hangs off the crown.",
      detail:
        "78 physical layers → 106 executed layer calls (26 + 28 × 2 + 24) · 754B checkpoint · 1M context · 256 routed experts, top-8",
      legend: [loop, attention, indexer, experts, residual, speculation],
    },
    {
      id: "token",
      probe: "token",
      kicker: "Token pulse · scrubbable",
      title: "Follow one token through 106 passes",
      body: "Scrub the pulse. Only the layer the token is passing through wakes up: its attention ring, its indexer (or the shared top-k it borrows), and eight of 256 routed experts plus the shared expert. Everything else on the sculpture stays cold. Watch it climb the prelude, ride the violet return arc down to the β₁ valve at the foot of the loop, climb the same 28 layers again as a dimmer ghost with no indexer, then exit through the β₂ valve into the coda.",
      detail:
        "Execution order · Prelude L1–26 → Loop pass 1 L27–54 → Damp gate 1 (β₁) → Loop pass 2 L27–54 → Damp gate 2 (β₂) → Coda L55–78 · 106 calls from 78 physical layers",
      legend: [
        { color: "#ffc276", label: "8 routed experts + 1 shared · active" },
        loop,
        loopPass2,
        indexer,
      ],
    },
    {
      id: "loop",
      kicker: "Loop Transformer",
      title: "Twenty-eight layers, used twice",
      body: "The loop is weight sharing, not a copy. Pass 1 and pass 2 run the identical 28 layers, L27–54: two strands through the same 28 coils. The return arc leaves the top coil with pass 1's output h₁ and plugs into Damp gate 1, a σ-gated β₁ valve on the loop's foot. It blends h₁ with the incoming residual: x₁ = x₀ + β₁(h₁ − x₀). After pass 2, Damp gate 2 does it again at the top seam: x₂ = x₁ + β₂(h₂ − x₁). Pass 2 runs ghosted and reuses pass 1's cache instead of waking the rose indexers. Z.ai built this by continued training from GLM-5, not from scratch.",
      detail:
        "26 prelude + 28 shared layers × 2 passes + 24 coda = 106 executed layers · weights of L27–54 stored once · gate: x ← x + β(h − x), β from RMSNorm → Linear → σ · pass 2 runs no indexer",
      legend: [loop, loopPass2, residual, indexer],
    },
    {
      id: "kv",
      probe: "context",
      kicker: "Hybrid KV cache",
      title: "The second loop borrows its memory",
      body: "A second pass does not need a second full KV cache. Pass 1 writes a per-layer KV latent and its top-2048 indices into the cache crystal on the base; pass 2 draws from it along the cyan conduit that feeds the loop's fixed 128-token sliding window, with no indexer of its own. Drag the context slider: the main KV rail grows linearly with tokens — 576 values per token per layer in BF16, about 90 KB per token, or 94 GB at one million tokens — while the pass-2 window ring at the foot of the loop stays exactly the same size.",
      detail:
        "Main KV: 576 values × 78 layers × 2 B = 89.9 KB/token (BF16) → 94.2 GB at 1M · Pass-2 SWA: 128 tokens × 28 layers × 576 × 2 B = 4.13 MB per sequence, constant · serving engines use FP8 / NVFP4 caches to cut this further",
      legend: [
        attention,
        loop,
        indexer,
        { color: "#7d86b4", label: "Cached / reused state" },
      ],
    },
    {
      id: "experts",
      kicker: "Mixture of experts",
      title: "256 experts. Eight wake up.",
      body: "The first three layers are dense — no expert crown. Every layer after them, all seventy-five, ends in a sparse MoE block: 256 routed experts and one shared expert, of which the router wakes eight routed plus the shared one for each token. That is where most of the 754B stored parameters live, and why the active count stays small. The remaining experts sit cold until a token's router asks for them.",
      detail:
        "Dense MLP: L1–3 (intermediate 12,288) · MoE: L4–78 (75 layers) · 256 routed + 1 shared expert · top-8 routed · sigmoid scoring + noaux_tc · expert intermediate 2,048 · routed scale 2.5",
      legend: [
        experts,
        { color: "#ffd29a", label: "Shared expert · always on" },
        dense,
        attention,
      ],
    },
    {
      id: "indexers",
      kicker: "DSA sparse attention",
      title: "One indexer, three borrowers",
      body: "Every layer uses DSA, sparse attention over the keys an indexer selects. But only twenty-one of the 78 layers own an indexer — L1, L2, L3, then every fourth layer through L75 — and only those coils carry a rose orbit in the sculpture. Each owned indexer picks the top 2,048 keys for itself and the next three layers; those borrowers carry no ring of their own, only a tap on the same rose bus. In the loop, pass 2 runs no indexer at all and reuses pass 1's top-k. Indexing cost vanishes on the second pass.",
      detail:
        "21 full indexers: L1, 2, 3, 7, 11, 15, 19, 23 · L27, 31, 35, 39, 43, 47, 51 · L55, 59, 63, 67, 71, 75 · 57 shared-indexer layers reuse top-k (each group: 1 owner + 3 borrowers; L1 and L2 own alone) · Top-2048 · 32 indexer heads × 128 · MLA: 64 Q / 64 KV heads, qk dim 256, kv rank 512",
      legend: [indexer, attention, loop],
    },
    {
      id: "sidecars",
      kicker: "Off the spine",
      title: "A small eye and a heavy ghost",
      body: "Two very different kinds of weight sit beside the main spine. At the base, a 24-layer vision transformer reads images at 448 pixels with 14-pixel patches, merges 2 × 2 spatial patches, and projects the result into the 6,144-wide text stream. It is compact: about 0.66B parameters. At the crown, a one-layer MTP head is nearly ten billion parameters — over an order of magnitude heavier — because it carries its own expert bank. Stored mass and active cost are not the same axis.",
      detail:
        "Vision: 24 layers, width 1,024, 16 heads, patch 14, image 448, spatial merge 2, temporal patch 2, projection to 6,144 · ≈0.66B parameters · MTP: 1 layer, ≈9.95B parameters, reuses indexer top-k for its iteration",
      legend: [attention, speculation, experts, loop],
    },
    {
      id: "ledger",
      kicker: "Truth vs. number",
      title: "What is stored, what moves",
      body: "Three numbers describe three different things. Stored: the checkpoint holds 754B parameters, including vision and MTP. Per pass: a config recount puts one 78-layer pass at about 40B distinct weights, matching Z.ai's 40B active for the GLM-5 base. With the loop, 28 layers run twice, so parameter-uses per token reach about 54.5B — a compute figure, not another weight count. A third-party serving recipe quotes about 32B active; conventions differ. This plate keeps both visible instead of choosing one magic number.",
      detail:
        "Checkpoint 753,985,860,610 parameters (754B) ≈ backbone 743.4B + MTP 9.95B + vision 0.66B · ≈40B distinct weights per pass · ≈54.5B parameter-uses per token · vocab 154,880 · context 1,048,576",
      legend: [residual, experts, loop, speculation],
    },
  ],
  lead: "GLM-5.4 is an exercise in getting more depth without more weights. Its 78-layer backbone keeps 26 prelude layers, a 28-layer middle block that runs twice on shared weights, and 24 coda layers. Pass 2 of the loop doesn't re-index or re-cache the world: it borrows pass 1's sparse KV and indices and adds only a 128-token local window. A 24-layer vision tower and a one-layer MTP head sit off the spine, 0.66B and 9.95B parameters respectively.",
  formula: {
    label: "The backbone, in one line",
    segments: [
      { text: "input", tone: "plain" },
      { text: "→", tone: "op" },
      { text: "prelude · 26 layers", tone: "group-b" },
      { text: "→", tone: "op" },
      { text: "loop · 28 layers × 2", tone: "group-a" },
      { text: "→", tone: "op" },
      { text: "coda · 24 layers", tone: "group-b" },
      { text: "→", tone: "op" },
      { text: "output", tone: "plain" },
    ],
    foot: "78 physical layers, 106 executed layer calls. Two damp gates fuse the loop passes back into the residual stream. Off the spine: a 24-layer vision encoder feeds the input embedding and a one-layer MTP head hangs off the LM head.",
  },
  ideas: [
    {
      number: "01",
      title: "Depth without new weights",
      body: "The middle 28 layers are stored once and executed twice. That turns 78 physical layers into 106 layer calls. In Z.ai's controlled 30B iso-parameter test, the looped version gained most on math, science and long-context tasks while spending 10–14% fewer visible thinking tokens.",
    },
    {
      number: "02",
      title: "A borrowed cache",
      body: "Pass 2 reuses pass 1's top-2048 sparse KV and index choices, adding only a 128-token local sliding window per layer. The extra loop cache is 4.13 MB per sequence, whatever the context length; the main KV cache still grows with context at 89.9 KB per token in BF16.",
    },
    {
      number: "03",
      title: "One indexer in four",
      body: "Only 21 of 78 layers own an indexer. Most layers borrow the previous indexer's top-2048 keys, and the entire second loop reuses pass 1's selections with zero new indexing. Sparse attention becomes cheap enough to put in every layer.",
    },
  ],
  chart: {
    kind: "bars",
    index: "01",
    eyebrow: "Stored vs. active vs. compute",
    heading: "Three numbers, three different axes.",
    ariaLabel:
      "Stored parameters and active accounting: backbone 743.4 billion, MTP head 9.95 billion, vision tower 0.66 billion, active one-pass recount 40.3 billion, serving-recipe quote 32 billion, loop parameter-uses 54.5 billion.",
    segments: [
      { label: "Backbone · stored", value: "743.4B", ratio: 1, color: "#8e9ac8", meta: "100%" },
      { label: "MTP head · stored", value: "9.95B", ratio: 0.0134, color: "#ff9dbf", meta: "1.3% of backbone" },
      { label: "Vision tower · stored", value: "0.66B", ratio: 0.00089, color: "#7fe3dc", meta: "0.09% of backbone" },
      { label: "Active · one 78-layer pass (recount)", value: "~40.3B", ratio: 0.0542, color: "#ece7dc", meta: "5.4% of backbone" },
      { label: "Active · serving recipe quote", value: "~32B", ratio: 0.043, color: "#7d86b4", meta: "4.3% of backbone" },
      { label: "Parameter-uses · with loop", value: "~54.5B", ratio: 0.0733, color: "#a79bff", meta: "7.3% of backbone" },
    ],
    notes: [
      {
        label: "Stored",
        text: "753,985,860,610 parameters in the released checkpoint. Recount: language backbone ≈743.4B, MTP layer ≈9.95B, vision encoder ≈0.66B. Bars are drawn to scale against the 743.4B backbone.",
      },
      {
        label: "Active conventions",
        text: "One 78-layer pass uses ≈40.3B distinct weights (config recount, in line with Z.ai's 40B active for GLM-5). Running L27–54 twice brings parameter-uses per token to ≈54.5B. vLLM's serving recipe quotes ~32B active, and Z.ai's GLM-5.4 docs say “750B scale.” These are accounting conventions, not speed measurements.",
      },
    ],
  },
  specs: [
    { label: "Model", value: "GLM-5.4" },
    { label: "Maker", value: "Z.ai (Zhipu AI)" },
    {
      label: "Released",
      value: "23 November 2026",
      note: "Open weights followed on 23 December 2026",
    },
    {
      label: "Weights license",
      value: "GLM-5.4 License",
      note: "MIT-style grant; security review required for >$1B model-as-a-service operators",
    },
    {
      label: "Backbone",
      value: "≈743.4B · 78 physical layers",
      note: "26 prelude + 28 loop + 24 coda",
    },
    {
      label: "Loop",
      value: "28 layers × 2 passes",
      note: "106 executed layer calls from 78 physical layers",
    },
    {
      label: "Active accounting",
      value: "~40B / pass · ~54.5B uses",
      note: "Serving recipe (vLLM) quotes ~32B active; conventions differ",
    },
    {
      label: "Width",
      value: "6,144",
      note: "Vocab 154,880 · untied embeddings · context 1,048,576",
    },
    {
      label: "Attention",
      value: "DSA sparse attention",
      note: "Top-2048 selected keys · 32 indexer heads × 128 · 21 own indexers, 57 shared",
    },
    {
      label: "MLA shape",
      value: "64 Q / 64 KV heads",
      note: "qk head dim 256 (192 nope + 64 rope) · v dim 256 · kv rank 512 · q rank 2,048",
    },
    {
      label: "MoE",
      value: "256 routed + 1 shared",
      note: "75 MoE layers (L4–78) + 3 dense layers · top-8 routed · expert dim 2,048 · sigmoid + noaux_tc · routed scale 2.5",
    },
    {
      label: "Loop gates",
      value: "2 damp gates",
      note: "x ← x + β(h − x); β = σ(RMSNorm → Linear) · separate per-pass parameters",
    },
    {
      label: "Main KV cache",
      value: "89.9 KB / token (BF16)",
      note: "576 values × 78 layers × 2 B · ≈94.2 GB at 1M tokens · FP8/NVFP4 used in serving",
    },
    {
      label: "Loop-2 extra cache",
      value: "128-token window",
      note: "128 × 28 layers × 576 × 2 B = 4.13 MB per sequence · constant with context",
    },
    {
      label: "Vision encoder",
      value: "24 layers · ≈0.66B",
      note: "Width 1,024 · 16 heads · patch 14 · image 448 · spatial merge 2 · temporal patch 2 · projects to 6,144",
    },
    {
      label: "MTP head",
      value: "1 layer · ≈9.95B",
      note: "Shares indexer top-k across its iteration (index_share_for_mtp_iteration)",
    },
    {
      label: "Training",
      value: "Continued from GLM-5",
      note: "GLM-5 base: 744B params, 40B active, 28.5T tokens · GLM-5.4 loop validated on 1B / 4B / 30B / 750B",
    },
    {
      label: "Serving",
      value: "1M context · 128K output",
      note: "Recommended temp 1.0, top_p 0.95, reasoning_effort max",
    },
  ],
  sources: [
    {
      label: "GLM-5.4 — Z.AI Developer Documentation",
      href: "https://docs.z.ai/guides/llm/glm-5.4",
      note: "Z.ai · loop architecture, damp gates, hybrid KV, index reuse, context",
    },
    {
      label: "GLM-5.4: Toward Generalized Coding with Our First Loop Transformer",
      href: "https://z.ai/blog/glm-5.4",
      note: "Z.ai · launch post, 23 November 2026",
    },
    {
      label: "zai-org/GLM-5.4 model card & config.json",
      href: "https://huggingface.co/zai-org/GLM-5.4",
      note: "Z.ai · open weights, 23 December 2026 · layer layout, indexers, experts, vision, MTP · config used for the layer table",
    },
    {
      label: "GLM-5: from Vibe Coding to Agentic Engineering",
      href: "https://arxiv.org/abs/2602.15763",
      note: "GLM-5 Team · base architecture: DSA, MLA, MTP, 744B / 40B active",
    },
    {
      label: "GLM-5.4 on vLLM — recipe overview",
      href: "https://recipes.vllm.ai/zai-org/GLM-5.4",
      note: "vLLM · 754B params, ~32B active quote, 26 / 28×2 / 24 layers, top-2048 DSA",
    },
    {
      label: "GLM-5.4's Open Weights, Recounted: 40B Parameters per Pass, 54.5B of Compute per Token",
      href: "https://medium.com/@blueblud/glm-5-4s-open-weights-recounted-40b-parameters-per-pass-54-5b-of-compute-per-token-bb1d521e50bc",
      note: "AI, Actually · parameter recount: ≈743.4B backbone, ≈9.95B MTP, ≈0.66B vision, ≈40.3B per pass, ≈54.5B uses/token, KV arithmetic",
    },
    {
      label: "GLM-5.4 License",
      href: "https://huggingface.co/zai-org/GLM-5.4/blob/main/LICENSE",
      note: "Z.AI · MIT-style weights license with model-as-a-service review clause",
    },
  ],
  disclaimer:
    "Sources accessed 29 December 2026. Sculptural proportions are interpretive; counts and mechanisms follow the docs, config, technical report and parameter recounts above. GLM-5.4 is a model by Z.ai (Zhipu AI); this is an independent, unofficial exhibit.",
  truth: {
    literal:
      "78 physical layers split 26 / 28 / 24; the same 28-layer block executed twice (106 calls), with pass 2 running no indexer and reusing pass 1's top-k and KV cache; two damp gates x ← x + β(h − x) at the seams; 21 owned indexers (L1, L2, L3, then every fourth to L75) and 57 shared-indexer layers (one owner + three borrowers; L1 and L2 own alone); top-8 of 256 routed experts plus one shared expert; 3 dense layers then 75 MoE layers; 24 vision layers; 1 MTP layer; 89.9 KB/token main KV in BF16 and a fixed 4.13 MB loop-2 window.",
    metaphor:
      "Ring spacing, crown sizes, glow, the two braided light strands (ghost strand for pass 2), the physical return arc, the iris-style β valves, the cache crystal and its conduit, the floating KV rail and sculptural scale are aids. They encode topology and relative stored size; they are not literal geometry, electrical flow, memory layout or measured runtime cost.",
  },
};
