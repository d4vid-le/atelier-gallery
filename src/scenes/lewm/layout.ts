import * as THREE from "three";

/* ——— Chapter order ————————————————————————————————————————— */

export const CHAPTER_IDS = [
  "overview",
  "encode",
  "predict",
  "sigreg",
  "plan",
  "physics",
  "arenas",
  "ledger",
] as const;

export type ChapterId = (typeof CHAPTER_IDS)[number];

/* ——— Canonical mechanism palette (shared across the gallery) ——— */

export const COLORS = {
  loop: "#a79bff", // recurrent / predictive computation
  attention: "#7fe3dc", // vision, attention, encoders
  vision: "#7fe3dc",
  experts: "#f0b36a", // routed experts (unused here)
  residual: "#ece7dc", // latent state / residual stream
  indexer: "#ff8b78", // statistics / selection (SIGReg slices)
  speculation: "#ff9dbf", // imagined futures / drafter
  memory: "#6de3ae", // lookup memory (unused here)
  reuse: "#7d86b4", // cached / reused / retired state
  dense: "#c2beb3",
  dim: "#14161f",
};

/* ——— Observatory floor ————————————————————————————————————— */

export const GROUND_Y = -0.45;
export const DAIS_TOP = 0;
export const DAIS_X = 0.65;
export const DAIS_Z = 0.15;
export const DAIS_RADIUS = 7.55;

/* ——— Latent globe ————————————————————————————————————————— */

export const GLOBE_C = new THREE.Vector3(-0.35, 4.95, 0.05);
export const GLOBE_RADIUS = 1.62;
export const CLOUD_SIGMA = 0.56;
export const CLOUD_POINTS = 440;
export const HIST_BARS = 25;
export const HIST_SPAN = 1.45;
/** Projection axis for the 1D normality gauge (through the globe centre). */
export const SIG_U = new THREE.Vector3(1, 0.16, 0.3).normalize();
export const SIGMA_SHELL = 1.78;

/* ——— Encoder: filmstrip + ViT-Tiny mast ————————————————————— */

export const FRAME_POS = [
  new THREE.Vector3(-5.98, 4.14, 0.42),
  new THREE.Vector3(-5.68, 4.95, 0.54),
  new THREE.Vector3(-5.38, 5.76, 0.66),
];
export const FRAME_SIZE = 1.06;
export const ENCODER_POS = new THREE.Vector3(-3.55, 4.95, 0.2);
export const ENCODER_LAYERS = 12;
export const ENCODER_RING_RADIUS = 0.34;
export const ENCODER_BEAM_END = new THREE.Vector3(-1.95, 4.95, 0.22);

/* ——— Predictor gimbal + action bus ————————————————————————— */

export const PREDICTOR_X0 = 2.26;
export const PREDICTOR_STEP = 0.13;
export const PREDICTOR_LAYERS = 6;
export const PREDICTOR_Y = 4.97;
export const PREDICTOR_Z = 0.15;
export const PREDICTOR_RADII = [0.92, 0.79, 0.66, 0.53, 0.4, 0.28];
export const LATENT_POS = new THREE.Vector3(1.5, 4.97, 0.34);
/** Where the imagined rollouts leave the predictor. */
export const PLAN_ORIGIN = new THREE.Vector3(3.04, 4.97, 0.15);
export const GOAL_POS = new THREE.Vector3(5.86, 4.97, 0.2);

export const PLAN_BEAM_C1 = new THREE.Vector3(3.88, 5.78, 0.16);
export const PLAN_BEAM_C2 = new THREE.Vector3(4.98, 5.72, 0.18);
export const PLAN_BEAM = new THREE.CubicBezierCurve3(
  PLAN_ORIGIN.clone(),
  PLAN_BEAM_C1.clone(),
  PLAN_BEAM_C2.clone(),
  GOAL_POS.clone(),
);
export const PLAN_THREADS = 36;
export const PLAN_HORIZON = 5;

/* ——— Target branch: the JEPA "Y" and its EMA ghost ——————————— */

/** Ghost target encoder: an EMA copy of the context encoder under stop-gradient. */
export const TARGET_ENC_POS = new THREE.Vector3(7.55, 4.72, 0.1);
export const TARGET_ENC_LAYERS = 12;
export const TARGET_FRAME_POS = new THREE.Vector3(7.92, 6.36, 0.3);
export const TARGET_FRAME_SIZE = 1.0;
export const STOP_GRAD_T = 0.34;

