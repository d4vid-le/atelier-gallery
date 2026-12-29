import * as THREE from "three";

export const TOTAL_LAYERS = 40;
export const TOWER_LAYERS = 20;
export const LAYER_STEP = 0.27;
export const ENC_Y0 = 0.5;
export const DEC_Y0 = 5.9;

export const ENCODER_CENTER = new THREE.Vector3(-1.95, 0, 0.35);
export const DECODER_CENTER = new THREE.Vector3(2.05, 0, -0.35);

export const RING_RADIUS = 0.52;
export const CROWN_RADIUS = 0.8;
export const SHARED_RING_RADIUS = 0.67;
export const CAGE_RADIUS = 1.0;
export const EXPERTS = 384;
export const ACTIVE_EXPERTS = 6;
export const HELIX_TWIST = Math.PI * 3;

export const GROUND_Y = -0.44;
export const DAIS_TOP = -0.12;
export const DAIS_RADIUS = 4.85;

export const ENCODER_TOP_Y = ENC_Y0 + (TOWER_LAYERS - 1) * LAYER_STEP;
export const DECODER_TOP_Y = DEC_Y0 + (TOWER_LAYERS - 1) * LAYER_STEP;
export const ENCODER_HALO_Y = ENCODER_TOP_Y + 0.32;
export const DECODER_HALO_Y = DECODER_TOP_Y + 0.32;

export const FOCUS_MOE_LAYER = 8;
export const FOCUS_MHC_LAYER = 9;
export const REINDEX_LAYERS = [24, 28, 32, 36];
export const ENGRAM_LAYERS = [1, 14];

export const PATCH_POS = new THREE.Vector3(-1.22, 1.2, 2.72);
export const VISION_POS = new THREE.Vector3(-0.32, 0.58, 2.28);
export const DSPARK_POS = new THREE.Vector3(3.88, 10.9, 0.46);

export const BRIDGE_START = new THREE.Vector3(
  ENCODER_CENTER.x,
  ENCODER_HALO_Y + 0.02,
  ENCODER_CENTER.z,
);
export const BRIDGE_END = new THREE.Vector3(
  DECODER_CENTER.x,
  DEC_Y0,
  DECODER_CENTER.z,
);
export const BRIDGE_MID = new THREE.Vector3(0.05, 6.52, 0);

export const COLORS = {
  bone: "#ece7dc",
  full: "#7fe3dc",
  swa: "#b3f1ec",
  reindex: "#ff8b78",
  reuse: "#7d86b4",
  moe: "#f2b266",
  engram: "#6de3ae",
  spark: "#ff9dbf",
  vision: "#7fe3dc",
  dim: "#171922",
};

export type ChapterId =
  | "overview"
  | "ced"
  | "csa2"
  | "indexer"
  | "mhc"
  | "moe"
  | "engram"
  | "periphery";

export const CHAPTER_IDS: ChapterId[] = [
  "overview",
  "ced",
  "csa2",
  "indexer",
  "mhc",
  "moe",
  "engram",
  "periphery",
];

export type Tower = "encoder" | "decoder";
export type LayerMode = "swa" | "full" | "reindex" | "reuse";

export type LayerMeta = {
  index: number;
  tower: Tower;
  local: number;
  group: number;
  mode: LayerMode;
  ratio: number;
  source: number;
  x: number;
  y: number;
  z: number;
};

function buildLayers(): LayerMeta[] {
  const layers: LayerMeta[] = [];

  for (let local = 0; local < TOWER_LAYERS; local += 1) {
    let mode: LayerMode;
    let group = -1;
    let source = local;
    let ratio = 0;

    if (local < 2) {
      mode = "swa";
    } else {
      group = Math.floor((local - 2) / 6);
      source = 2 + group * 6;
      mode = local === source ? "full" : "reuse";
      ratio = 2;
    }

    layers.push({
      index: local,
      tower: "encoder",
      local,
      group,
      mode,
      ratio,
      source,
      x: ENCODER_CENTER.x,
      y: ENC_Y0 + local * LAYER_STEP,
      z: ENCODER_CENTER.z,
    });
  }

  for (let local = 0; local < TOWER_LAYERS; local += 1) {
    const group = Math.floor(local / 4);
    const source = group * 4;
    let mode: LayerMode;
    if (group === 0) {
      mode = local === 0 ? "full" : "reuse";
    } else {
      mode = local === source ? "reindex" : "reuse";
    }

    layers.push({
      index: 20 + local,
      tower: "decoder",
      local,
      group,
      mode,
      ratio: 1,
      source: 20 + source,
      x: DECODER_CENTER.x,
      y: DEC_Y0 + local * LAYER_STEP,
      z: DECODER_CENTER.z,
    });
  }

  return layers;
}

export const LAYERS: LayerMeta[] = buildLayers();

export function layerMeta(index: number): LayerMeta {
  return LAYERS[index];
}

export function layerY(index: number): number {
  return LAYERS[index].y;
}

