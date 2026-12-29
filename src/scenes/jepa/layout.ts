import * as THREE from "three";

/* ——— Chapter order ————————————————————————————————————————— */

export const CHAPTER_IDS = [
  "overview",
  "views",
  "target",
  "predict",
  "collapse",
  "sigreg",
  "balance",
  "ledger",
] as const;

export type ChapterId = (typeof CHAPTER_IDS)[number];

/* ——— Canonical mechanism palette (shared across the gallery) ——— */

export const COLORS = {
  loop: "#a79bff", // predictor / prediction
  attention: "#7fe3dc", // encoder, vision, input frames
  residual: "#ece7dc", // embeddings / joint diamond
  indexer: "#ff8b78", // SIGReg slices + normality gauge
  ghost: "#93a9df", // EMA target encoder (cached / slowly updated state)
  dim: "#14161f",
};

/* ——— Observatory floor ————————————————————————————————————— */

export const GROUND_Y = -0.45;
export const DAIS_X = 0;
export const DAIS_Z = 0.1;
export const DAIS_RADIUS = 5.45;
export const RIM_TICKS = 64;

/* ——— The joint and its Gaussian lens ——————————————————————— */

export const JOINT_POS = new THREE.Vector3(0, 7.25, 0.1);
export const ORB_C = JOINT_POS.clone();
export const ORB_RADIUS = 2.0;
export const CLOUD_SIGMA = 0.68;
export const CLOUD_POINTS = 620;
export const SLICE_RADIUS = 2.16;
export const SLICE_COUNT = 12;
export const HIST_BARS = 25;
export const HIST_SPAN = 1.72;
export const GIMBAL_RADIUS = 2.36;

/* ——— Inputs: context view + target view ———————————————————— */

export const FRAME_SIZE = 0.95;
export const CONTEXT_FRAME_POS = new THREE.Vector3(-1.1, 1.78, 1.08);
export const TARGET_FRAME_POS = new THREE.Vector3(1.1, 1.78, 1.08);

/* ——— Two springs: the live context encoder and its EMA ghost ——— */

export const CTX_ENC_POS = new THREE.Vector3(-3.15, 4.2, 0.12);
export const GHOST_ENC_POS = new THREE.Vector3(3.15, 4.2, 0.1);
export const ENC_LAYERS = 12;
export const ENC_RADIUS = 0.32;
export const CTX_TOP = new THREE.Vector3(CTX_ENC_POS.x, CTX_ENC_POS.y + 0.78, CTX_ENC_POS.z);
export const GHOST_TOP = new THREE.Vector3(GHOST_ENC_POS.x, GHOST_ENC_POS.y + 0.78, GHOST_ENC_POS.z);

/** Context encoder → predictor → joint curve. The violet predictor rides this beam. */
export const PRED_CURVE = new THREE.QuadraticBezierCurve3(
  CTX_TOP.clone(),
  new THREE.Vector3(-1.52, 6.34, 0.1),
  JOINT_POS.clone(),
);
export const PRED_POS = PRED_CURVE.getPoint(0.52);
export const PRED_TANGENT = PRED_CURVE.getTangent(0.52).normalize();
export const PRED_RADII = [0.6, 0.54, 0.48, 0.42, 0.35, 0.27];

/** Ghost encoder → joint target curve. */
export const TARGET_CURVE = new THREE.QuadraticBezierCurve3(
  GHOST_TOP.clone(),
  new THREE.Vector3(1.5, 6.36, 0.1),
  JOINT_POS.clone(),
);
export const STOP_GRAD_T = 0.36;

/** Unit direction in which the joint diamond drifts when collapse wins. */
export const PRED_DIR = PRED_POS.clone().sub(JOINT_POS).normalize();

/* ——— Collapse tug: diamond drifts toward the predictor, the ghost yanks it back ——— */

export const TUG_PERIOD = 9.4;
export const TUG_DISTANCE = 2.05;

export type TugState = {
  drift: number;
  flare: number;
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
  if (t >= 0.6 && t < 3.5) {
    drift = smooth01((t - 0.6) / 2.9);
  } else if (t >= 3.5 && t < 4.65) {
    drift = 1;
  } else if (t >= 4.65 && t < 5.65) {
    const u = (t - 4.65) / 1.0;
    drift = (1 - smooth01(u)) * Math.cos(u * Math.PI * 1.6);
  }
  return {
    drift,
    flare: bell(t, 3.65, 4.88, 6.1),
    pull: t >= 4.4 && t < 5.9 ? 1 : 0.22 + 0.35 * Math.max(0, drift),
  };
}

