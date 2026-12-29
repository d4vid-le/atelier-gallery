import * as THREE from "three";

/* ——— Chapter order ————————————————————————————————————————— */

export const CHAPTER_IDS = [
  "overview",
  "encode",
  "spine",
  "memory",
  "draft",
  "local",
  "agent",
  "ledger",
] as const;

export type ChapterId = (typeof CHAPTER_IDS)[number];

/* ——— Canonical mechanism palette (shared across the gallery) ——— */

export const COLORS = {
  loop: "#a79bff", // (unused here; kept for parity)
  attention: "#7fe3dc", // local attention, vision, KV
  global: "#e3fffb", // global-attention lighthouse rings
  residual: "#ece7dc", // token stream / embeddings
  indexer: "#ff8b78", // sliding-window cage (selection)
  speculation: "#ff9dbf", // DFlash-2 drafter + darts
  reuse: "#7d86b4", // quantized weights / slate hardware
  experts: "#f0b36a", // unused: dense model
  memory: "#6de3ae",
  dim: "#14161f",
};

/* ——— Observatory floor ————————————————————————————————————— */

export const GROUND_Y = -0.45;
export const DAIS_X = 0.35;
export const DAIS_Z = 0.15;
export const DAIS_RADIUS = 6.9;
export const RIM_TICKS = 64;

/* ——— The Sliding Spire: 13 floors × [Local, Local, Local, Global] ——— */

export const SPINE_X = -0.25;
export const SPINE_Z = 0.05;
export const FLOORS = 13;
export const FLOOR_BASE_Y = 1.32;
export const FLOOR_STEP = 0.73;
export const LOCAL_OFFSETS = [0, 0.145, 0.29];
export const GLOBAL_OFFSET = 0.5;
export const LOCAL_RADIUS = 0.4;
export const GLOBAL_RADIUS = 0.66;
export const SPINE_BOTTOM_Y = 0.36;
export const SPINE_TOP_Y = FLOOR_BASE_Y + (FLOORS - 1) * FLOOR_STEP + GLOBAL_OFFSET + 0.38;

export type LayerKind = "local" | "global";

export type MuseLayer = {
  index: number;
  layer: number;
  floor: number;
  kind: LayerKind;
  y: number;
  radius: number;
};

function buildLayers(): MuseLayer[] {
  const layers: MuseLayer[] = [];
  for (let floor = 0; floor < FLOORS; floor += 1) {
    const base = FLOOR_BASE_Y + floor * FLOOR_STEP;
    for (let slot = 0; slot < 4; slot += 1) {
      const isGlobal = slot === 3;
      const index = floor * 4 + slot;
      layers.push({
        index,
        layer: index + 1,
        floor,
        kind: isGlobal ? "global" : "local",
        y: base + (isGlobal ? GLOBAL_OFFSET : LOCAL_OFFSETS[slot]),
        radius: isGlobal ? GLOBAL_RADIUS : LOCAL_RADIUS,
      });
    }
  }
  return layers;
}

export const MUSE_LAYERS = buildLayers();
export const GLOBAL_LAYER_INDICES = MUSE_LAYERS.filter((l) => l.kind === "global").map(
  (l) => l.index,
);

export function floorBaseY(floor: number): number {
  return FLOOR_BASE_Y + floor * FLOOR_STEP;
}

/* ——— Perception encoder: 50-layer ViT-G/14 lens barrel + mosaic ——— */

export const ENC_POS = new THREE.Vector3(-4.55, 3.55, 0.32);
export const ENC_LAYERS = 50;
export const ENC_BARREL_RADIUS = 0.3;
export const ENC_BARREL_HALF = 1.16;
export const MOSAIC_POS = new THREE.Vector3(-5.62, 1.95, 0.94);
export const MOSAIC_W = 1.04;
export const MOSAIC_H = 0.74;
export const BASE_COLLAR_Y = 0.98;

/** Mosaic (right edge) → encoder bottom → barrel → projection curve down to base collar. */
export const ENC_IN_CURVE = new THREE.QuadraticBezierCurve3(
  new THREE.Vector3(MOSAIC_POS.x + MOSAIC_W * 0.52, MOSAIC_POS.y + 0.1, MOSAIC_POS.z - 0.05),
  new THREE.Vector3(-5.05, 2.35, 0.6),
  new THREE.Vector3(ENC_POS.x, ENC_POS.y - ENC_BARREL_HALF - 0.06, ENC_POS.z + 0.02),
);

export const PROJECTOR_CURVE = new THREE.CubicBezierCurve3(
  new THREE.Vector3(ENC_POS.x, ENC_POS.y + ENC_BARREL_HALF + 0.1, ENC_POS.z),
  new THREE.Vector3(-3.65, 5.25, 0.7),
  new THREE.Vector3(-1.85, 2.4, 0.95),
  new THREE.Vector3(SPINE_X - 0.42, BASE_COLLAR_Y, SPINE_Z + 0.12),
);

/* ——— KV memory dial: 39 local cells clamped, 13 global spokes grow ——— */

