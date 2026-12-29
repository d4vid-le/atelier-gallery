import { getExhibit } from "../gallery";
import type { ExhibitContent } from "../types";

const exhibit = getExhibit("lewm");

if (!exhibit) {
  throw new Error("LeWM exhibit metadata is missing.");
}

const encoder = { color: "#7fe3dc", label: "Encoder · ViT-Tiny/14" };
const latent = { color: "#ece7dc", label: "Latent state z · isotropic Gaussian" };
const predictor = { color: "#a79bff", label: "Predictor · recurrent latent dynamics" };
const sigreg = { color: "#ff8b78", label: "SIGReg · projection slices & normality test" };
const futures = { color: "#ff9dbf", label: "Imagined futures · CEM plans" };
const goal = { color: "#fff3dd", label: "Loss joint z_g · prediction meets target" };
const targetGhost = {
  color: "#93a9df",
  label: "Target encoder · EMA ghost · stop-gradient",
};

export const lewm: ExhibitContent = {
  exhibit,
  chapters: [
    {
      id: "overview",
      kicker: "The whole object",
      title: "A world model that fits on one GPU",
      body: "LeWorldModel learns how a world moves by watching pixels and predicting the next state in a compact latent space. Three frames enter the cyan encoder mast and come out as one 192-dimensional state z_t. A violet six-layer predictor takes that state plus an action and dreams the next one. From the predictor's exit, a fan of pink candidate futures reaches toward a diamond — the loss joint where prediction meets target. The slate-blue ghost spring on the right is the Y's second branch: classic JEPA's EMA target encoder, slow-averaged, stop-gradient, frozen. LeWM deletes it from training and lets the rose regularity gauge — SIGReg, with its Gaussian cloud and normality slices — keep the latents from collapsing. Everything here totals about fifteen million parameters.",
      detail:
        "≈15M parameters (encoder ≈5M + predictor ≈10M) · 2 loss terms · 1 effective hyperparameter · 192-d latent · 224-pixel frames · trained end to end on a single GPU in a few hours · the slate-blue ghost target encoder is the classical JEPA branch, shown for lineage and contrast",
      legend: [predictor, encoder, targetGhost, latent, sigreg, futures],
    },
    {
      id: "encode",
      kicker: "Encoder",
      title: "Pixels in, a 192-number state out",
      body: "Three frames of a 224-pixel observation enter a Vision Transformer Tiny — 12 layers, 3 attention heads, hidden width 192, 14-pixel patches. The encoder takes the final [CLS] token, passes it through a one-layer MLP with BatchNorm, and outputs a 192-dimensional latent z_t. Nothing reconstructs the pixels, and no pretrained teacher stands behind it. The only pressure on z_t is that it must make the next state predictable — and, through SIGReg, look like a sample from an isotropic Gaussian.",
      detail:
        "224×224 frames → 16×16 patches of 14 px → ViT-Tiny/14: 12 layers · 3 heads · 192-d → [CLS] → MLP + BatchNorm → z_t ∈ R¹⁹² · frame-skip 5; four-frame sub-trajectories (four action blocks of five steps) · batch 128 · ≈5M parameters",
      legend: [encoder, latent, predictor],
    },
    {
      id: "predict",
      kicker: "The JEPA Y",
      title: "Prediction meets target at the joint",
      body: "This is the shape every JEPA inherits: a Y. On the left branch, the predictor takes the latent z_t and an action block a_t and outputs ẑ_{t+1}. On the right, a ghost of the same encoder — the target encoder, an exponential moving average of the context weights, cut off from gradients by a stop-gradient gate — turns the target observation into z⁺_{t+1}. The pink prediction beam enters the diamond from the left, the slate target beam enters it from the right, and the loss ‖ẑ_{t+1} − z⁺_{t+1}‖² is read where they meet. In classic JEPA (I-JEPA, V-JEPA) this EMA ghost is the anti-collapse machinery. LeWM's bet is that it can delete the ghost from training: gradients flow through every component, and SIGReg does the steadying instead. The ghost stays on the sculpture as the family's inheritance.",
      detail:
        "Left branch: ẑₜ₊₁ = pred(zₜ, aₜ) · 6 layers · 16 heads · causal over 3 frames · AdaLN action conditioning · ≈10M params · Right branch (classic JEPA): θ̄ ← m·θ̄ + (1−m)·θ, stop-gradient, no backward pass · LeWM: no EMA, no stop-gradient — both branches are the same encoder and the predictor is trained end to end; the ghost is shown for lineage",
      legend: [predictor, targetGhost, goal, encoder],
    },
    {
      id: "sigreg",
      probe: "sigreg",
      kicker: "SIGReg · scrubbable",
      title: "Two losses. One dial.",
      body: "A prediction loss alone collapses: the encoder can map every frame to the same vector, the prediction matches the target and the world model learns nothing. Watch the tug-of-war — the latent cloud shrinks while the diamond slides toward the predictor, prediction and target drifting together into the same constant. The slate ghost flares and yanks the diamond back; in classical JEPA that is the EMA target encoder's job. LeWM gives the job to SIGReg instead. It projects the batch of latents onto 1,024 random unit directions and runs a one-dimensional Epps–Pulley normality test on each projection; by Cramér–Wold, matching every marginal makes the cloud isotropic Gaussian. Drag λ to zero: the cloud collapses to a point and the diamond stays pinned against the predictor, because nothing is holding the ghost any more. At λ = 0.1 the cloud blooms into a bell and the target springs back.",
      detail:
        "L = L_pred + λ·SIGReg(Z) · λ = 0.1 · M = 1024 random unit directions · Epps–Pulley statistic comparing the empirical characteristic function φ_N(t) with N(0,1), Gaussian weight, trapezoid quadrature · Cramér–Wold ⇒ full joint match · no EMA, no stop-gradient, no schedules · only λ needs tuning — bisection in O(log n) vs PLDM's seven-term, O(n⁶) search",
      legend: [sigreg, targetGhost, latent, predictor],
    },
    {
      id: "plan",
      probe: "cem",
      kicker: "Planning · scrubbable",
      title: "Plan in imagination, act in the world",
      body: "Encode the current frame as z_t. Then let the Cross-Entropy Method search action sequences entirely inside the frozen model: 300 candidate plans per iteration; each is rolled out five steps through the predictor and scored by ‖ẑ_H − z_g‖² against the target branch's embedding z_g at the joint crystal; the 30 lowest-cost plans become elites and refit the sampling distribution. Up to thirty iterations on PushT, ten elsewhere. The optimized sequence is executed and the model re-plans from the next real observation. Scrub iterations: at one, pink threads scatter around the joint; at thirty they have collapsed onto a single beam — and the whole search runs in under a second.",
      detail:
        "CEM: 300 samples · 30 elites · ≤30 iterations (PushT), 10 elsewhere · horizon H = 5 latent steps = 25 environment steps · cost = ‖ẑ_H − z_g‖² · receding-horizon MPC · planner never updates model weights · <1 s per plan; up to 48× faster than DINO-WM with ~200× fewer tokens",
      legend: [futures, goal, predictor, targetGhost],
    },
    {
      id: "physics",
      kicker: "What the latent knows",
      title: "The latent space knows physics",
      body: "No one hands LeWM positions, angles or velocities. Yet linear probes on its 192-dimensional latents read the PushT agent's location with r = 0.974, the block's location at r = 0.986, and even the block's angle at r = 0.902 — competitive with frozen DINOv2 features. A decoder trained only after training reconstructs frames from a single latent. Latent paths straighten over training without being asked to. And in a violation-of-expectation test, teleporting an object produces a surprise spike (p < 0.01 in all three environments) while suddenly recolouring it barely registers: the model is tracking physics, not paint.",
      detail:
        "PushT linear probes, r: agent location 0.974 · block location 0.986 · block angle 0.902 (MLP probes: 0.998 / 0.999 / 0.990) · decoder is diagnostic only, never in the training loop · violation of expectation: teleport significant on TwoRoom, PushT, OGBench-Cube; colour change weak / not significant · temporal latent path straightening is emergent · t-SNE shows spatial neighbourhoods preserved",
      legend: [encoder, latent],
    },
    {
      id: "arenas",
      kicker: "Four arenas",
      title: "Small model, competitive plans",
      body: "LeWM is tested on four raw-pixel control tasks: PushT (2D block pushing), OGBench-Cube (3D robot-arm manipulation), TwoRoom (2D navigation) and Reacher (two-joint reaching). Against PLDM — the other end-to-end pixel JEPA world model, which carries a seven-term loss — LeWM gains 18% planning success on PushT and beats it on Reacher. Against DINO-WM, which freezes a DINOv2 encoder, it stays competitive: ahead on PushT even against DINO-WM with extra proprioception, slightly behind on the visually richer Cube. It is weakest on TwoRoom, where SIGReg's high-dimensional Gaussian prior fights a very low-dimensional world.",
      detail:
        "PushT: 20k expert episodes (avg 196 steps) · OGBench-Cube: 10k × 200 · TwoRoom: 10k (avg 92 steps, history 1) · Reacher: 10k × 200 · all world models trained 10 epochs per dataset · baselines: PLDM, DINO-WM, goal-conditioned BC, GCIQL, GCIVL · 50-step planning budget, goals sampled 25 steps ahead",
      legend: [futures, encoder, predictor],
    },
    {
      id: "ledger",
      kicker: "Truth vs. number",
      title: "What fifteen million buys",
      body: "LeWM is not a foundation model and does not pretend to be: a fifteen-million-parameter encoder and predictor, trained ten epochs per dataset on one GPU in a few hours. Its wagers are that the objective, not raw scale, was the bottleneck — two clean losses, one effective hyperparameter, no heuristics — and that a compact latent is a better place to plan than a pixel-accurate one. It still needs offline, reward-free trajectories with action labels and decent coverage; its planning horizon is short; low-diversity worlds strain the Gaussian prior. The paper's contribution is a minimal stable recipe, not a wholly new objective — an honest reading its authors made explicit in review.",
      detail:
        "≈15M parameters: encoder ≈5M (ViT-Tiny/14) + predictor ≈10M · 10 epochs per dataset · single GPU, a few hours · 192-d latent · action labels required (inverse dynamics is listed as future work) · only one effective loss hyperparameter, down from six in the previous end-to-end pixel JEPA (PLDM's seven-term loss) · code MIT · paper CC BY 4.0",
      legend: [latent, predictor, encoder, targetGhost, futures],
    },
  ],
  lead: "LeWorldModel is a 15-million-parameter world model that learns from raw pixels with two loss terms and no training heuristics. An encoder squeezes each frame into a 192-dimensional latent; a predictor imagines the next latent from the current one and an action; a Gaussian regularizer keeps the latent space from collapsing. Planning happens entirely inside that imagination, and it takes under a second.",
  formula: {
    label: "The whole objective",
    segments: [
      { text: "zₜ = enc(oₜ)", tone: "group-b" },
      { text: "→", tone: "op" },
      { text: "ẑₜ₊₁ = pred(zₜ, aₜ)", tone: "group-a" },
      { text: "→", tone: "op" },
      { text: "L = ‖ẑₜ₊₁ − zₜ₊₁‖² + λ · SIGReg(Z)", tone: "plain" },
    ],
    foot: "Encoder and predictor are trained jointly, end to end, with no EMA, no stop-gradient, no pretrained backbone, no reconstruction and no reward. SIGReg projects the latent batch onto 1,024 random unit directions and tests each one-dimensional projection against a standard Gaussian with the Epps–Pulley statistic; by Cramér–Wold, matching every marginal matches the joint distribution. λ = 0.1 is the only effective hyperparameter.",
  },
  ideas: [
    {
      number: "01",
      title: "Two terms, no heuristics",
      body: "Earlier end-to-end pixel JEPA world models leaned on six or seven loss terms, EMA target encoders, stop-gradients or frozen foundation backbones to avoid collapse. LeWM keeps a next-embedding squared error plus one regularizer. Its training curves drop smoothly and monotonically where PLDM's seven-term loss is noisy and non-monotone.",
    },
    {
      number: "02",
      title: "A Gaussian prior with a proof",
      body: "SIGReg comes from LeJEPA's theory: an isotropic Gaussian is the embedding distribution that minimises worst-case downstream prediction risk. Projecting onto random directions and running Epps–Pulley tests keeps the computation linear in batch size and dimension. Because only λ matters, tuning is a bisection instead of a six-dimensional grid search.",
    },
    {
      number: "03",
      title: "Imagination is cheaper than pixels",
      body: "Planning optimises a five-step action sequence against a latent goal cost with the Cross-Entropy Method, never touching pixels until the next observation arrives. At 15M parameters — and roughly 200× fewer tokens than a patch-level DINO-WM — LeWM plans in under a second, up to 48× faster than the foundation-feature baseline.",
    },
  ],
  chart: {
    kind: "share",
    index: "01",
    eyebrow: "Where the fifteen million live",
    heading: "One small encoder, one slightly larger predictor.",
    ariaLabel:
      "Parameter split of LeWM: predictor about 10 million parameters, 66.7 percent; encoder about 5 million parameters, 33.3 percent; about 15 million total.",
    segments: [
      { label: "Predictor · 6 layers, 16 heads, AdaLN actions", value: "≈10M", share: 66.7, color: "#a79bff" },
      { label: "Encoder · ViT-Tiny/14, 12 layers", value: "≈5M", share: 33.3, color: "#7fe3dc" },
    ],
    notes: [
      {
        label: "How the count reads",
        text: "About 15M parameters in total: a ViT-Tiny/14 encoder of roughly 5M (12 layers, 3 heads, hidden width 192, 14-pixel patches) and a six-layer, sixteen-head predictor of roughly 10M. The lightweight decoder used to visualise latents is trained after the fact and is not part of LeWM. Both encoder and predictor — including their projection heads — are trained jointly from random initialisation.",
      },
      {
        label: "What it buys",
        text: "Training fits on a single GPU in a few hours at ten epochs per dataset. At planning time the encoder emits one 192-d vector per frame instead of the thousands of patch tokens a frozen DINOv2 backbone produces, and the full CEM search finishes in under a second — up to 48× faster than DINO-WM while staying competitive on most tasks.",
      },
    ],
  },
  specs: [
    { label: "Model", value: "LeWM · LeWorldModel" },
    { label: "Authors", value: "Maes · Le Lidec · Scieur · LeCun · Balestriero" },
    { label: "Institutions", value: "Mila / Université de Montréal · NYU · Samsung SAIL · Brown" },
    { label: "Released", value: "13 March 2026", note: "arXiv:2603.19312v1; v3 3 June 2026" },
    { label: "Parameters", value: "≈15M", note: "encoder ≈5M + predictor ≈10M" },
    {
      label: "Encoder",
      value: "ViT-Tiny/14 · 12 layers · 3 heads",
      note: "hidden 192 · 224×224 frames · 16×16 patches · [CLS] → 1-layer MLP + BatchNorm",
    },
    { label: "Latent", value: "192-d" },
    {
      label: "Predictor",
      value: "6 layers · 16 heads · ≈10M",
      note: "causal over 3 frames · AdaLN action conditioning · 10% dropout",
    },
    {
      label: "Objective",
      value: "L_pred + λ·SIGReg",
      note: "λ = 0.1 · M = 1024 random directions · Epps–Pulley statistic · no EMA / stop-grad / pretrained encoder",
    },
    {
      label: "Temporal setup",
      value: "frame-skip 5",
      note: "4-frame sub-trajectories · 4 action blocks of 5 steps · batch 128",
    },
    {
      label: "Planning",
      value: "CEM + MPC",
      note: "300 samples · 30 elites · horizon 5 (25 env steps) · ≤30 iterations on PushT, 10 elsewhere",
    },
    {
      label: "Planning cost",
      value: "< 1 s per plan",
      note: "up to 48× faster than DINO-WM · ~200× fewer tokens",
    },
    {
      label: "Environments",
      value: "PushT · OGBench-Cube · TwoRoom · Reacher",
      note: "PushT 20k episodes · 10k each for the rest · 10 epochs per dataset",
    },
    {
      label: "Training compute",
      value: "Single GPU · a few hours",
      note: "all components trained end to end from raw pixels",
    },
    {
      label: "Probing · PushT",
      value: "r 0.974 / 0.986 / 0.902",
      note: "linear probes on 192-d latents: agent location · block location · block angle",
    },
    {
      label: "Surprise test",
      value: "Teleport ↑, recolour ≈",
      note: "violation of expectation significant (p < 0.01) for physical teleports, not for colour changes",
    },
    { label: "Code license", value: "MIT", note: "paper CC BY 4.0 · checkpoints and datasets on Hugging Face" },
  ],
  sources: [
    {
      label: "LeWorldModel: Stable End-to-End Joint-Embedding Predictive Architecture from Pixels",
      href: "https://arxiv.org/abs/2603.19312",
      note: "Maes, Le Lidec, Scieur, LeCun, Balestriero · 13 March 2026 (v3 3 June 2026) · method, architecture, ablations, probing, violation of expectation",
    },
    {
      label: "LeWM — project page",
      href: "https://le-wm.github.io/",
      note: "Authors, abstract, physical latent probing table, latent visualisations",
    },
    {
      label: "lucas-maes/le-wm — official code, checkpoints & data",
      href: "https://github.com/lucas-maes/le-wm",
      note: "MIT-licensed reference implementation built on stable-worldmodel",
    },
    {
      label: "LeJEPA: Provable and Scalable Self-Supervised Learning Without the Heuristics",
      href: "https://arxiv.org/abs/2511.08544",
      note: "Balestriero & LeCun · isotropic Gaussian optimality and SIGReg (Epps–Pulley on random projections) used by LeWM",
    },
    {
      label: "DINO-WM: World Models on Pre-trained Visual Features enable Zero-shot Planning",
      href: "https://arxiv.org/abs/2411.04983",
      note: "Zhou, Pan, LeCun, Pinto · foundation-feature world-model baseline used for planning-speed comparisons",
    },
    {
      label: "Learning from Reward-Free Offline Data: A Case for Planning with Latent Dynamics Models (PLDM)",
      href: "https://arxiv.org/abs/2502.14819",
      note: "Sobal et al. · end-to-end PLDM baseline with a seven-term loss",
    },
    {
      label: "stable-worldmodel — LeWM's evaluation and data ecosystem",
      href: "https://github.com/galilai-group/stable-worldmodel",
      note: "Environments, planning harness and baselines behind the paper's results",
    },
  ],
  disclaimer:
    "Sources accessed 29 December 2026. Figures and quoted results follow the LeWorldModel paper (arXiv:2603.19312v3), its project page and official code. LeWM is an academic model by Maes, Le Lidec, Scieur, LeCun and Balestriero; this is an independent, unofficial exhibit.",
  truth: {
    literal:
      "Encoder ViT-Tiny/14 (12 layers, 3 heads, hidden 192, patch 14) → 192-d [CLS] state via a one-layer MLP + BatchNorm; predictor 6 layers, 16 heads, AdaLN action conditioning, causal over 3 frames; ≈5M + ≈10M ≈ 15M parameters; two loss terms L_pred + λ·SIGReg with λ = 0.1, M = 1024 random directions and the Epps–Pulley test; frame-skip 5; CEM 300 samples, 30 elites, horizon 5, ≤30 iterations; PushT linear probes r = 0.974 / 0.986 / 0.902; planning under 1 s, up to 48× faster than DINO-WM. The slate-blue ghost target encoder (EMA copy of the encoder, stop-gradient) is the classical I-JEPA / V-JEPA branch, shown for lineage and contrast: LeWM itself trains every component jointly without EMA or stop-gradient and relies on SIGReg to prevent collapse.",
    metaphor:
      "The armillary globe, Gaussian cloud, rose slice rings, bell-curve comb, filmstrip, twelve-ring encoder mast, six-ring predictor gimbal, action cubes, pink candidate threads, four latent orbs, loss-joint diamond, slate ghost spring with its blurred echoes and stop-gradient gate are sculptural encodings of counts, distributions and topology — not literal shapes, wiring or speeds. Thirty-six threads stand in for 300 candidate plans; the collapse tug (cloud shrinking, diamond sliding toward the predictor, ghost flaring and yanking it back) dramatises anti-collapse intuition — in LeWM the restoring force is the λ·SIGReg term, not an EMA target; probe values are the paper's PushT linear-probe r scores, and timings are paper-reported, not measured here.",
  },
};