/** Demo runs in overview + collapse; in balance it freezes collapsed when λ → 0. */
export function tugForChapter(
  chapter: string,
  time: number,
  spreadNow?: number,
): TugState {
  if (chapter === "overview" || chapter === "collapse") return tugDemo(time);
  if (chapter === "balance") {
    if (spreadNow !== undefined && spreadNow < 0.3) {
      return { drift: 1, flare: 0.06, pull: 0.1 };
    }
    return tugDemo(time);
  }
  return { drift: 0, flare: 0, pull: 0.2 };
}

/** Current position of the joint diamond under the collapse tug. */
export function jointPosition(drift: number, target = new THREE.Vector3()): THREE.Vector3 {
  return target.copy(JOINT_POS).addScaledVector(PRED_DIR, TUG_DISTANCE * drift);
}

/* ——— Emphasis tables ————————————————————————————————————— */

export type ComponentEmphasis = {
  frames: number;
  ctxEncoder: number;
  ghostEncoder: number;
  targetBeam: number;
  predictor: number;
  joint: number;
  cloud: number;
  slices: number;
  stopGrad: number;
};

export const COMPONENTS: Record<ChapterId, ComponentEmphasis> = {
  overview: {
    frames: 0.82,
    ctxEncoder: 0.88,
    ghostEncoder: 0.74,
    targetBeam: 0.74,
    predictor: 0.88,
    joint: 0.86,
    cloud: 0.78,
    slices: 0.42,
    stopGrad: 0.7,
  },
  views: {
    frames: 1,
    ctxEncoder: 0.72,
    ghostEncoder: 0.5,
    targetBeam: 0.14,
    predictor: 0.16,
    joint: 0.36,
    cloud: 0.24,
    slices: 0.06,
    stopGrad: 0.12,
  },
  target: {
    frames: 0.42,
    ctxEncoder: 0.3,
    ghostEncoder: 1,
    targetBeam: 1,
    predictor: 0.14,
    joint: 0.86,
    cloud: 0.38,
    slices: 0.06,
    stopGrad: 1,
  },
  predict: {
    frames: 0.34,
    ctxEncoder: 0.86,
    ghostEncoder: 0.7,
    targetBeam: 0.88,
    predictor: 1,
    joint: 1,
    cloud: 0.46,
    slices: 0.06,
    stopGrad: 0.72,
  },
  collapse: {
    frames: 0.2,
    ctxEncoder: 0.56,
    ghostEncoder: 0.92,
    targetBeam: 0.95,
    predictor: 0.88,
    joint: 1,
    cloud: 0.86,
    slices: 0.1,
    stopGrad: 0.8,
  },
  sigreg: {
    frames: 0.14,
    ctxEncoder: 0.26,
    ghostEncoder: 0.22,
    targetBeam: 0.18,
    predictor: 0.2,
    joint: 0.62,
    cloud: 1,
    slices: 1,
    stopGrad: 0.12,
  },
  balance: {
    frames: 0.24,
    ctxEncoder: 0.5,
    ghostEncoder: 0.56,
    targetBeam: 0.62,
    predictor: 0.74,
    joint: 0.92,
    cloud: 1,
    slices: 0.82,
    stopGrad: 0.5,
  },
  ledger: {
    frames: 0.62,
    ctxEncoder: 0.72,
    ghostEncoder: 0.62,
    targetBeam: 0.62,
    predictor: 0.72,
    joint: 0.72,
    cloud: 0.6,
    slices: 0.36,
    stopGrad: 0.56,
  },
};

/* ——— Camera ——————————————————————————————————————————————— */

export type CameraView = {
  position: [number, number, number];
  target: [number, number, number];
};

export const CAMERA_VIEWS: Record<ChapterId, CameraView> = {
  overview: {
    position: [3.6, 8.4, 20.2],
    target: [0.0, 4.9, 0.12],
  },
  views: {
    position: [0.2, 5.6, 15.2],
    target: [0.0, 3.35, 0.5],
  },
  target: {
    position: [4.3, 6.3, 13.4],
    target: [2.45, 5.55, 0.1],
  },
  predict: {
    position: [-0.5, 6.6, 15.3],
    target: [-0.35, 5.95, 0.1],
  },
  collapse: {
    position: [1.5, 6.7, 15.2],
    target: [0.0, 5.9, 0.1],
  },
  sigreg: {
    position: [2.4, 8.3, 11.9],
    target: [0.0, 7.25, 0.1],
  },
  balance: {
    position: [1.6, 8.0, 12.6],
    target: [0.0, 7.1, 0.1],
  },
  ledger: {
    position: [3.8, 8.7, 20.8],
    target: [0.0, 4.82, 0.12],
  },
};