export const DIAL_INNER_R = 1.18;
export const LOCAL_BAR_LEN = 0.56;
export const GLOBAL_BAR_MIN = 0.78;
export const GLOBAL_BAR_MAX = 4.9;
export const LOCAL_CAP_RADIUS = DIAL_INNER_R + LOCAL_BAR_LEN;
export const LOCAL_LAYERS = 39;
export const GLOBAL_LAYERS = 13;
export const SLIDING_WINDOW = 2048;
/** 2 KV heads × head_dim 128 × (K and V) × 2 bytes (BF16) = 1,024 B per token per layer. */
export const KV_BYTES_PER_TOKEN_PER_LAYER = 2 * 128 * 2 * 2;

export type MuseContextInfo = {
  tokens: number;
  globalGiB: number;
  global4BitGiB: number;
  localMiB: number;
};

export function museContextInfo(contextT: number): MuseContextInfo {
  const t = THREE.MathUtils.clamp(contextT, 0, 1);
  const tokens = 4096 * Math.pow(256, t);
  const globalBytes = tokens * GLOBAL_LAYERS * KV_BYTES_PER_TOKEN_PER_LAYER;
  const localBytes = LOCAL_LAYERS * SLIDING_WINDOW * KV_BYTES_PER_TOKEN_PER_LAYER;
  return {
    tokens,
    globalGiB: globalBytes / 2 ** 30,
    global4BitGiB: globalBytes / 4 / 2 ** 30,
    localMiB: localBytes / 2 ** 20,
  };
}

/* ——— DFlash-2 drafter pod + darts ————————————————————————— */

export const DRAFT_POS = new THREE.Vector3(1.95, 10.12, 0.15);
export const DRAFT_DARTS = 16;
export const DRAFT_FEED = new THREE.QuadraticBezierCurve3(
  new THREE.Vector3(SPINE_X + GLOBAL_RADIUS + 0.06, floorBaseY(FLOORS - 1) + GLOBAL_OFFSET, SPINE_Z + 0.02),
  new THREE.Vector3(1.05, 10.82, 0.16),
  new THREE.Vector3(DRAFT_POS.x - 0.44, DRAFT_POS.y + 0.05, DRAFT_POS.z),
);

export function draftBlock(draftT: number): number {
  return Math.max(1, Math.round(1 + THREE.MathUtils.clamp(draftT, 0, 1) * (DRAFT_DARTS - 1)));
}

/* ——— 4-bit quantization dock ——————————————————————————————— */

export const QUANT_POS = new THREE.Vector3(3.45, 0, 3.72);

/* ——— Emphasis tables ————————————————————————————————————— */

export type ComponentEmphasis = {
  encoder: number;
  mosaic: number;
  projector: number;
  tower: number;
  spine: number;
  cage: number;
  dial: number;
  drafter: number;
  quant: number;
};

export const COMPONENTS: Record<ChapterId, ComponentEmphasis> = {
  overview: {
    encoder: 0.82,
    mosaic: 0.82,
    projector: 0.78,
    tower: 0.9,
    spine: 0.7,
    cage: 0.3,
    dial: 0.5,
    drafter: 0.82,
    quant: 0.34,
  },
  encode: {
    encoder: 1,
    mosaic: 1,
    projector: 1,
    tower: 0.24,
    spine: 0.24,
    cage: 0.04,
    dial: 0.07,
    drafter: 0.08,
    quant: 0.05,
  },
  spine: {
    encoder: 0.2,
    mosaic: 0.16,
    projector: 0.16,
    tower: 1,
    spine: 0.86,
    cage: 1,
    dial: 0.24,
    drafter: 0.1,
    quant: 0.05,
  },
  memory: {
    encoder: 0.16,
    mosaic: 0.12,
    projector: 0.12,
    tower: 0.34,
    spine: 0.3,
    cage: 0.07,
    dial: 1,
    drafter: 0.08,
    quant: 0.34,
  },
  draft: {
    encoder: 0.12,
    mosaic: 0.1,
    projector: 0.1,
    tower: 0.44,
    spine: 0.3,
    cage: 0.05,
    dial: 0.1,
    drafter: 1,
    quant: 0.07,
  },
  local: {
    encoder: 0.2,
    mosaic: 0.16,
    projector: 0.16,
    tower: 0.42,
    spine: 0.32,
    cage: 0.06,
    dial: 0.62,
    drafter: 0.3,
    quant: 1,
  },
  agent: {
    encoder: 0.3,
    mosaic: 0.26,
    projector: 0.28,
    tower: 0.84,
    spine: 0.55,
    cage: 0.12,
    dial: 0.32,
    drafter: 0.72,
    quant: 0.3,
  },
  ledger: {
    encoder: 0.56,
    mosaic: 0.5,
    projector: 0.5,
    tower: 0.68,
    spine: 0.5,
    cage: 0.22,
    dial: 0.5,
    drafter: 0.58,
    quant: 0.6,
  },
};

/* ——— Camera ——————————————————————————————————————————————— */

