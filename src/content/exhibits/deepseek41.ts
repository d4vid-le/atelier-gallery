import { getExhibit } from "../gallery";
import type { ExhibitContent } from "../types";

const exhibit = getExhibit("deepseek-v41-flash-1214");

if (!exhibit) {
  throw new Error("DeepSeek V4.1 Flash 1214 exhibit metadata is missing.");
}

const full = { color: "#7fe3dc", label: "Full mode · global KV" };
const reindex = { color: "#ff8b78", label: "Reindex mode" };
const reuse = { color: "#7d86b4", label: "Reuse mode" };
const swa = { color: "#b3f1ec", label: "SWA · local window" };
const moe = { color: "#f2b266", label: "Mixture of experts" };
const mhc = { color: "#ece7dc", label: "mHC residual stream" };
const engram = { color: "#6de3ae", label: "Engram memory" };
const spark = { color: "#ff9dbf", label: "DSpark drafter" };
const vision = { color: "#7fe3dc", label: "Vision encoder" };

export const deepseek41: ExhibitContent = {
  exhibit,
  chapters: [
    {
      id: "overview",
      kicker: "The whole object",
      title: "Two towers, one projected memory",
      body: "DeepSeek-V4.1-Flash-1214 is a forty-layer model split cleanly in two. The lower-left tower is a twenty-layer causal encoder. The upper-right tower is a twenty-layer decoder. A single glowing bridge carries the encoder’s final hidden state across and projects it into the decoder’s global key-values. Four braided residual streams wrap each tower, 384 experts wake behind every ring, and two Engram libraries and an eye at the door supply memory and sight.",
      detail:
        "40 layers · 20 causal encoder + 20 decoder · 552B backbone + 196B Engram · 8B active prefill / 16B decode · 1M context",
      legend: [full, reindex, swa, moe, mhc, engram],
    },
    {
      id: "ced",
      kicker: "Causal encoder–decoder",
      title: "The encoder stops early. The decoder already has its memory.",
      body: "In an ordinary transformer, every decoder layer builds its own global keys and values. Here the decoder does not. Its global KV cache is projected from the final encoder hidden state, H₂₀. Only the first decoder layer, at the far end of the bridge, materialises that cache; all twenty decoder layers read it. During prefill, most prompt tokens can therefore stop after layer twenty. Local sliding-window attention is the exception: every layer keeps its own 128-token window, rebuilt by replaying only the final 128 tokens.",
      detail:
        "Decoder global KV ← H₂₀ · layer-dependent projections W_KVˡ, W_Zˡ · SWA window 128 per layer · SWA bounded replay",
      legend: [full, { color: "#ece7dc", label: "Bridge · final hidden state" }, swa],
    },
    {
      id: "csa2",
      kicker: "Compressed Sparse Attention 2",
      title: "Three modes, one shared memory",
      body: "CSA2 assigns every attention layer a fixed job. Full computes main KV, indexer K and fresh Top-512 indices. Reindex reuses the KV but rescores it with a new query. Reuse takes the KV and the latest indices as they are. In the encoder, eighteen layers with 2× compression form three groups of six — one Full followed by five Reuse. In the decoder, twenty uncompressed layers form five groups of four: one Full group, then four Reindex groups. Every layer also runs its own 128-token sliding window.",
      detail:
        "Encoder: 2 SWA-only + 3 × (Full + 5 Reuse), ratio 2 · Decoder: (Full + 3 Reuse) + 4 × (Reindex + 3 Reuse), ratio 1 · Top-512 · 64 Q heads, 1 KV head, head dim 512",
      legend: [full, reindex, reuse, swa],
    },
    {
      id: "indexer",
      kicker: "Hierarchical sparse indexer",
      title: "Search a pool, not the whole world",
      body: "For each query, the first decoder layer — layer 20, in Full mode — scans every causally visible position once. It picks its own Top-512 tokens, then selects the 2,048 highest-scoring blocks of eight positions: a shared candidate pool of up to 16,384 positions. The four Reindex layers at 24, 28, 32 and 36 score only inside that pool before choosing their own Top-512. The first pass still grows with context; every later indexer is bounded by the pool.",
      detail:
        "Indexer: 32 query heads × 128 dim · Top-512 selected entries per layer · 2,048 blocks × 8 = 16,384 candidates · Reindex at layers 24, 28, 32, 36",
      legend: [full, reindex, { color: "#ffd2c8", label: "Shared candidate pool" }],
    },
    {
      id: "mhc",
      kicker: "Single-Pass mHC",
      title: "Four streams, mixed in a single pass",
      body: "Each tower carries four residual streams. At every block a learned map mixes them into one input and writes the block’s output back through a balanced four-by-four matrix. DeepSeek calls this mHC. Its Single-Pass revision shifts the input-mixing coefficients by one block: Xₗ₊₁ = BₗXₗ + CₗFₗ(Aₗ₋₁Xₗ). The dependency disappears, so a fused Mega-mHC kernel reads the residual once and writes it once, halving activation memory traffic.",
      detail:
        "4 residual streams · Sinkhorn–Knopp 20 iterations · coefficient A shifted by one block · Mega-mHC fused kernel",
      legend: [mhc, { color: "#c8c5ff", label: "Sinkhorn weave" }],
    },
    {
      id: "moe",
      kicker: "Mixture of experts",
      title: "384 experts. Six wake up.",
      body: "Every one of the forty layers ends in a DeepSeekMoE block: 384 routed experts and one shared expert. For each token the router wakes six routed experts and always runs the shared one. Each expert is compact — intermediate width 2,304, SwiGLU clamped at 10 — and text and image tokens carry separate balancing biases, so neither modality starves the other. This width is where most of the 552B backbone lives, and why only 8B or 16B parameters run per token.",
      detail:
        "384 routed + 1 shared expert · top-6 routed · intermediate 2,304 · sqrtsoftplus scoring · auxiliary-loss-free, modality-specific biases · routed scale 1.5",
      legend: [moe, mhc],
    },
    {
      id: "engram",
      kicker: "Engram conditional memory",
      title: "A separate memory, looked up by token",
      body: "Engram does not compute; it remembers. Two modules — one at encoder layer 1, one at layer 14 — hold 98B parameters each, 196B in total. Each module keeps three n-gram tables of orders 2, 3 and 4, with eight hash heads and 2,048 dimensions per order. Because an address depends only on token IDs, the rows can be prefetched from host memory before the layer runs. It is knowledge parked outside the matrix multiplies.",
      detail:
        "196B parameters · modules at encoder layers 1 and 14 · n-gram orders {2, 3, 4} · 8 hash heads · 2,048 dims per order · 8 tables ≈ 16M rows each · FP8",
      legend: [engram, mhc],
    },
    {
      id: "periphery",
      kicker: "Vision · sliding window · DSpark",
      title: "An eye at the door. A spark at the crown.",
      body: "At the front of the plinth, DeepSeek-ViT reads a picture as 14-pixel patches, processes them through 32 layers with 2D-RoPE, then folds each 3×3 neighbourhood into one token before a two-layer MLP projects it into the 5,120-wide text stream. At the decoder crown, DSpark runs three small sliding-window draft blocks against the last three backbone layers. One pass proposes five tokens in parallel; a Markov head and a confidence scheduler decide how many are worth verifying.",
      detail:
        "DeepSeek-ViT: 32 layers, width 1,024, 16 heads, patch 14, 3×3 unshuffle, ≤1,024 visual tokens · DSpark: 3 blocks, 5 draft positions, targets layers 37–39, Markov rank 256",
      legend: [vision, spark, full],
    },
  ],
  lead: "DeepSeek-V4.1-Flash-1214 is an exercise in not paying twice. A twenty-layer causal encoder reads the input; its final hidden state is projected into the decoder’s global KV, so most prompt tokens never need to climb the second tower during prefill. Around that spine cluster three CSA2 sharing modes, four mHC streams, 384 experts per layer, two Engram libraries and a five-token DSpark drafter.",
  formula: {
    label: "The backbone, in one line",
    segments: [
      { text: "input", tone: "plain" },
      { text: "→", tone: "op" },
      { text: "20-layer causal encoder", tone: "group-a" },
      { text: "→", tone: "op" },
      { text: "H₂₀", tone: "num" },
      { text: "→", tone: "op" },
      { text: "KV projection", tone: "group-b" },
      { text: "→", tone: "op" },
      { text: "20-layer decoder", tone: "group-a" },
      { text: "→", tone: "op" },
      { text: "output", tone: "plain" },
    ],
    foot: "Everything else hangs off this spine: CSA2 modes share the cache across layers, four mHC streams weave through every block, Engram feeds encoder layers 1 and 14, and DSpark drafts five tokens from the final three layers.",
  },
  ideas: [
    {
      number: "01",
      title: "The encoder does the reading",
      body: "Prompt-heavy work is the encoder’s job. Once its twenty layers finish, the decoder’s global KV is already known, so most prompt tokens skip the decoder during prefill. Only 128-token sliding windows are replayed for the decoder’s local context.",
    },
    {
      number: "02",
      title: "Cache less by sharing",
      body: "Full, Reindex and Reuse decouple KV storage from sparse selection. The global cache carries 890 bytes per token in FP4 — about 890 MiB at one million tokens — while each local 128-token window is replayed instead of stored.",
    },
    {
      number: "03",
      title: "Memory outside the maths",
      body: "552B backbone plus 196B Engram. Only six of 384 routed experts run per token, and Engram rows are fetched by token hash from host memory. Decode activates 16B parameters, 2.9% of the backbone; prefill activates 8B.",
    },
  ],
  chart: {
    kind: "bars",
    index: "01",
    eyebrow: "What is stored, what moves",
    heading: "Most of the model sits still.",
    ariaLabel:
      "Stored and active parameters: backbone 552 billion, Engram 196 billion, active decode 16 billion, active prefill 8 billion.",
    segments: [
      { label: "Backbone · stored", value: "552B", ratio: 1, color: "#8e9ac8", meta: "100%" },
      { label: "Engram · stored", value: "196B", ratio: 0.355, color: "#6de3ae", meta: "35.5% of backbone" },
      { label: "Active · decode", value: "16B", ratio: 0.029, color: "#f2b266", meta: "2.9% of backbone" },
      { label: "Active · prefill", value: "8B", ratio: 0.0145, color: "#7fe3dc", meta: "1.4% of backbone" },
    ],
    notes: [
      {
        label: "Stored",
        text: "552B backbone parameters plus 196B Engram parameters. The report quotes these as two separate figures; the vision encoder and projector are not folded into this chart. Bars are drawn to scale against the 552B backbone.",
      },
      {
        label: "Active",
        text: "Per-token activation is 8B during prefill and 16B during decode, because the decoder’s global KV is projected from the encoder and only its first layer materialises it. 16B is about 2.9% of the 552B backbone.",
      },
    ],
  },
  specs: [
    { label: "Model", value: "DeepSeek-V4.1-Flash-1214" },
    { label: "Maker", value: "DeepSeek-AI" },
    {
      label: "Released",
      value: "14 December 2026",
      note: "Family first released 10 Sep 2026; also updated 17 Oct 2026",
    },
    { label: "License", value: "MIT" },
    {
      label: "Backbone",
      value: "552B parameters",
      note: "40 layers: 20 causal encoder + 20 decoder",
    },
    {
      label: "Active per token",
      value: "8B prefill · 16B decode",
      note: "8B during input processing, 16B during generation",
    },
    {
      label: "Engram",
      value: "196B parameters",
      note: "Two modules at encoder layers 1 and 14",
    },
    {
      label: "Width",
      value: "5,120",
      note: "64 query heads · 1 KV head · head dim 512 · vocab 129,280",
    },
    {
      label: "Attention",
      value: "CSA2 + SWA",
      note: "Full / Reindex / Reuse · compression ×2 encoder, ×1 decoder · 128-token window",
    },
    {
      label: "Sparse selection",
      value: "Top-512",
      note: "Indexer 32 heads × 128 · decoder pool 2,048 blocks × 8 = 16,384",
    },
    {
      label: "Experts",
      value: "384 routed + 1 shared",
      note: "Top-6 routed · intermediate 2,304 · SwiGLU clamp 10",
    },
    {
      label: "Residuals",
      value: "Single-Pass mHC",
      note: "4 streams · Sinkhorn–Knopp 20 iterations · Mega-mHC fused kernel",
    },
    {
      label: "Global KV cache",
      value: "890 bytes / token",
      note: "FP4 E2M1, one E4M3 scale per 16 channels · ≈890 MiB at 1M tokens",
    },
    {
      label: "Engram lookup",
      value: "N-grams {2, 3, 4}",
      note: "8 hash heads · 2,048 dims per order · 8 tables ≈16M rows each · FP8, host-prefetched",
    },
    {
      label: "Vision",
      value: "DeepSeek-ViT",
      note: "32 layers · width 1,024 · 16 heads · patch 14 · 3×3 unshuffle → 2-layer MLP to 5,120",
    },
    {
      label: "DSpark",
      value: "3 draft blocks",
      note: "Targets layers 37–39 · 5 parallel draft positions · Markov rank 256 · confidence-scheduled verification",
    },
    {
      label: "Context",
      value: "1,048,576 tokens",
      note: "Reasoning effort 1–100 · recommended temp 1.0, top_p 1.0, max_tokens ≥ 256K",
    },
    {
      label: "Pretraining",
      value: "45T multimodal tokens",
      note: "Original Flash run · sparse attention at 64K, extended to 1M at 34T tokens",
    },
  ],
  sources: [
    {
      label: "DeepSeek-V4.1-Flash-1214 model card",
      href: "https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214",
      note: "DeepSeek-AI · release notes, benchmarks, MIT license",
    },
    {
      label: "DeepSeek-V4.1-Flash: Pushing the Limits of KV Cache Compression",
      href: "https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash",
      note: "Model card + technical report · architecture §2.1–2.4, training setup §4.2",
    },
    {
      label: "DeepSeek-V4.1-Flash-1214 config.json",
      href: "https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214/blob/main/config.json",
      note: "Layer modes, compression ratios, experts, mHC, Engram, DSpark and vision",
    },
    {
      label: "DeepSeek-V4.1-Flash-1214: More Autonomy, Less Effort",
      href: "https://api-docs.deepseek.com/news/news261214/",
      note: "DeepSeek · 14 December 2026 · release post",
    },
    {
      label: "DeepSeek-V4.1-Flash-1214 — Architecture",
      href: "https://sebastianraschka.com/llm-architecture-gallery/models/deepseek-v4-1-flash-1214/",
      note: "Sebastian Raschka · independent layer-mix summary, 18 December 2026",
    },
  ],
  disclaimer:
    "Sources accessed 29 December 2026. Sculptural proportions are interpretive; counts and mechanisms follow the technical report, config and model card. DeepSeek V4.1 Flash is a model by DeepSeek-AI; this is an independent, unofficial exhibit.",
  truth: {
    literal:
      "40 layers split 20 encoder + 20 decoder; 2 SWA-only layers, 3 encoder Full + 15 Reuse (ratio 2), 1 decoder Full + 4 Reindex + 15 Reuse (ratio 1); Top-512 selected keys; 2,048 × 8 = 16,384 candidate pool from layer 20; 384 routed + 1 shared experts with top-6; 4 mHC streams; Engram modules at layers 1 and 14; 3 DSpark blocks targeting layers 37–39.",
    metaphor:
      "Twin tower dimensions, the physical KV ribbon, the projection aperture, helix radius, crown blade density, prism size and halo rings are sculptural. The Engram wings encode relative stored mass (196B of 748B quoted), not active compute; ribbon thickness is not cache bandwidth.",
  },
};
