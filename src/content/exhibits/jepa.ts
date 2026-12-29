import { getExhibit } from "../gallery";
import type { ExhibitContent } from "../types";

const exhibit = getExhibit("jepa");

if (!exhibit) {
  throw new Error("JEPA exhibit metadata is missing.");
}

const encoder = { color: "#7fe3dc", label: "Context encoder f_θ · live weights" };
const ghost = { color: "#93a9df", label: "Target encoder · EMA ghost · stop-gradient" };
const prediction = { color: "#a79bff", label: "Predictor · bridges the branches" };
const embedding = { color: "#ece7dc", label: "Embeddings · joint diamond" };
const sigreg = { color: "#ff8b78", label: "SIGReg · projection slices & Gaussian judge" };

export const jepa: ExhibitContent = {
  exhibit,
  chapters: [
    {
      id: "overview",
      kicker: "The whole object",
      title: "JEPA is a Y",
      body: "One observation enters at the bottom and splits into two branches. On the left, the live cyan context encoder feeds a violet predictor that produces a prediction ẑ. On the right, the slate ghost is the target encoder — an exponential moving average of the same weights, frozen under stop-gradient — reading the target view and producing z⁺. Both beams rise into the Gaussian lens and meet at the diamond: the loss joint, where ‖ẑ − z⁺‖² is read inside the embedding cloud. The rose slices around the lens are SIGReg, the statistical judge LeJEPA uses to keep that cloud isotropic Gaussian. Prediction is the easy half; the whole architecture exists to stop the two branches collapsing onto the same constant.",
      detail:
        "JEPA = Joint-Embedding Predictive Architecture · loss = ‖pred(z_c) − sg(z⁺_t)‖² in representation space · classic anti-collapse: EMA target encoder + stop-gradient (+ variance terms, prototypes, registers) · LeJEPA anti-collapse: SIGReg, λ = 0.05, 1024 random directions",
      legend: [encoder, ghost, prediction, embedding, sigreg],
    },
    {
      id: "views",
      kicker: "Views",
      title: "One observation, two views",
      body: "Both branches start from the same input, seen differently. I-JEPA takes one image and masks it: a context block — or several — goes to the context encoder, while target blocks become the prediction targets. V-JEPA does the same to video, masking spatio-temporal tubes; V-JEPA 2 scales it to web video and adds an action-conditioned stage for planning. LeJEPA's multi-view variant hands every view to one encoder: two global crops at 224 pixels and six local crops at 96. What stays constant across the family is the role of the two inputs: the context view is what you predict from; the target view is what you predict to.",
      detail:
        "I-JEPA: context block + target blocks from one image (ViT-H/14, 16 A100s, under 72 h) · V-JEPA: spatio-temporal tube masks in video · V-JEPA 2: over 1M hours of internet video; V-JEPA 2-AC adds under 62 h of DROID robot video for planning · LeJEPA: 8 crops = 2 global 224² + 6 local 96²",
      legend: [encoder, ghost, embedding],
    },
    {
      id: "target",
      kicker: "The ghost",
      title: "The EMA target encoder",
      body: "The right spring is the signature prop of JEPA. It is not a second trained network: it is a slow copy of the context encoder, updated by exponential moving average, θ̄ ← m·θ̄ + (1−m)·θ. The target view flows through it on the right-hand branch, passes a stop-gradient gate — no gradient ever flows back through this path — and arrives at the joint as z⁺. Why the asymmetry? Because a predictor chasing its own live output can satisfy the loss by flattening everything into a constant. Freezing the target gives the context branch a slowly moving goalpost that cannot chase it back. I-JEPA and V-JEPA keep this ghost in every layer of their recipes.",
      detail:
        "θ̄ ← m·θ̄ + (1−m)·θ (EMA) · stop-gradient: ∂L/∂z⁺ = 0, no backward pass through the target encoder · target view → target encoder → z⁺ → joint · classic family: I-JEPA (2023), V-JEPA (2024), V-JEPA 2 (2025) · LeJEPA deletes the ghost entirely",
      legend: [ghost, embedding],
    },
    {
      id: "predict",
      kicker: "Predictor & joint",
      title: "The predictor bridges the branches",
      body: "On the left branch the context encoder produces z_c. A predictor — typically a narrow transformer, sometimes sharing weights with the encoder — receives z_c plus optional mask or action tokens, and outputs the predicted target representation ẑ. In this sculpture the violet rings ride the context branch; in action-conditioned world models such as V-JEPA 2-AC and LeWM the same rings take action blocks as well. The prediction beam reaches the diamond from the left while the ghost's target beam arrives from the right. The loss is read at that joint: squared distance in representation space, ‖ẑ − z⁺‖². No pixels are ever reconstructed. The lens around the diamond shows the distribution those embeddings must inhabit if the model is to stay useful — the subject of the last three stops.",
      detail:
        "I-JEPA predictor: narrow ViT conditioned on context and target positional tokens · V-JEPA 2-AC: predictor conditioned on actions · loss: ‖ẑ − sg(z⁺)‖² in representation space · no pixel decoder, no reward, no labels · left beam = prediction (violet), right beam = target (slate), joint diamond = bone-white loss site",
      legend: [prediction, encoder, ghost, embedding],
    },
    {
      id: "collapse",
      kicker: "The failure mode",
      title: "Collapse, and the yank",
      body: "Everything weird about JEPA is anti-collapse engineering. Let the branches chase each other and the easiest solution is to agree: prediction and target drift toward the same constant, the loss falls to zero, and the encoder learns nothing. Watch it happen — the cloud shrinks, the diamond slides down the left branch toward the predictor, and prediction and target meet in the middle. Then the slate ghost flares, fires its pulses and yanks the diamond back into the lens. That is the classic rescue: a frozen, slow-moving target the prediction cannot drag along. VICReg added explicit variance and covariance terms against the same failure; other recipes used prototypes or register tokens. LeJEPA's answer is different — keep both branches live and regularise the embedding distribution directly.",
      detail:
        "Collapse: both branches emit a constant → zero prediction loss, zero information · classic toolkit: EMA target encoder, stop-gradient, predictor asymmetry, VICReg variance and covariance terms, prototypes, register tokens · the demonstration loops here: cloud shrinks, diamond drifts toward the predictor, the ghost flares and pulls it back",
      legend: [ghost, prediction, embedding],
    },
    {
      id: "sigreg",
      probe: "slice",
      kicker: "SIGReg · scrubbable",
      title: "The lens: a Gaussian judge",
      body: "LeJEPA asks what distribution embeddings should follow and answers: the isotropic Gaussian — the unique distribution that minimises worst-case bias and variance for downstream probes. SIGReg makes the embeddings match it. Pick 1,024 random unit directions in embedding space, project the batch onto each one, and run a univariate Epps–Pulley normality test comparing the empirical characteristic function with the standard normal's. By the Cramér–Wold theorem, matching every one-dimensional marginal means matching the full distribution. Scrub the slice: the rose ring is one sampled direction, the histogram is the projection along it, the lens is the target and the cloud is the model's current claim to it. Unlike the ghost, SIGReg comes with a proof and needs no stop-gradient.",
      detail:
        "SIGReg(Z) = (1/M) Σ_m T(Z·u_m) · M = 1024 unit directions on the sphere · T = Epps–Pulley statistic on the empirical characteristic function, Gaussian weight, trapezoid quadrature at 17 knots · directional tests + Cramér–Wold (union–intersection) ⇒ consistent test of P = N(0, I) · linear time and memory · moments are unstable, CDFs impractical, characteristic functions identifiable",
      legend: [sigreg, embedding],
    },
    {
      id: "balance",
      probe: "lambda",
      kicker: "The single dial",
      title: "Delete the ghost",
      body: "The LeJEPA objective is one line: L = (1−λ)·L_pred + λ·SIGReg(Z). With SIGReg holding the distribution, the EMA ghost and its stop-gradient gate are no longer needed: in LeJEPA's image pipeline the predictor, teacher, stop-gradient, prototypes and register tokens all go, and the encoder is trained with plain multi-view prediction toward the mean of the global views. λ is the only hyperparameter. At λ = 0 the prediction term wins, the cloud collapses to a point and the diamond stays pinned to the predictor. At λ = 0.05 the cloud is isotropic and the branches stay useful. Push λ higher and the Gaussian term dominates while prediction slackens. The paper's ablations are flat across wide ranges of λ, slices, knots, batch size and views.",
      detail:
        "L = (1−λ)·L_pred + λ·SIGReg(Z) · λ = 0.05 default · 17 quadrature knots · 1024 slices · batch ≥ 128 · recommended V_g = 2, V_l = 8 · ViT-L/14 ImageNet-1k ablations: 71.8–75.0% linear across Epps–Pulley settings, 72.2–75.7% across batch / views / projector / register settings — no collapse · LeJEPA removes the predictor, EMA teacher, stop-gradient, prototypes and register tokens",
      legend: [prediction, sigreg, embedding],
    },
    {
      id: "ledger",
      kicker: "The family album",
      title: "From the Y to the Gaussian",
      body: "JEPA began as a position paper (LeCun, 2022) and became a family. I-JEPA (2023) learned image representations from context-to-target block prediction with an EMA target encoder; V-JEPA (2024) moved the same objective to video; V-JEPA 2 (2025) scaled it past a million hours of internet video and added V-JEPA 2-AC, which plans on real robot arms after under 62 hours of unlabeled data. LeJEPA (2025) closed the theoretical loop: prove the Gaussian optimum, enforce it with SIGReg, drop the ghost. Its receipts: a 79% ImageNet-1k linear probe with a frozen ViT-H/14, 60.95% 10-shot transfer averaged over eight datasets (I-JEPA: 60.51% at three times the epochs), and a 1.8B-parameter ViT-g training stably with one hyperparameter.",
      detail:
        "JEPA (LeCun 2022 position paper) → I-JEPA (Assran et al. 2023, CVPR) → V-JEPA (Bardes et al. 2024) → V-JEPA 2 (Assran et al. 2025: >1M hours video; 77.3 top-1 Something-Something v2; 39.7 recall-at-5 Epic-Kitchens-100; V-JEPA 2-AC < 62 h DROID) → LeJEPA (Balestriero & LeCun 2025: 79.0% ImageNet-1k linear with ViT-H/14; 60+ architectures; 1.8B parameters)",
      legend: [encoder, ghost, prediction, sigreg, embedding],
    },
  ],
  lead: "JEPA — the Joint-Embedding Predictive Architecture — predicts in representation space instead of pixels. One observation splits into two branches: a live context encoder with a predictor, and an EMA ghost of that encoder under stop-gradient, with loss read where prediction and target meet. Everything strange about the family — momentum targets, stopped gradients, variance terms, SIGReg — exists to keep that Y from collapsing into a single constant.",
  formula: {
    label: "The Y in one line",
    segments: [
      { text: "pred(z_c)", tone: "group-a" },
      { text: "→", tone: "op" },
      { text: "z⁺ = sg(enc_EMA(t))", tone: "group-b" },
      { text: "→", tone: "op" },
      { text: "L = ‖ẑ − z⁺‖²", tone: "plain" },
    ],
    foot: "Classic JEPA reads its loss at the joint between a prediction and a stop-gradient, EMA-updated target. LeJEPA deletes the ghost and adds λ·SIGReg(Z), λ = 0.05: the embeddings themselves are pushed toward an isotropic Gaussian, which provably prevents collapse without any heuristic.",
  },
  ideas: [
    {
      number: "01",
      title: "Predict, don't reconstruct",
      body: "Predicting pixels spends capacity on texture, lighting and noise the agent never needs. JEPA predicts only the representation of the target — the features the encoder keeps — so the model can ignore unpredictable detail and focus on what matters for control and recognition.",
    },
    {
      number: "02",
      title: "The ghost is an anti-collapse device",
      body: "An EMA target encoder under stop-gradient is not there to add information; it is there to stop the predictor from chasing its own live output into a constant. I-JEPA and V-JEPA keep the ghost, VICReg adds variance and covariance terms — each is a different patch for the same collapse risk.",
    },
    {
      number: "03",
      title: "LeJEPA replaces the patches with a proof",
      body: "SIGReg projects embeddings onto 1,024 random directions and tests each one-dimensional marginal for standard normality with the Epps–Pulley statistic. Matching all marginals matches the full distribution; that single regulariser lets LeJEPA delete the EMA teacher, stop-gradient, predictor, prototypes and register tokens.",
    },
  ],
  chart: {
    kind: "bars",
    index: "01",
    eyebrow: "LeJEPA · frozen linear probe · ImageNet-1k",
    heading: "Three backbones, one recipe, no ghost.",
    ariaLabel:
      "ImageNet-1k linear-probe accuracy: LeJEPA ViT-H/14 79.0 percent, ConvNeXtV2-H 78.5 percent, ViT-L 77.1 percent.",
    segments: [
      { label: "LeJEPA · ViT-H/14 · 79.0% linear", value: "79.0%", ratio: 1, color: "#ece7dc", meta: "headline · frozen backbone" },
      { label: "LeJEPA · ConvNeXtV2-H · 78.5% online linear", value: "78.5%", ratio: 0.994, color: "#7fe3dc", meta: "0.66B params · 100 epochs" },
      { label: "LeJEPA · ViT-L · 77.1% online linear", value: "77.1%", ratio: 0.976, color: "#93a9df", meta: "0.3B params · 100 epochs" },
    ],
    notes: [
      {
        label: "What the bars are",
        text: "Frozen-backbone linear-probe accuracy on ImageNet-1k after LeJEPA pretraining with one recipe across three different backbones. The abstract headline is 79% with ViT-H/14; ViT-L (0.3B) and ConvNeXtV2-H (0.6B) reach 77.1% and 78.5% with online linear probes after 100 epochs.",
      },
      {
        label: "The rest of the family",
        text: "I-JEPA (2023) trained a ViT-H/14 on ImageNet with 16 A100s in under 72 hours. V-JEPA (2024) learned from 2 million videos; V-JEPA 2 (2025) scaled to over a million hours of internet video, reaching 77.3 top-1 on Something-Something v2 and 39.7 recall-at-5 on Epic-Kitchens-100, and its action-conditioned variant V-JEPA 2-AC planned on real Franka arms after under 62 hours of DROID data. LeJEPA's own evidence: 60.95% 10-shot average over 8 datasets (vs 60.51% for I-JEPA at 3× the epochs), 50 timm models at 91.5–95% on ImageNet-10, stable ViT-g training at 1.8B, and a training loss that correlates with downstream accuracy (Spearman ≈ 85%, up to 99% reweighted).",
      },
    ],
  },
  specs: [
    { label: "Architecture", value: "JEPA · Joint-Embedding Predictive Architecture" },
    { label: "Lineage", value: "JEPA (2022) → I-JEPA (2023) → V-JEPA (2024) → V-JEPA 2 (2025) → LeJEPA (2025)" },
    { label: "Authors", value: "Assran et al. (I-JEPA, V-JEPA 2) · Bardes et al. (V-JEPA, VICReg) · Balestriero & LeCun (LeJEPA)" },
    { label: "Institutions", value: "Meta-FAIR · NYU · Brown · Mila" },
    {
      label: "Classic objective (I-JEPA / V-JEPA)",
      value: "‖pred(z_context) − sg(z⁺_target)‖²",
      note: "target encoder is an EMA copy of the context encoder under stop-gradient · no pixel reconstruction",
    },
    {
      label: "Predictor",
      value: "Narrow transformer on the context branch",
      note: "conditioned on context and target positional tokens; V-JEPA 2-AC conditions on actions",
    },
    {
      label: "I-JEPA",
      value: "ViT-H/14 · 2023",
      note: "context block predicts target blocks from one image · trained on 16 A100s in under 72 h · EMA target",
    },
    {
      label: "V-JEPA",
      value: "Video · 2M videos · 2024",
      note: "spatio-temporal tube masking · feature prediction only",
    },
    {
      label: "V-JEPA 2",
      value: ">1M hours video · 2025",
      note: "77.3 top-1 Something-Something v2 · 39.7 recall-at-5 Epic-Kitchens-100 · V-JEPA 2-AC: <62 h DROID robot data, zero-shot arm planning",
    },
    {
      label: "LeJEPA objective",
      value: "L = (1−λ)·L_pred + λ·SIGReg(Z)",
      note: "λ = 0.05 · 1024 random unit directions · Epps–Pulley statistic · 17 quadrature knots",
    },
    {
      label: "LeJEPA views",
      value: "V = 8 · 2 global + 6 local",
      note: "global 224×224 · local 96×96 · starting recommendation V_g = 2, V_l = 8, batch ≥ 128",
    },
    {
      label: "LeJEPA prediction loss",
      value: "L_pred = (1/V) Σ‖z_v − μ‖²",
      note: "μ = mean of the two global-view embeddings · all views predict μ",
    },
    {
      label: "LeJEPA · ImageNet-1k",
      value: "79.0% linear · ViT-H/14",
      note: "ViT-L 77.1% and ConvNeXtV2-H 78.5% online linear after 100 epochs",
    },
    {
      label: "LeJEPA · few-shot",
      value: "60.95% · 10-shot avg",
      note: "8 datasets · ViT-L 304M, 100 epochs vs 60.51% for I-JEPA ViT-H 632M, 300 epochs; all-data 79.48% vs 78.50%",
    },
    {
      label: "LeJEPA · stability",
      value: "50 timm models · 1.8B ViT-g",
      note: "8 model families · 91.5–95% frozen linear on ImageNet-10 · ViT-g trains stably",
    },
    {
      label: "Removed by LeJEPA",
      value: "EMA teacher · stop-gradient · predictor · prototypes · registers",
      note: "≈50 lines of core PyTorch · training loss tracks downstream accuracy (Spearman ≈ 85%, up to 99% reweighted)",
    },
    { label: "Paper licenses", value: "LeJEPA CC BY-SA 4.0 · other papers per arXiv" },
  ],
  sources: [
    {
      label: "Self-Supervised Learning from Images with a Joint-Embedding Predictive Architecture (I-JEPA)",
      href: "https://arxiv.org/abs/2301.08243",
      note: "Assran et al. · CVPR 2023 · context/target block prediction with an EMA target encoder and stop-gradient",
    },
    {
      label: "Revisiting Feature Prediction for Learning Visual Representations from Video (V-JEPA)",
      href: "https://arxiv.org/abs/2404.08471",
      note: "Bardes et al. · Meta FAIR, 2024 · video JEPA trained on 2 million videos with tube masking",
    },
    {
      label: "V-JEPA 2: Self-Supervised Video Models Enable Understanding, Prediction and Planning",
      href: "https://arxiv.org/abs/2506.09985",
      note: "Assran et al. · 2025 · web-scale video pretraining and V-JEPA 2-AC action-conditioned robot planning",
    },
    {
      label: "VICReg: Variance-Invariance-Covariance Regularization for Self-Supervised Learning",
      href: "https://arxiv.org/abs/2105.04906",
      note: "Bardes, Ponce, LeCun · ICLR 2022 · the variance/covariance anti-collapse alternative",
    },
    {
      label: "LeJEPA: Provable and Scalable Self-Supervised Learning Without the Heuristics",
      href: "https://arxiv.org/abs/2511.08544",
      note: "Balestriero & LeCun · 11 November 2025 · Gaussian optimality, SIGReg, Epps–Pulley, architecture and scale ablations",
    },
    {
      label: "galilai-group/lejepa — official implementation",
      href: "https://github.com/galilai-group/lejepa",
      note: "formerly rbalestr-lab/lejepa · ≈50-line core loss, minimal working example, transfer tables",
    },
    {
      label: "V-JEPA 2 project page",
      href: "https://ai.meta.com/vjepa/",
      note: "Meta FAIR · videos, code, checkpoints and robot-planning demos",
    },
  ],
  disclaimer:
    "Sources accessed 29 December 2026. Mechanisms and figures follow the I-JEPA, V-JEPA, V-JEPA 2, VICReg and LeJEPA papers; the LeJEPA numbers are from arXiv:2511.08544v3 and its official repository. JEPA is a research direction spanning several labs; this is an independent, unofficial exhibit.",
  truth: {
    literal:
      "Classic JEPA: context view → context encoder → predictor → prediction ẑ; target view → EMA copy of the encoder (θ̄ ← m·θ̄ + (1−m)·θ) under stop-gradient → target z⁺; loss ‖ẑ − z⁺‖² at the joint; no pixel reconstruction. I-JEPA (2023) ViT-H/14 trained on 16 A100s in <72 h; V-JEPA (2024) trained on 2M videos; V-JEPA 2 (2025) on >1M hours video (77.3 SSv2, 39.7 Epic-Kitchens-100 recall-at-5; V-JEPA 2-AC on <62 h DROID). LeJEPA (2025): L = (1−λ)L_pred + λ·SIGReg with λ = 0.05, 1024 random unit directions, 17-knot Epps–Pulley quadrature, 8 views (2 global 224² + 6 local 96²); 79.0% ImageNet-1k linear with frozen ViT-H/14, 77.1% ViT-L and 78.5% ConvNeXtV2-H online linear, 60.95% 10-shot average vs 60.51% for I-JEPA, 1.8B ViT-g trained stably, ~50 lines of core code; LeJEPA removes the EMA teacher, stop-gradient, predictor, prototypes and register tokens.",
    metaphor:
      "The two springs, their poles, the mosaic view frames, the stop-gradient gate, the violet predictor rings, the floating Gaussian lens with its rose slice rings and histogram, the bone diamond and the collapse tug are sculptural encodings of views, roles and counts — not literal hardware, optics or measured data. One highlighted slice stands in for 1,024 projections; the tug dramaticises the anti-collapse tug-of-war that the EMA ghost represents in classical JEPA (LeJEPA replaces that job with SIGReg); cylinder counts and distances are not to scale.",
  },
};