export type CameraView = {
  position: [number, number, number];
  target: [number, number, number];
};

export const CAMERA_VIEWS: Record<ChapterId, CameraView> = {
  overview: {
    position: [4.4, 10.9, 21.8],
    target: [0.25, 4.7, 0.3],
  },
  encode: {
    position: [-1.4, 5.5, 12.4],
    target: [-3.55, 3.0, 0.5],
  },
  spine: {
    position: [3.0, 8.4, 18.2],
    target: [-0.25, 5.75, 0.15],
  },
  memory: {
    position: [4.2, 10.6, 15.4],
    target: [0.25, 2.7, 0.75],
  },
  draft: {
    position: [4.4, 10.7, 10.8],
    target: [1.45, 9.75, 0.2],
  },
  local: {
    position: [5.0, 7.3, 12.6],
    target: [1.65, 2.0, 1.5],
  },
  agent: {
    position: [4.2, 10.7, 21.4],
    target: [0.25, 4.75, 0.3],
  },
  ledger: {
    position: [4.6, 10.9, 22.0],
    target: [0.25, 4.65, 0.3],
  },
};

const WIDE_CHAPTERS: ChapterId[] = ["overview", "spine", "agent", "ledger"];

export function getView(chapter: ChapterId, aspect: number): CameraView {
  const view = CAMERA_VIEWS[chapter];
  const wide = WIDE_CHAPTERS.includes(chapter);
  // On landscape screens the full-tower stops need headroom for the crown and drafter.
  const scale =
    aspect >= 1.3
      ? wide
        ? 1.2
        : 1
      : wide
        ? Math.min(3.1, 1.25 / Math.max(0.2, aspect))
        : Math.min(2.8, 1.2 / Math.max(0.2, aspect));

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
  /** Allow long labels to wrap within a max-width box instead of running across the sculpture. */
  wrap?: boolean;
};

export const CALLOUTS: Partial<Record<ChapterId, Callout[]>> = {
  encode: [
    {
      position: [-5.35, 5.1, 0.3],
      label: "Perception encoder · ViT-G/14 · 50 layers · width 1,536 · ≈1.8B · frozen",
      color: COLORS.attention,
    },
    {
      position: [-5.95, 1.15, 1.05],
      label: "448² image → 1,024 patches → 2×2 pixel shuffle → 256 visual tokens (max 4,096)",
      color: COLORS.residual,
    },
  ],
  spine: [
    {
      position: [-5.6, 10.35, 0.35],
      label: "52 layers = 13 × [Local ×3, Global ×1]",
      color: COLORS.attention,
    },
    {
      position: [-6.5, 1.75, 0.95],
      label:
        "39 local layers · window 2,048 · RoPE θ 500k · gated GQA 32 / 2 heads  |  13 global layers · full attention · NoPE",
      color: COLORS.global,
      wrap: true,
    },
  ],
  memory: [
    {
      position: [-5.3, 6.15, 0.7],
      label: "13 global layers grow: 13 KiB/token BF16 → 13.0 GiB at 1M tokens",
      color: COLORS.attention,
    },
    {
      position: [-4.6, 0.95, 1.5],
      label: "39 local layers stay clamped at 2,048 tokens: 78 MiB, constant",
      color: COLORS.indexer,
    },
  ],
  draft: [
    {
      position: [-2.95, 12.35, 0.25],
      label: "DFlash-2 drafter · ≈2.8B params · 5 layers · QAT W4A16",
      color: COLORS.speculation,
    },
    {
      position: [-2.95, 7.15, 0.4],
      label: "one drafter pass proposes a block of tokens → the 30B model verifies them in parallel",
      color: COLORS.speculation,
    },
  ],
  local: [
    {
      position: [1.5, 3.25, 2.9],
      label: "59.6 GB BF16 checkpoint → 16.0 GB INT4 / 17.4 GB NVFP4 (QAD from BF16)",
      color: COLORS.reuse,
      wrap: true,
    },
    {
      position: [2.75, 4.5, 0.4],
      label: "weights + 1M KV ≈ 22.1 GiB INT4 / 21.8 GiB NVFP4 · 1.3–2.0% avg degradation",
      color: COLORS.attention,
      wrap: true,
    },
  ],
  agent: [
    {
      position: [-7.0, 10.2, 0.4],
      label: "AA Index 34 (1.0: 6) · DeepSWE v1.1 74.1 · OSWorld 32.1",
      color: COLORS.residual,
      wrap: true,
    },
    {
      position: [-6.8, 1.2, 0.9],
      label:
        "OSWorld 32.1 · MMMU Pro 80 · VideoMME v2 66.0 · reasoning effort low → xhigh (default xhigh)",
      color: COLORS.attention,
      wrap: true,
    },
  ],
  ledger: [
    {
      position: [-7.0, 10.25, 0.4],
      label: "≈29.6B params · Apache 2.0 · 52 text + 50 vision layers · 1M context",
      color: COLORS.residual,
      wrap: true,
    },
  ],
};
