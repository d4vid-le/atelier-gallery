import { getExhibit } from "../gallery";
import type { ExhibitContent } from "../types";

const exhibit = getExhibit("qwen4-35b-a3b");

if (!exhibit) {
  throw new Error("Qwen 4 exhibit metadata is missing.");
}

const gdn = { color: "#a79bff", label: "Gated DeltaNet" };
const qsa = { color: "#7fe3dc", label: "Qwen Sparse Attention" };
const moe = { color: "#f0b36a", label: "Mixture of experts" };
const rails = { color: "#ece7dc", label: "Residual stream" };

export const qwen4: ExhibitContent = {
  exhibit,
  chapters: [
    {
      id: "overview",
      kicker: "The whole object",
      title: "Ten turns around four streams",
      body: "Qwen4-35B-A3B is a forty-layer decoder wrapped around a simple rhythm. Every turn climbs through three Gated DeltaNet layers and one Qwen Sparse Attention layer. A mixture-of-experts block follows each layer, four residual streams carry state from the plinth to the crown, and a twenty-billion-parameter lookup table waits near the base.",
      detail:
        "40 layers · 10 × (3 × Gated DeltaNet + 1 × Qwen Sparse Attention) · MoE after every layer",
      legend: [gdn, qsa, moe, rails],
    },
    {
      id: "residual",
      kicker: "Four streams",
      title: "Four residual streams, not one",
      body: "A standard transformer carries one residual stream from layer to layer. Qwen 4 carries four. Before each attention or expert block, a learned gate mixes the four into one input. The block’s output is then added back to every stream, with a separately learned scale on each. The four bone-white rails never leave the column.",
      detail:
        "Gated residual · 4 branches · bottleneck rank 256 · a separate output scale per stream",
      legend: [rails, gdn, qsa, moe],
    },
    {
      id: "turn",
      kicker: "One turn · layers 21–24",
      title: "The same four layers, ten times",
      body: "Read upward. Every turn has exactly four stops: three Gated DeltaNet layers, then one Qwen Sparse Attention layer. This is the sixth turn, isolated. Three violet loops build and update memory; the cyan iris decides where to look; an amber crown of experts sits beside every stop.",
      detail:
        "Hidden layout · 10 × (3 × (Gated DeltaNet → MoE) → 1 × (Qwen Sparse Attention → MoE))",
      legend: [gdn, qsa, moe],
    },
    {
      id: "gdn",
      kicker: "Gated DeltaNet",
      title: "A memory that fades and corrects itself",
      body: "Gated DeltaNet carries a fixed-size state. As each token arrives, a decay gate fades what is already stored, and a write rule corrects a small part of it. Across all thirty linear layers that state totals sixty mebibytes per sequence — the same at eight thousand tokens or a million. The closed loop is the point: memory that does not grow with context.",
      detail:
        "30 layers · 16 QK heads, 32 V heads · dim 128 · sigmoid output gate · 60 MiB state in float32",
      legend: [gdn, rails],
    },
    {
      id: "qsa",
      kicker: "Qwen Sparse Attention",
      title: "Look everywhere in memory. Read only what matters.",
      body: "Qwen Sparse Attention still caches keys and values for the whole context. The economy is in what it reads. A small indexer averages keys into blocks of four tokens and scores them. Each query reads at most 512 chosen blocks — 2,048 tokens — plus any tokens in the last unfinished block. Below roughly 2,048 tokens, nothing is skipped.",
      detail:
        "10 layers · 16 Q heads, 2 KV heads · dim 256 · indexer 4 Q / 1 shared K heads · budget 512 blocks = 2,048 tokens",
      legend: [qsa, rails],
    },
    {
      id: "moe",
      kicker: "Mixture of experts",
      title: "Two hundred and fifty-six experts. Eight wake up.",
      body: "Every layer ends in a mixture-of-experts block: 256 routed experts and one shared expert. For each token the router chooses eight and always runs the shared one. Each expert is small — intermediate dimension 512 — and its output is written back to all four streams. A wide library with a narrow reading lamp: 32.2 billion stored expert parameters, about one billion touched per token.",
      detail:
        "256 routed + 1 shared expert · top-8 routing · expert intermediate dim 512 · 32.21B stored expert parameters",
      legend: [moe, rails],
    },
    {
      id: "ple",
      kicker: "The n-gram library",
      title: "Twenty billion parameters, read sixteen rows at a time",
      body: "Hashed bigrams and trigrams of recent tokens point into one enormous embedding table, docked at layer 2. Eight heads look up a row for the last two tokens and eight for the last three, then join them into 2,048 values. The table is 20.48 billion parameters — 36% of the checkpoint — yet it depends only on token IDs, so it can live in system memory or on disk while the rest of the model runs.",
      detail:
        "160,003,584 rows × 128 values · 16 rows per token → 2,048 values · 20.48B parameters · layer 2 only",
      legend: [{ color: "#6de3ae", label: "Per-layer embedding table" }, rails],
    },
    {
      id: "periphery",
      kicker: "Eye and ghost",
      title: "An eye at the base. A ghost at the crown.",
      body: "A vision transformer reads images in 16 × 16 patches, merges each 2 × 2 group into one visual token, and hands the sequence to the decoder. Video is sampled at two frames per second and read in frame pairs. Above the stack floats an optional multi-token-prediction head: a one-layer drafter that guesses ahead so the main model can verify several tokens at once. It is a shortcut for speed, not part of the forty-layer path.",
      detail:
        "Vision · 27 layers, width 1,152, patch 16, 2×2 merge · MTP · 1 layer, optional drafter",
      legend: [
        { color: "#7fe3dc", label: "Vision encoder" },
        { color: "#ff9dbf", label: "MTP drafter" },
      ],
    },
  ],
  lead: "Qwen4-35B-A3B is a bet that not all of a model’s knowledge needs to pass through the hot path of every token. It keeps thirty recurrent layers and ten sparse-attention layers in a fixed four-stop rhythm, wakes eight routed experts per token, and parks a 20.5-billion-parameter n-gram table beside layer two. The result is a local-first checkpoint of about 56.8 billion stored parameters with a native million-token window.",
  formula: {
    label: "The whole decoder, in one line",
    segments: [
      { text: "10", tone: "num" },
      { text: "×", tone: "op" },
      { text: "(", tone: "plain" },
      { text: "3", tone: "num" },
      { text: "×", tone: "op" },
      { text: "( Gated DeltaNet → MoE )", tone: "group-a" },
      { text: "→", tone: "op" },
      { text: "1", tone: "num" },
      { text: "×", tone: "op" },
      { text: "( Qwen Sparse Attention → MoE )", tone: "group-b" },
      { text: ")", tone: "plain" },
    ],
    foot: "Every layer ends in a 256-expert mixture-of-experts block with one shared expert and top-8 routing. Four residual streams wrap the whole stack.",
  },
  ideas: [
    {
      number: "01",
      title: "A four-layer rhythm",
      body: "Forty layers sounds like forty separate decisions. It is really ten repetitions of one four-stop pattern: three memories to update the state, one searchlight to read the context, and an expert block after each.",
    },
    {
      number: "02",
      title: "Two memories, two costs",
      body: "Thirty Gated DeltaNet layers hold a fixed 60 MiB state per sequence. Ten QSA layers keep a KV cache that grows by about 20 KiB per token in BF16 — roughly 20 GiB at the full million-token window.",
    },
    {
      number: "03",
      title: "Knowledge off the hot path",
      body: "Only eight of 256 routed experts run in each layer, and the 20.5B-parameter n-gram table is consulted 16 rows at a time. That is how a 56.8B-parameter checkpoint is shaped for a local machine.",
    },
  ],
  specs: [
    { label: "Model", value: "Qwen4-35B-A3B" },
    { label: "Maker", value: "Alibaba Qwen" },
    { label: "Released", value: "4 December 2026" },
    { label: "License", value: "Apache 2.0" },
    {
      label: "Architecture",
      value: "Causal decoder + vision encoder",
      note: "Hybrid linear / sparse attention with mixture of experts",
    },
    {
      label: "Layers",
      value: "40",
      note: "10 × (3 Gated DeltaNet + 1 Qwen Sparse Attention); MoE after each",
    },
    {
      label: "Width",
      value: "2,048",
      note: "Four residual streams, gated",
    },
    {
      label: "Experts",
      value: "256 routed + 1 shared",
      note: "Top-8 routed per token; intermediate dim 512",
    },
    {
      label: "N-gram table",
      value: "20.48B parameters",
      note: "Layer 2 only; 16 rows joined per token",
    },
    {
      label: "Context",
      value: "1,048,576 tokens",
      note: "Native window",
    },
    {
      label: "Vision",
      value: "27-layer ViT",
      note: "Width 1,152 · patch 16 · 2×2 spatial merge · video at 2 fps in pairs",
    },
    {
      label: "MTP",
      value: "1-layer drafter",
      note: "Optional speculative head",
    },
    {
      label: "Fixed memory",
      value: "60 MiB",
      note: "Gated DeltaNet state across 30 layers, per sequence, float32",
    },
    {
      label: "Growing memory",
      value: "20 KiB / token",
      note: "QSA KV cache in BF16; about 20 GiB at the 1M-token window",
    },
  ],
  chart: {
    kind: "share",
    index: "01",
    eyebrow: "Where the parameters live",
    heading: "Most of the checkpoint waits outside the hot path.",
    ariaLabel:
      "Stored parameter shares: routed experts 56.7 percent, n-gram table 36.0 percent, other main weights 5.0 percent, MTP head 1.5 percent, vision encoder 0.8 percent.",
    segments: [
      { label: "Routed experts", value: "32.21B", share: 56.7, color: "#f0b36a" },
      { label: "N-gram table", value: "20.48B", share: 36.0, color: "#6de3ae" },
      { label: "Other main weights", value: "2.83B", share: 5.0, color: "#77736d" },
      { label: "MTP head", value: "0.86B", share: 1.5, color: "#ff9dbf" },
      { label: "Vision encoder", value: "0.45B", share: 0.8, color: "#7fe3dc" },
    ],
    notes: [
      {
        label: "Stored",
        text: "Stored parameters counted from the published checkpoint’s tensor headers by Salil Trehan (6 December 2026): 56.82B across 1,466 tensors. The official model card rounds these parts to 35B main, 20B n-gram and 2B MTP. Shares are rounded.",
      },
      {
        label: "Active",
        text: "The model card says “35B with 3B activated, plus 20B n-gram embedding and 2B MTP.” Hugging Face’s launch post quotes ~3.8B active. A header count gives 2.81B layer weights, or 3.83B once the token embedding and LM head are counted whole. This page uses ~3.8B and keeps the convention visible.",
      },
    ],
  },
  sources: [
    {
      label: "Qwen4-35B-A3B model card",
      href: "https://huggingface.co/Qwen/Qwen4-35B-A3B",
      note: "Qwen Team · architecture overview, parameter counts, context window",
    },
    {
      label: "Welcome Qwen 4: Cutting-edge intelligence on-device",
      href: "https://huggingface.co/blog/qwen4",
      note: "Hugging Face · 4 December 2026 · architecture narrative and MTP notes",
    },
    {
      label: "Qwen4-35B-A3B config.json",
      href: "https://huggingface.co/Qwen/Qwen4-35B-A3B/blob/main/config.json",
      note: "Layer mix, experts, PLE, vision and MTP configuration",
    },
    {
      label: "Qwen4-35B-A3B architecture: 56.8B stored, 2.8B to 3.8B used",
      href: "https://www.saliltrehan.com/post/qwen4-35b-a3b-architecture",
      note: "Salil Trehan · 6 December 2026 · tensor-header count, parameter shares, cache arithmetic",
    },
  ],
  disclaimer:
    "Sources accessed 29 December 2026. Sculptural proportions are interpretive; counts and mechanisms follow the material above. Qwen 4 is a model by Alibaba Qwen; this is an independent, unofficial exhibit.",
  truth: {
    literal:
      "40 layers arranged as 10 × (3 Gated DeltaNet + 1 Qwen Sparse Attention), a 256-expert MoE block after every layer with 8 routed experts active plus one shared expert, the 20.48B-parameter n-gram table docked at layer 2 (16 rows per token), 60 MiB fixed GDN state, and the stored-parameter counts from the 1,466-tensor checkpoint header count.",
    metaphor:
      "Ring diameters, spacing, glow, crown blades and beam curvature are sculptural. The library slab encodes relative stored size (36% of the checkpoint), not physical volume or compute cost; the number of visible pulses does not represent measured token rate.",
  },
};