export function towerCenter(tower: Tower): THREE.Vector3 {
  return tower === "encoder" ? ENCODER_CENTER : DECODER_CENTER;
}

export function towerBaseY(tower: Tower): number {
  return tower === "encoder" ? ENC_Y0 : DEC_Y0;
}

export function towerTopY(tower: Tower): number {
  return tower === "encoder" ? ENCODER_TOP_Y : DECODER_TOP_Y;
}

export const MODE_COLORS: Record<LayerMode, { base: string; dim: string; glow: string }> = {
  swa: { base: "#b3f1ec", dim: "#1c3336", glow: "#9fe9e4" },
  full: { base: "#7fe3dc", dim: "#143a3c", glow: "#5fe3dc" },
  reindex: { base: "#ff8b78", dim: "#3b1c19", glow: "#ff7866" },
  reuse: { base: "#8791c2", dim: "#191b2a", glow: "#6f79ad" },
};

export function layerEmphasis(layer: number, chapter: ChapterId): number {
  const meta = LAYERS[layer];

  switch (chapter) {
    case "overview":
      if (meta.mode === "full") return 1;
      if (meta.mode === "reindex") return 0.92;
      if (meta.mode === "swa") return 0.82;
      return 0.56;
    case "ced":
      if (layer === 20) return 1;
      if (layer === 19) return 0.6;
      return 0.09;
    case "csa2":
      if (meta.tower === "encoder") {
        return meta.mode === "full" ? 0.34 : 0.1;
      }
      if (meta.mode === "full" || meta.mode === "reindex") return 1;
      return meta.mode === "reuse" ? 0.56 : 0.4;
    case "indexer":
      if (layer === 20) return 1;
      if (meta.mode === "reindex") return 0.95;
      return 0.06;
    case "mhc":
      return 0.11;
    case "moe":
      return layer === FOCUS_MOE_LAYER ? 0.22 : 0.06;
    case "engram":
      return ENGRAM_LAYERS.includes(layer) ? 0.95 : 0.06;
    case "periphery":
      if (meta.mode === "swa") return 0.62;
      if (layer >= 37) return 0.85;
      return 0.2;
  }
}

export function crownEmphasis(layer: number, chapter: ChapterId): number {
  const meta = LAYERS[layer];

  switch (chapter) {
    case "overview":
      return 0.72;
    case "ced":
      return 0.06;
    case "csa2":
      return 0.11;
    case "indexer":
      return 0.06;
    case "mhc":
      return 0.05;
    case "moe":
      return layer === FOCUS_MOE_LAYER ? 1 : 0.06;
    case "engram":
      return ENGRAM_LAYERS.includes(layer) ? 0.22 : 0.04;
    case "periphery":
      if (layer >= 37) return 0.78;
      if (meta.mode === "swa") return 0.38;
      return 0.17;
  }
}

export type ComponentEmphasis = {
  bridge: number;
  helixEncoder: number;
  helixDecoder: number;
  engram: number;
  vision: number;
  dspark: number;
  pool: number;
  buses: number;
};

export const COMPONENTS: Record<ChapterId, ComponentEmphasis> = {
  overview: {
    bridge: 0.86,
    helixEncoder: 0.44,
    helixDecoder: 0.44,
    engram: 0.7,
    vision: 0.82,
    dspark: 0.74,
    pool: 0.02,
    buses: 0.5,
  },
  ced: {
    bridge: 1,
    helixEncoder: 0.16,
    helixDecoder: 0.16,
    engram: 0.08,
    vision: 0.06,
    dspark: 0.06,
    pool: 0.02,
    buses: 0.1,
  },
  csa2: {
    bridge: 0.22,
    helixEncoder: 0.12,
    helixDecoder: 0.12,
    engram: 0.07,
    vision: 0.05,
    dspark: 0.05,
    pool: 0.16,
    buses: 0.85,
  },
  indexer: {
    bridge: 0.12,
    helixEncoder: 0.06,
    helixDecoder: 0.08,
    engram: 0.05,
    vision: 0.04,
    dspark: 0.05,
    pool: 1,
    buses: 0.7,
  },
  mhc: {
    bridge: 0.16,
    helixEncoder: 1,
    helixDecoder: 0.45,
    engram: 0.06,
    vision: 0.05,
    dspark: 0.05,
    pool: 0.02,
    buses: 0.08,
  },
  moe: {
    bridge: 0.12,
    helixEncoder: 0.3,
    helixDecoder: 0.14,
    engram: 0.05,
    vision: 0.04,
    dspark: 0.04,
    pool: 0.02,
    buses: 0.08,
  },
  engram: {
    bridge: 0.1,
    helixEncoder: 0.16,
    helixDecoder: 0.08,
    engram: 1,
    vision: 0.1,
    dspark: 0.04,
    pool: 0.02,
    buses: 0.1,
  },
  periphery: {
    bridge: 0.22,
    helixEncoder: 0.14,
    helixDecoder: 0.14,
    engram: 0.08,
    vision: 1,
    dspark: 1,
    pool: 0.02,
    buses: 0.2,
  },
};