const WIDE_CHAPTERS: ChapterId[] = ["overview", "ledger"];

export function getView(chapter: ChapterId, aspect: number): CameraView {
  const view = CAMERA_VIEWS[chapter];
  if (aspect >= 1.25) return view;

  const wide = WIDE_CHAPTERS.includes(chapter);
  const scale = wide
    ? Math.min(2.9, 1.3 / Math.max(0.2, aspect))
    : Math.min(2.5, 1.15 / Math.max(0.2, aspect));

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
  views: [
    {
      position: [-4.35, 3.15, 0.7],
      label: "One observation → a context view and a target view",
      color: COLORS.attention,
    },
    {
      position: [-4.35, 1.55, 0.9],
      label: "I-JEPA masks blocks · V-JEPA masks tubes · LeJEPA uses 8 crops",
      color: COLORS.residual,
    },
  ],
  target: [
    {
      position: [GHOST_ENC_POS.x, 5.62, 0.3],
      label: "Target encoder · EMA ghost of f_θ · stop-gradient · frozen",
      color: COLORS.ghost,
    },
    {
      position: [1.35, 3.3, 0.95],
      label: "θ̄ ← m·θ̄ + (1−m)·θ · no gradient flows back",
      color: COLORS.ghost,
    },
  ],
  predict: [
    {
      position: [-4.55, 9.45, 0.2],
      label: "Predictor: z_context (+ mask or action tokens) → prediction ẑ",
      color: COLORS.loop,
    },
    {
      position: [-4.55, 2.95, 0.5],
      label: "Loss at the joint: ‖ẑ − z⁺‖² · prediction meets target in the lens",
      color: COLORS.residual,
    },
  ],
  collapse: [
    {
      position: [-4.55, 9.45, 0.2],
      label: "Prediction and target drift together → collapse",
      color: COLORS.residual,
    },
    {
      position: [4.55, 9.45, 0.2],
      label: "EMA ghost flares · yanks the target back",
      color: COLORS.ghost,
      align: "left",
    },
  ],
  sigreg: [
    {
      position: [-4.35, 10.15, 0.12],
      label: "SIGReg · 1024 random directions · Epps–Pulley on each 1D marginal",
      color: COLORS.indexer,
    },
    {
      position: [-4.35, 4.3, 0.3],
      label: "By Cramér–Wold, matching marginals ⇒ isotropic Gaussian N(0, I)",
      color: COLORS.indexer,
    },
  ],
  balance: [
    {
      position: [-4.3, 9.9, 0.12],
      label: "L = (1−λ) · L_pred + λ · SIGReg(Z)",
      color: COLORS.residual,
    },
    {
      position: [-4.3, 4.5, 0.3],
      label: "λ = 0.05 default · one dial · LeJEPA then deletes the ghost",
      color: COLORS.loop,
    },
  ],
  ledger: [
    {
      position: [-4.5, 9.55, 0.2],
      label: "I-JEPA 2023 → V-JEPA 2024 → V-JEPA 2 2025 → LeJEPA 2025 · 79% IN-1k linear",
      color: COLORS.residual,
    },
  ],
};

/* ——— Probe helpers ————————————————————————————————————————— */

/** λ = lambdaT × 0.1; 0.05 is LeJEPA's default (t = 0.5). */
export function jepaLambda(lambdaT: number): number {
  return THREE.MathUtils.clamp(lambdaT, 0, 1) * 0.1;
}

/** 0 = collapsed embeddings, 1 = full isotropic Gaussian (saturates at λ = 0.05). */
export function jepaSpreadFromLambda(lambdaT: number): number {
  const t = THREE.MathUtils.clamp(jepaLambda(lambdaT) / 0.05, 0, 1);
  return t * t * (3 - 2 * t);
}

/** Active SIGReg projection direction u(t) for the slice probe. */
export function sliceDirection(t: number, target = new THREE.Vector3()): THREE.Vector3 {
  const u = THREE.MathUtils.clamp(t, 0, 1);
  const azimuth = 0.7 + u * 4.6;
  const elevation = Math.sin(u * Math.PI * 2.6 + 0.4) * 0.72;
  return target
    .set(
      Math.cos(elevation) * Math.cos(azimuth),
      Math.sin(elevation),
      Math.cos(elevation) * Math.sin(azimuth),
    )
    .normalize();
}

export function sliceIndex(t: number): number {
  return Math.round(THREE.MathUtils.clamp(t, 0, 1) * 1023) + 1;
}