/* ——— Collapse tug: the diamond drifts toward the predictor, the ghost yanks it back */

export const TUG_PERIOD = 9.2;
export const TUG_PULL_DISTANCE = 2.56;

export type TugState = {
  /** 0 = at rest; 1 = fully collapsed onto the predictor exit; negative = spring overshoot. */
  drift: number;
  /** Ghost flare / yank strength, 0..1. */
  flare: number;
  /** Pulse speed multiplier along the target beam. */
  pull: number;
};

function smooth01(value: number): number {
  const t = THREE.MathUtils.clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

function bell(t: number, start: number, peak: number, end: number): number {
  if (t <= start || t >= end) return 0;
  if (t < peak) return smooth01((t - start) / (peak - start));
  return 1 - smooth01((t - peak) / (end - peak));
}

export function tugDemo(time: number): TugState {
  const t = ((time % TUG_PERIOD) + TUG_PERIOD) % TUG_PERIOD;
  let drift = 0;
  if (t >= 0.5 && t < 3.4) {
    drift = smooth01((t - 0.5) / 2.9);
  } else if (t >= 3.4 && t < 4.55) {
    drift = 1;
  } else if (t >= 4.55 && t < 5.5) {
    const u = (t - 4.55) / 0.95;
    drift = (1 - smooth01(u)) * Math.cos(u * Math.PI * 1.6);
  }
  return {
    drift,
    flare: bell(t, 3.55, 4.78, 5.95),
    pull: t >= 4.3 && t < 5.75 ? 1 : 0.22 + 0.35 * Math.max(0, drift),
  };
}

/** Demo is active in overview and the SIGReg chapter; in SIGReg it freezes if λ → 0. */
export function tugForChapter(
  chapter: string,
  time: number,
  sigregSpreadValue?: number,
): TugState {
  if (chapter === "overview") return tugDemo(time);
  if (chapter === "sigreg") {
    if (sigregSpreadValue !== undefined && sigregSpreadValue < 0.3) {
      return { drift: 1, flare: 0.06, pull: 0.1 };
    }
    return tugDemo(time);
  }
  return { drift: 0, flare: 0, pull: 0.2 };
}

/* ——— Probing rig ——————————————————————————————————————————— */

export type ProbeRigSpec = {
  pod: THREE.Vector3;
  tip: THREE.Vector3;
  label: string;
  r: string;
  align?: "left";
};

export const PROBE_RIG: ProbeRigSpec[] = [
  {
    pod: new THREE.Vector3(1.0, 2.72, 1.55),
    tip: new THREE.Vector3(GLOBE_C.x + 0.55, GLOBE_C.y - 0.35, GLOBE_C.z + 0.6),
    label: "Agent location · linear probe r 0.974",
    r: "0.974",
  },
  {
    pod: new THREE.Vector3(2.25, 3.9, 1.65),
    tip: new THREE.Vector3(GLOBE_C.x + 1.05, GLOBE_C.y - 0.12, GLOBE_C.z + 0.55),
    label: "Block location · r 0.986",
    r: "0.986",
  },
  {
    pod: new THREE.Vector3(-2.05, 2.95, 1.7),
    tip: new THREE.Vector3(GLOBE_C.x - 0.78, GLOBE_C.y - 0.3, GLOBE_C.z + 0.68),
    label: "Block angle · r 0.902",
    r: "0.902",
    align: "left",
  },
];

/* ——— Four arenas: pickets on the observatory floor ————————— */

export type ArenaSpec = {
  id: "pusht" | "cube" | "tworoom" | "reacher";
  pos: [number, number, number];
  label: string;
  align?: "left";
};

export const ARENAS: ArenaSpec[] = [
  { id: "pusht", pos: [-4.65, 0, 2.75], label: "PushT · +18% success vs PLDM" },
  { id: "cube", pos: [-1.75, 0, 4.45], label: "OGBench-Cube · DINO-WM slightly ahead" },
  { id: "tworoom", pos: [1.75, 0, 4.45], label: "TwoRoom · low-diversity stress test", align: "left" },
  { id: "reacher", pos: [4.65, 0, 2.8], label: "Reacher · LeWM beats both baselines", align: "left" },
];

/* ——— Emphasis tables ————————————————————————————————————— */

export type ComponentEmphasis = {
  frames: number;
  encoder: number;
  cloud: number;
  slices: number;
  predictor: number;
  target: number;
  plan: number;
  goal: number;
  probes: number;
  arenas: number;
};

export const COMPONENTS: Record<ChapterId, ComponentEmphasis> = {
  overview: {
    frames: 0.78,
    encoder: 0.85,
    cloud: 0.9,
    slices: 0.62,
    predictor: 0.86,
    target: 0.74,
    plan: 0.8,
    goal: 0.8,
    probes: 0.34,
    arenas: 0.42,
  },
  encode: {
    frames: 1,
    encoder: 1,
    cloud: 0.42,
    slices: 0.1,
    predictor: 0.08,
    target: 0.22,
    plan: 0.04,
    goal: 0.1,
    probes: 0.04,
    arenas: 0.06,
  },
  predict: {
    frames: 0.22,
    encoder: 0.32,
    cloud: 0.72,
    slices: 0.08,
    predictor: 1,
    target: 1,
    plan: 0.26,
    goal: 0.9,
    probes: 0.04,
    arenas: 0.06,
  },
  sigreg: {
    frames: 0.18,
    encoder: 0.28,
    cloud: 1,
    slices: 1,
    predictor: 0.35,
    target: 0.6,
    plan: 0.25,
    goal: 0.9,
    probes: 0.06,
    arenas: 0.06,
  },
  plan: {
    frames: 0.14,
    encoder: 0.2,
    cloud: 0.52,
    slices: 0.06,
    predictor: 0.96,
    target: 0.36,
    plan: 1,
    goal: 1,
    probes: 0.04,
    arenas: 0.08,
  },
  physics: {
    frames: 0.14,
    encoder: 0.2,
    cloud: 1,
    slices: 0.14,
    predictor: 0.08,
    target: 0.08,
    plan: 0.05,
    goal: 0.14,
    probes: 1,
    arenas: 0.1,
  },
  arenas: {
    frames: 0.1,
    encoder: 0.12,
    cloud: 0.32,
    slices: 0.05,
    predictor: 0.06,
    target: 0.06,
    plan: 0.06,
    goal: 0.08,
    probes: 0.05,
    arenas: 1,
  },
  ledger: {
    frames: 0.5,
    encoder: 0.68,
    cloud: 0.62,
    slices: 0.42,
    predictor: 0.68,
    target: 0.58,
    plan: 0.46,
    goal: 0.52,
    probes: 0.22,
    arenas: 0.58,
  },
};

/* ——— Camera ——————————————————————————————————————————————— */

export type CameraView = {
  position: [number, number, number];
  target: [number, number, number];
};

export const CAMERA_VIEWS: Record<ChapterId, CameraView> = {
  overview: {
    position: [4.3, 10.1, 18.3],
    target: [1.0, 3.8, 0.45],
  },
  encode: {
    position: [-2.6, 6.9, 12.8],
    target: [-3.65, 4.95, 0.3],
  },
  predict: {
    position: [6.3, 6.9, 11.9],
    target: [4.5, 5.05, 0.2],
  },
  sigreg: {
    position: [4.7, 6.9, 15.7],
    target: [2.55, 4.88, 0.18],
  },
  plan: {
    position: [4.6, 7.7, 13.8],
    target: [3.25, 5.15, 0.15],
  },
  physics: {
    position: [2.6, 6.2, 11.6],
    target: [0.15, 4.72, 0.3],
  },
  arenas: {
    position: [1.4, 13.9, 21.0],
    target: [0.8, 2.1, 1.25],
  },
  ledger: {
    position: [4.5, 10.2, 18.6],
    target: [0.95, 3.75, 0.42],
  },
};

const WIDE_CHAPTERS: ChapterId[] = ["overview", "ledger", "arenas"];

export function getView(chapter: ChapterId, aspect: number): CameraView {
  const view = CAMERA_VIEWS[chapter];
  if (aspect >= 1.3) return view;

  const wide = WIDE_CHAPTERS.includes(chapter);
  const scale = wide
    ? Math.min(3.1, 1.5 / Math.max(0.2, aspect))
    : Math.min(2.6, 1.15 / Math.max(0.2, aspect));

  return {
    position: [
      view.target[0] + (view.position[0] - view.target[0]) * scale,
      view.target[1] + (view.position[1] - view.target[1]) * scale,
      view.target[2] + (view.position[2] - view.target[2]) * scale,
    ],
    target: view.target,
  };
}

/* ——— Callouts ————————————————————————————————————————————— */

export type Callout = {
  position: [number, number, number];
  label: string;
  color: string;
  align?: "left";
};

export const CALLOUTS: Partial<Record<ChapterId, Callout[]>> = {
  encode: [
    {
      position: [ENCODER_POS.x - 0.15, 6.64, 0.34],
      label: "Encoder · ViT-Tiny/14 · 12 layers · ≈5M → 192-d state z_t",
      color: COLORS.attention,
      align: "left",
    },
  ],
  predict: [
    {
      position: [2.62, 6.3, 0.3],
      label: "Predictor · 6 layers · 16 heads · causal over 3 frames · ≈10M",
      color: COLORS.loop,
    },
    {
      position: [2.62, 3.3, 0.48],
      label: "ẑₜ₊₁ = pred(zₜ, aₜ) · the prediction enters the joint from the left",
      color: COLORS.loop,
    },
    {
      position: [TARGET_FRAME_POS.x, 7.14, TARGET_FRAME_POS.z],
      label: "Target encoder · EMA ghost of f_θ · stop-gradient · feeds the joint from the right",
      color: "#93a9df",
      align: "left",
    },
  ],
  sigreg: [
    {
      position: [-3.45, 6.98, 0.2],
      label: "SIGReg · 1024 random directions · Epps–Pulley test",
      color: COLORS.indexer,
    },
    {
      position: [-3.45, 2.78, 0.82],
      label: "L = ‖ẑₜ₊₁ − z⁺ₜ₊₁‖² + λ · SIGReg(Z)",
      color: COLORS.residual,
    },
    {
      position: [TARGET_FRAME_POS.x, 7.14, TARGET_FRAME_POS.z],
      label: "EMA ghost · the classic JEPA anti-collapse pull",
      color: "#93a9df",
      align: "left",
    },
  ],
  plan: [
    {
      position: [4.45, 6.42, 0.26],
      label: "CEM · 300 plans → 30 elites · horizon 5 · 25 env steps",
      color: COLORS.speculation,
    },
    {
      position: [GOAL_POS.x, GOAL_POS.y - 1.0, GOAL_POS.z],
      label: "Loss joint · ‖ẑ_H − z_g‖² · prediction meets target",
      color: COLORS.residual,
      align: "left",
    },
  ],
  physics: PROBE_RIG.map((spec) => ({
    position: [
      spec.pod.x + (spec.align === "left" ? -0.28 : 0.28),
      spec.pod.y + 0.12,
      spec.pod.z + 0.1,
    ] as [number, number, number],
    label: spec.label,
    color: COLORS.attention,
    align: spec.align,
  })),
  arenas: [
    {
      position: [-4.65, 1.3, 2.75],
      label: "PushT · +18% planning success vs PLDM",
      color: COLORS.attention,
    },
    {
      position: [4.65, 1.3, 2.8],
      label: "Reacher · beats PLDM and DINO-WM",
      color: COLORS.attention,
      align: "left",
    },
  ],
  ledger: [
    {
      position: [-0.35, 7.2, 0.14],
      label: "≈15M parameters · 2 loss terms · 1 hyperparameter · one GPU, a few hours",
      color: COLORS.residual,
    },
  ],
};

/* ——— Probe helpers ————————————————————————————————————————— */

/** λ = sigregT × 0.2; 0.1 is the paper's default (t = 0.5). */
export function sigregLambda(sigregT: number): number {
  return THREE.MathUtils.clamp(sigregT, 0, 1) * 0.2;
}

/** 0 = collapsed cloud, 1 = full isotropic Gaussian. */
export function sigregSpread(sigregT: number): number {
  const lambda = sigregLambda(sigregT);
  const t = THREE.MathUtils.clamp(lambda / 0.1, 0, 1);
  return t * t * (3 - 2 * t);
}

/** CEM iterations 1..30 → convergence 0..1. */
export function cemConvergence(cemT: number): number {
  const t = THREE.MathUtils.clamp(cemT, 0, 1);
  return t * t * (3 - 2 * t);
}