export type CameraView = {
  position: [number, number, number];
  target: [number, number, number];
};

export const CAMERA_VIEWS: Record<ChapterId, CameraView> = {
  overview: {
    position: [9.6, 11.4, 19.8],
    target: [0.05, 5.75, 0.15],
  },
  ced: {
    position: [3.2, 7.5, 8.8],
    target: [0.05, 6.38, 0],
  },
  csa2: {
    position: [7.8, 11.0, 11.0],
    target: [2.05, 8.1, -0.35],
  },
  indexer: {
    position: [7.2, 10.0, 10.2],
    target: [2.05, 7.0, -0.2],
  },
  mhc: {
    position: [2.4, 4.9, 6.9],
    target: [ENCODER_CENTER.x, layerY(FOCUS_MHC_LAYER) + 0.05, ENCODER_CENTER.z],
  },
  moe: {
    position: [2.6, 4.5, 6.9],
    target: [ENCODER_CENTER.x, layerY(FOCUS_MOE_LAYER), ENCODER_CENTER.z],
  },
  engram: {
    position: [1.35, 4.8, 10.4],
    target: [-3.4, 2.65, 0.95],
  },
  periphery: {
    position: [-7.8, 9.6, 20.4],
    target: [-0.1, 5.8, 0.25],
  },
};

export type Callout = {
  position: [number, number, number];
  label: string;
  color: string;
  align?: "left" | "right";
};

export const CALLOUTS: Partial<Record<ChapterId, Callout[]>> = {
  ced: [
    {
      position: [0.05, 6.9, 0],
      label: "Final hidden state H₂₀ → global KV",
      color: COLORS.bone,
    },
  ],
  csa2: [
    {
      position: [DECODER_CENTER.x - 0.72, layerY(20) + 0.16, DECODER_CENTER.z + 0.2],
      label: "Full · layer 20 · projects global KV",
      color: COLORS.full,
      align: "left",
    },
    {
      position: [DECODER_CENTER.x + 0.82, layerY(24) + 0.08, DECODER_CENTER.z + 0.2],
      label: "Reindex · 24, 28, 32, 36",
      color: COLORS.reindex,
    },
  ],
  indexer: [
    {
      position: [DECODER_CENTER.x + 1.12, layerY(20) + 0.34, DECODER_CENTER.z + 0.34],
      label: "Candidate pool · 2,048 blocks × 8 = 16,384",
      color: "#ffd2c8",
    },
  ],
  mhc: [
    {
      position: [ENCODER_CENTER.x + 0.72, layerY(FOCUS_MHC_LAYER) + 0.36, ENCODER_CENTER.z + 0.68],
      label: "Four streams · Sinkhorn clasp",
      color: COLORS.bone,
    },
  ],
  moe: [
    {
      position: [ENCODER_CENTER.x + 0.6, layerY(FOCUS_MOE_LAYER) + 0.24, ENCODER_CENTER.z + 0.62],
      label: "384 routed experts · 6 awake + 1 shared",
      color: COLORS.moe,
    },
  ],
  engram: [
    {
      position: [-4.18, 5.42, 1.24],
      label: "Engram · 196B · encoder layers 1 & 14",
      color: COLORS.engram,
    },
  ],
  periphery: [
    {
      position: [VISION_POS.x + 0.05, 1.72, VISION_POS.z + 0.1],
      label: "DeepSeek-ViT · 14-pixel patches",
      color: COLORS.vision,
    },
    {
      position: [DSPARK_POS.x - 0.1, DSPARK_POS.y + 0.62, DSPARK_POS.z],
      label: "DSpark · 3 blocks · 5 drafts",
      color: COLORS.spark,
      align: "left",
    },
  ],
};

export function getView(chapter: ChapterId, aspect: number): CameraView {
  const view = CAMERA_VIEWS[chapter];
  if (aspect >= 0.92) return view;

  const wide = chapter === "overview" || chapter === "periphery";
  const scale = wide ? (aspect < 0.62 ? 2.2 : 1.14) : aspect < 0.62 ? 1.26 : 1.12;

  return {
    position: [
      view.target[0] + (view.position[0] - view.target[0]) * scale,
      view.target[1] + (view.position[1] - view.target[1]) * scale,
      view.target[2] + (view.position[2] - view.target[2]) * scale,
    ],
    target: view.target,
  };
}

export const ACTIVE_EXPERT_OFFSETS: number[][] = Array.from(
  { length: TOTAL_LAYERS },
  (_, layer) => {
    const offset = (layer * 17) % 48;
    return Array.from({ length: ACTIVE_EXPERTS }, (_, k) => {
      return (Math.floor((k * EXPERTS) / ACTIVE_EXPERTS) + offset) % EXPERTS;
    });
  },
);
