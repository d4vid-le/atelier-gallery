import { getExhibit } from "../gallery";
import type { ExhibitContent } from "../types";

const exhibit = getExhibit("muse-glimmer-1-5");

if (!exhibit) {
  throw new Error("Muse Glimmer 1.5 exhibit metadata is missing.");
}

const local = { color: "#7fe3dc", label: "Local attention · SWA 2,048 · RoPE" };
const globalAttn = { color: "#dffdfa", label: "Global attention · full · NoPE" };
const localKV = { color: "#4fbfb8", label: "Local KV · 39 layers clamped at 2,048 tokens" };
const windowCap = { color: "#ff8b78", label: "Rose cap · sliding-window limit" };
const drafter = { color: "#ff9dbf", label: "DFlash-2 drafter & draft tokens" };
const tokens = { color: "#ece7dc", label: "Residual stream, tokens & verified output" };
const quant = { color: "#7d86b4", label: "BF16 slabs → 4-bit crystal · INT4 / NVFP4" };
const vision = { color: "#7fe3dc", label: "Perception encoder · ViT-G/14, 50 layers" };

export const muse: ExhibitContent = {
  exhibit,
  chapters: [
    {
      id: "overview",
      kicker: "The whole object",
      title: "Thirty billion, one GPU",
      body: "Muse Glimmer 1.5 is a dense, 30-billion-parameter vision-language model built for local agents. Its spine is fifty-two attention layers arranged as thirteen floors: three sliding-window local layers looking back at most 2,048 tokens, then one full global layer that sees everything. At the lower left a frozen ~1.8B ViT-G/14 perception encoder — fifty stacked layers — turns images and video into visual tokens that enter at the base. Around the foot of the tower, the KV memory dial tells the architecture's main story: thirty-nine local caches are clamped at 2,048 tokens, while thirteen global caches grow with context. At the crown a pink DFlash-2 drafter guesses tokens ahead; at front right, four-bit weights squeeze the whole thing into a single consumer GPU.",
      detail:
        "≈29.6B parameters: 52-layer dense language model (≈25.16B body + ≈1.34B embedding + ≈1.34B untied head) + ≈1.8B perception encoder · 1,048,576 context · hidden 6,656 · vocab 202,048 · Apache 2.0 · released 18 December 2026",
      legend: [local, globalAttn, vision, drafter, tokens, windowCap],
    },
    {
      id: "encode",
      kicker: "Perception encoder",
      title: "Fifty layers for the eye",
      body: "One frozen ViT-G/14 perception encoder handles both images and video. Each 14×14 patch is stacked over two temporal frames, linearly projected, given an interpolated position from a learned grid, and passed through fifty layers — thirty-seven window-attention layers and thirteen full-attention layers, with GELU MLPs and 2D RoPE on queries and keys. A 2×2 pixel shuffle then merges neighbouring tokens, cutting their number fourfold without discarding channels; a two-layer MLP adapter and a projection carry the result into the language model's stream. A 448×448 reference image becomes 1,024 patches and then just 256 visual tokens; higher resolutions go up to 4,096 tokens per image. Video runs through the same encoder frame by frame, sampled at two frames per second.",
      detail:
        "ViT-G/14 perception encoder: 50 layers · width 1,536 · 16 heads · intermediate 8,960 · GELU · patch 14 · temporal patch 2 · merge (2×2 pixel shuffle) 2 · 2D RoPE θ 10,000 · 37 window + 13 full layers · frozen · projector: 2-layer MLP (hidden 4,096, GELU) → linear + RMSNorm · 448² → 1,024 patches → 256 tokens · up to 4,096 tokens/image · images + video",
      legend: [vision, tokens],
    },
    {
      id: "spine",
      kicker: "Text decoder",
      title: "Three windows, one lighthouse",
      body: "The language model is a dense causal transformer: 52 layers, hidden width 6,656, no experts, no loops. Its rhythm is the whole idea — three local layers then one global, repeated thirteen times. The local layers attend within a 2,048-token sliding window and carry rotary positions (θ = 500,000). The global layers use no positional encoding at all (NoPE); they inherit order and distance from the local layers around them, which also keeps the pattern extendable to a million tokens. Attention is gated grouped-query: 32 query heads share 2 key-value heads at head dimension 128, a 16:1 ratio that cuts KV memory sixteenfold; RMSNorm on queries and keys plus an extra query scale (3.87) keep logits stable. Each layer's SwiGLU feed-forward expands to 19,968.",
      detail:
        "52 layers · hidden 6,656 · pattern [Local, Local, Local, Global] × 13 → 39 sliding + 13 global (layers 4, 8, …, 52) · SWA 2,048 · RoPE θ 500,000 on local layers only · global NoPE · gated GQA 32 Q / 2 KV heads · head dim 128 · QK RMSNorm + qk_scale 3.87 · SwiGLU 19,968 · vocab 202,048 · untied embeddings · logit softcap 20 · attention bias false · dropout 0",
      legend: [local, globalAttn, windowCap],
    },
    {
      id: "memory",
      probe: "memory",
      kicker: "KV cache · scrubbable",
      title: "The cache that stops growing",
      body: "Long agent sessions die of cache, not weights. Because three of every four layers only look back 2,048 tokens, thirty-nine of the fifty-two caches never grow: each holds a 2,048-token window, 2 MiB per layer and 78 MiB in total. Only the thirteen global layers scale with context. At two KV heads of dimension 128 per layer, each token adds 1 KiB per layer, so the global cache costs 13 KiB per token in BF16 — 13.0 GiB at one million tokens. Quantize the global cache to 4 bits and that falls to about 3.25 GiB, which is how a 32 GB machine holds a million tokens. Drag context: the thirteen pale spokes extend; the rose cap ring around the thirty-nine local spokes never moves.",
      detail:
        "GQA 2 KV heads × head_dim 128 × (K + V) × 2 B = 1,024 B/token/layer (BF16) · 13 global layers → 13 KiB/token → 13.0 GiB at 1,048,576 tokens · 39 local layers × 2,048 tokens × 1 KiB → 78.0 MiB constant · 4-bit global KV → ≈3.25 GiB at 1M · local KV stays BF16/FP16 · NVFP4 global uses 1×16 blocks, INT4 global group size 32",
      legend: [local, localKV, windowCap, globalAttn],
    },
    {
      id: "draft",
      probe: "draft",
      kicker: "DFlash-2 · scrubbable",
      title: "Sixteen guesses, one pass",
      body: "Every checkpoint ships with a speculative drafter: DFlash-2, a five-layer, roughly 2.8-billion-parameter block-diffusion companion trained with 4-bit quantization-aware training. Instead of writing one token at a time, it reads hidden features from the 30B model and proposes a whole block of draft tokens in a single forward pass; the big model then verifies the block in parallel, accepting the longest correct prefix. DFlash 1.0 proposed blocks of 16 tokens and proved especially suited to structured output such as code. In 1.5 the drafter is paired with quantization-aware-distilled weights and a faster local engine, muse-inference. Drag the block: one pink dart per speculative token.",
      detail:
        "DFlash-2 drafter: ≈2.8B params · 5 layers · QAT W4A16 · no activation or KV-cache quantization · ships with every checkpoint (NVFP4 drafter ≈1.9 GB, BF16 ≈5.5 GB) · block-diffusion draft: a block of tokens in one forward pass, verified in parallel · DFlash 1.0 proposed 16-token blocks; the 1.5 card does not publish the DFlash-2 block length",
      legend: [drafter, tokens],
    },
    {
      id: "local",
      kicker: "Four bits, 32 GB",
      title: "Squeezed to four bits",
      body: "Full-precision Muse Glimmer weighs 55.7 GB in BF16 — too much for a 24 or 32 GB machine once the cache joins. So 1.5 ships two four-bit checkpoints, both produced by quantization-aware distillation from the BF16 model: INT4 (asymmetric 4-bit weights, group size 256, dynamic per-token INT8 activations) for Apple silicon, pre-Blackwell Nvidia, AMD, Intel and CPUs; and NVFP4 (1×16 blocks with FP8 scales, FFN activations in 4-bit) for Blackwell GPUs. With a 4-bit KV cache, weights plus a million tokens of context fit in roughly 22 GiB, leaving headroom on a 32 GB card; 24 GB cards fit 512K, or 1M with the vision encoder offloaded to the CPU. The perception encoder gets mixed-precision post-training quantization.",
      detail:
        "BF16 weights 55.7 GB (59.6 GB checkpoint) · INT4 checkpoint 16.0 GB · NVFP4 checkpoint 17.4 GB · weights + 1M KV ≈ 22.1 GiB (INT4) / 21.8 GiB (NVFP4), excluding ≈2.5–3.5 GiB runtime buffers · average accuracy degradation 2.0% (INT4) / 1.3% (NVFP4) · QAD from BF16 · global KV 4-bit, local KV BF16/FP16 · vision encoder mixed INT4/INT8 or NVFP4/MXFP8 PTQ · 24 GB GPUs: 512K context, or 1M with vision encoder CPU offload",
      legend: [quant, local],
    },
    {
      id: "agent",
      kicker: "Agentic benchmarks",
      title: "A 30B that acts",
      body: "All of this serves agentic work on a laptop or desktop. Against its own 1.0 release the jump is enormous — the same fifty-two layers, retrained and distilled: the Artificial Analysis Intelligence Index rises from 6 to 34, DeepSWE v1.1 from 4.4 to 74.1, Terminal-Bench 4.1 from 0.5 to 34.9, OSWorld v2.1 from 1.9 to 32.1. Reasoning effort is a request parameter — low, medium, high or xhigh (default), with high or xhigh recommended for coding and agentic tasks. In Meta's comparison table 1.5 at xhigh leads every columned peer on most agentic rows, including the open models cited beside it (DeepSWE: 74.1 against 63.0 for Qwen 4 35B-A3B; AutomationBench: 65.0 against 57.9) while remaining a dense model that runs on one GPU.",
      detail:
        "AA Intelligence Index v5.0.2: 34 (1.0: 6) · DeepSWE v1.1 74.1 (harness mini_swe_agent_v2) · Terminal-Bench 4.1 (AA) 34.9 · AutomationBench 65.0 · Agents' Last Exam 39.7 · OSWorld v2.1 32.1 · MMMU Pro 80 · VideoMME v2 66.0 · ScreenSpot Pro 72.6 (83.9 with Python) · Chartography 29.8 (78.0 with Python) · HLE Diamond 24.7 · sampling: temperature 1.0, top_p 0.95, top_k 64",
      legend: [tokens, local, drafter],
    },
    {
      id: "ledger",
      kicker: "Truth vs. number",
      title: "What thirty billion buys",
      body: "Three numbers, three conventions. “30B” is the rounded size; the components add up to about 29.6B: roughly 25.16B in the fifty-two decoder blocks, two untied 1.34B embedding and projection matrices over a 202,048-token vocabulary, and a ≈1.8B frozen perception encoder. The DFlash-2 drafter (≈2.8B) is a separate artifact and is not counted. Memory is another ledger: 55.7 GB in BF16 weights (59.6 GB checkpoint), about 22 GiB once quantized and holding a million-token cache, 32 GB of RAM to run it. And a jump from index 6 to 34 came without adding a single layer — the gains came from data, distillation and long-context training. It is Apache 2.0, with a 2026-02-28 knowledge cutoff and no audio.",
      detail:
        "≈29.6B total: decoder body ≈25.16B + input embedding ≈1.34B + output projection ≈1.34B + perception encoder ≈1.8B (6.1%) · DFlash-2 drafter ≈2.8B separate · BF16 55.7 GB weights / 59.6 GB checkpoint · INT4 16.0 GB + 1M KV ≈ 22.1 GiB · NVFP4 17.4 GB + 1M KV ≈ 21.8 GiB · Apache 2.0 · knowledge cutoff 2026-02-28 · text + image + video in, text out (no audio) · reasoning effort low / medium / high / xhigh",
      legend: [local, tokens, drafter, quant],
    },
  ],
  lead: "Muse Glimmer 1.5 is Meta Superintelligence Labs' 30-billion-parameter dense vision-language model for local agents and coding. It keeps the architecture of Muse Glimmer 1.0 — fifty-two text layers in a 3:1 sliding-window-to-global rhythm, a frozen ViT-G/14 perception encoder — and pushes it onto a single consumer GPU with a 1M-token context, four-bit weights, a cache that only thirteen of its fifty-two layers let grow, and a DFlash-2 speculative drafter.",
  formula: {
    label: "The rhythm, in one line",
    segments: [
      { text: "13 × [ Local ×3", tone: "group-a" },
      { text: "window 2,048 · RoPE · gated GQA", tone: "plain" },
      { text: "→", tone: "op" },
      { text: "Global ×1", tone: "group-b" },
      { text: "full attention · NoPE", tone: "plain" },
      { text: "] = 52 layers", tone: "plain" },
    ],
    foot: "Three sliding-window layers look back 2,048 tokens with rotary positions; every fourth layer opens full attention without positional encoding and inherits order from its neighbours. Only those 13 global layers carry a growing KV cache. A frozen ViT-G/14 perception encoder feeds visual tokens into the same stream.",
  },
  ideas: [
    {
      number: "01",
      title: "Dense beat MoE at 32 GB",
      body: "Muse Glimmer's designers fixed the inference memory at 32 GB and compared a dense ladder against MoE ladders with 1:8 and 1:16 active experts. Under the same memory ceiling the dense model gave 2–2.5× better compute efficiency (550 tokens per parameter vs 2,800–6,000 for the MoE ladders), so 30B dense won. A latent-attention variant for global layers also lost to GQA on long-context RULER.",
    },
    {
      number: "02",
      title: "Three windows, one lighthouse",
      body: "Every fourth layer is a lighthouse: full attention with no positional encoding, reading the whole context. The three local layers between it carry sliding windows of 2,048 tokens and RoPE θ 500,000. Only the 13 lighthouses need a cache that grows — 13 KiB per token instead of 52 — and the local windows cap at 78 MiB no matter how long the session runs.",
    },
    {
      number: "03",
      title: "Same architecture, new weights",
      body: "1.5 keeps 1.0's 52 layers, hidden size and vision encoder; not one layer was added. Distillation from a stronger Meta teacher, extended-context training, video input, quantization-aware distillation, 4-bit KV and a DFlash-2 drafter take the Artificial Analysis Intelligence Index from 6 to 34 and make a million-token context run in 32 GB.",
    },
  ],
  chart: {
    kind: "share",
    index: "01",
    eyebrow: "Where the 29.6 billion live",
    heading: "Mostly one dense decoder, plus one heavy eye.",
    ariaLabel:
      "Parameter split of Muse Glimmer 1.5: decoder body about 25.16 billion (84.9 percent), perception encoder about 1.8 billion (6.1 percent), token embedding about 1.34 billion (4.5 percent), output projection about 1.34 billion (4.5 percent).",
    segments: [
      { label: "Decoder body · 52 dense layers", value: "≈25.16B", share: 84.9, color: "#7fe3dc" },
      { label: "Perception encoder · ViT-G/14, 50 layers", value: "≈1.8B", share: 6.1, color: "#dffdfa" },
      { label: "Token embedding · 202,048 × 6,656", value: "≈1.34B", share: 4.5, color: "#ece7dc" },
      { label: "Output projection · untied", value: "≈1.34B", share: 4.5, color: "#a79bff" },
    ],
    notes: [
      {
        label: "How the count reads",
        text: "About 29.6B parameters in total: a 52-layer dense decoder body of ≈25.16B, two untied 1.34B matrices for token embedding and output projection over a 202,048-token vocabulary, and a ≈1.8B frozen perception encoder (6.1% of the total). The DFlash-2 drafter (≈2.8B) and the quantized copies are separate artifacts and are not counted in the 29.6B. “30B” is the rounded name.",
      },
      {
        label: "Bytes and bits",
        text: "BF16 weights occupy 55.7 GB (59.6 GB checkpoint). Two four-bit checkpoints come from quantization-aware distillation: INT4 at 16.0 GB and NVFP4 at 17.4 GB. With 4-bit global KV, weights + a 1M-token cache ≈ 22.1 GiB (INT4) / 21.8 GiB (NVFP4) excluding ≈2.5–3.5 GiB runtime buffers; average degradation is 2.0% / 1.3%. Only the 13 global caches grow (13.0 GiB BF16 at 1M, ≈3.25 GiB in 4 bits); the 39 local caches stay at 2,048 tokens each (78 MiB).",
      },
    ],
  },
  specs: [
    { label: "Model", value: "Muse Glimmer 1.5" },
    { label: "Maker", value: "Meta Superintelligence Labs" },
    { label: "Released", value: "18 December 2026", note: "model card lists December 2026; knowledge cutoff 2026-02-28" },
    { label: "License", value: "Apache 2.0", note: "weights, quantized variants, DFlash-2 drafter heads, muse-inference engine" },
    { label: "Architecture", value: "MuseGlimmerForConditionalGeneration", note: "dense causal Transformer + perception encoder" },
    { label: "Total parameters", value: "≈29.6B", note: "≈27.8B language model incl. untied embed + head, ≈1.8B perception encoder" },
    { label: "Text decoder", value: "52 layers · hidden 6,656", note: "[Local, Local, Local, Global] × 13 — 39 sliding + 13 global" },
    {
      label: "Local attention",
      value: "SWA 2,048 · RoPE θ 500,000",
      note: "39 layers · gated GQA · QK RMSNorm + query scale 3.87",
    },
    { label: "Global attention", value: "13 layers · full · NoPE", note: "layers 4, 8, 12, …, 48, 52 · no rotary on global layers" },
    {
      label: "GQA shape",
      value: "32 query / 2 KV heads (16:1)",
      note: "head dim 128 · SwiGLU intermediate 19,968 · attention_bias false · dropout 0",
    },
    { label: "Vocabulary", value: "202,048", note: "200,000 BPE + 2,048 special · untied embeddings · logit softcap 20" },
    {
      label: "Perception encoder",
      value: "≈1.8B ViT-G/14 · 50 layers",
      note: "width 1,536 · 16 heads · intermediate 8,960 · GELU · patch 14 · temporal patch 2 · 2D RoPE θ 10,000 · 37 window + 13 full · frozen",
    },
    {
      label: "Vision tokens",
      value: "1 token per 28×28 px cell",
      note: "2×2 pixel shuffle (merge 2) · 448² → 256 tokens · up to 4,096 tokens/image · images + video · 2-layer MLP projector (4,096, GELU) + linear + RMSNorm",
    },
    { label: "Context", value: "1,048,576 tokens", note: "1M+ · extended-context training for long agent sessions" },
    {
      label: "KV cache",
      value: "13 KiB/token BF16 (global)",
      note: "13 global layers × 1 KiB → 13.0 GiB at 1M · 39 local layers clamped at 2,048 tokens → 78 MiB constant · 4-bit global KV ≈ 3.25 GiB at 1M",
    },
    {
      label: "Quantization",
      value: "INT4 · NVFP4 · QAD",
      note: "INT4 16.0 GB (≈22.1 GiB w/ 1M KV, 2.0% avg loss) · NVFP4 17.4 GB (≈21.8 GiB, 1.3%) · BF16 55.7 GB weights / 59.6 GB checkpoint",
    },
    { label: "DFlash-2 drafter", value: "≈2.8B · 5 layers · QAT W4A16", note: "block-diffusion speculative drafter; ≈1.9 GB NVFP4 / ≈5.5 GB BF16; not counted in 29.6B" },
    { label: "Reasoning effort", value: "low · medium · high · xhigh", note: "default xhigh · recommended high/xhigh for coding & agents · temp 1.0, top_p 0.95, top_k 64" },
    {
      label: "Benchmarks",
      value: "AA Index 34 (1.0: 6)",
      note: "DeepSWE v1.1 74.1 · Terminal-Bench 4.1 34.9 · AutomationBench 65.0 · OSWorld 32.1 · MMMU Pro 80 · VideoMME v2 66.0",
    },
    { label: "Serving", value: "vLLM · SGLang · llama.cpp · ExecuTorch · MLX", note: "plus Meta's Apache-2.0 muse-inference engine; GGUF and MLX builds available locally" },
  ],
  sources: [
    {
      label: "Muse Glimmer 1.5: Pushing the Frontier of Local Agentic Models",
      href: "https://research.meta.ai/blog/muse-glimmer-1-5",
      note: "Meta Superintelligence Labs · 18 December 2026 · launch post, benchmarks, quantization and 32 GB / 1M-token memory table",
    },
    {
      label: "meta-models/Muse-Glimmer-1.5-30B — model card",
      href: "https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B",
      note: "Architecture table, NVFP4 / INT4 quantization-aware distillation, DFlash-2 drafter, benchmarks, Apache 2.0",
    },
    {
      label: "Muse-Glimmer-1.5-30B — config.json",
      href: "https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B/blob/main/config.json",
      note: "layer_types, layer_rope_theta, GQA shape, vision_config (50 layers, width 1,536, 37 window + 13 full), projector sizes, vocabulary",
    },
    {
      label: "Muse Glimmer 30B: An On-Device Agentic Model",
      href: "https://arxiv.org/abs/2610.24628",
      note: "Muse Glimmer team, Meta Superintelligence Labs · dense-vs-MoE ladders, KV-cache reasoning, GQA vs MLA, distillation, quantization and DFlash drafting",
    },
    {
      label: "Muse Glimmer 1.5 on vLLM — recipe overview",
      href: "https://recipes.vllm.ai/meta-models/Muse-Glimmer-1.5-30B",
      note: "Checkpoint sizes (NVFP4 17.4 GB, INT4 16.0 GB, BF16 59.6 GB), DFlash2 drafter sizes, parsers, video handling",
    },
    {
      label: "Meta is back with Muse Glimmer — Hugging Face blog",
      href: "https://huggingface.co/blog/muse-glimmer",
      note: "Architecture explainer: hybrid SWA/NoPE layers, gated GQA, Perception Encoder, 2×2 pixel shuffle, DFlash drafting",
    },
    {
      label: "MuseGlimmer — Transformers documentation",
      href: "https://huggingface.co/docs/transformers/en/model_doc/muse_glimmer",
      note: "Reference implementation notes for the text decoder and perception encoder",
    },
  ],
  disclaimer:
    "Sources accessed 29 December 2026. Figures and quoted results follow the Muse Glimmer 1.5 model card, Meta's 18 December 2026 launch post, the published config.json, the Muse Glimmer 30B paper and the vLLM recipe. Muse Glimmer is a model by Meta Superintelligence Labs; this is an independent, unofficial exhibit.",
  truth: {
    literal:
      "≈29.6B total: 52-layer dense decoder (hidden 6,656; [Local ×3, Global] ×13 = 39 sliding-window layers at 2,048 with RoPE θ 500,000 plus 13 full-attention NoPE layers at 4, 8, …, 52; gated GQA 32 Q / 2 KV heads, head dim 128; SwiGLU 19,968; vocab 202,048; untied embeddings; logit softcap 20) plus a frozen ≈1.8B ViT-G/14 perception encoder (50 layers, width 1,536, 16 heads, patch 14, temporal patch 2, 2×2 pixel shuffle, 37 window + 13 full layers) and a 2-layer MLP projector. Context 1,048,576. KV in BF16: 1 KiB/token/layer; 13 global layers → 13 KiB/token → 13.0 GiB at 1M; 39 local layers × 2,048 tokens ≈ 78 MiB constant; 4-bit global KV ≈ 3.25 GiB at 1M. BF16 55.7 GB weights (59.6 GB checkpoint); INT4 16.0 GB (≈22.1 GiB with 1M KV, 2.0% avg degradation); NVFP4 17.4 GB (≈21.8 GiB, 1.3%). DFlash-2 drafter ≈2.8B, 5 layers, QAT W4A16. AA Intelligence Index 34 vs 6 for 1.0; Apache 2.0.",
    metaphor:
      "The 13-floor spire, 50-ring lens barrel, rose sliding-window cage, radial KV dial, pink dart fan and BF16/4-bit ingot dock are sculptural encodings of layer counts, cache scaling and roles — not literal shapes, bytes or speeds. Global-spoke length follows the slider's logarithmic sweep, not linear bytes; 16 darts follow the DFlash drafter of Muse Glimmer 1.0 (the 1.5 card does not publish DFlash-2's block length); the 4-bit crystal is a mnemonic for quantization-aware distillation. Callout figures are values from the model card, paper and config; nothing here was measured locally.",
  },
};
