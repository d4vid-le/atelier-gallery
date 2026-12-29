import * as THREE from "three";

export const LAYER_COUNT = 40;
export const LAYERS_PER_TURN = 4;
export const TURN_COUNT = 10;
export const LAYER_STEP = 0.215;
export const LAYER_Y0 = 0.46;
export const COLUMN_HEIGHT = LAYER_Y0 + (LAYER_COUNT - 1) * LAYER_STEP;

export const STATION_RADIUS = 1.56;
export const RAIL_RADIUS = 0.5;
export const CROWN_RADIUS = 0.6;
export const RING_RADIUS = 0.34;
export const EXPERTS = 256;
export const ACTIVE_EXPERTS = 8;

export const GROUND_Y = -0.44;
export const DAIS_TOP = -0.14;
export const DAIS_RADIUS = 2.95;
export const TOP_HALO_Y = COLUMN_HEIGHT + 0.3;

export const FOCUS_TURN = 5;
export const FOCUS_GDN = 21;
export const FOCUS_QSA = 23;
export const PLE_LAYER = 1;
export const PLE_CENTER = new THREE.Vector3(-1.42, 0.78, 2.55);
export const PLE_ROTATION = 0.34;
export const PLE_SIZE = { width: 1.46, height: 1.6, depth: 0.32, slabs: 16 };
export const VISION_POS = new THREE.Vector3(1.95, 0.55, 1.15);
export const MTP_POS = new THREE.Vector3(2.2, 9.24, -0.12);

export const COLORS = {
  bone: "#e9e3d6",
  gdn: "#8d7fff",
  qsa: "#54d8d0",
  moe: "#f0a455",
  ple: "#6de3ae",
  mtp: "#ff9dbf",
  dim: "#1a1b22",
};

export type ChapterId =
  | "overview"
  | "residual"
  | "turn"
  | "gdn"
  | "qsa"
  | "moe"
  | "ple"
  | "periphery";

export const CHAPTER_IDS: ChapterId[] = [
  "overview",
  "residual",
  "turn",
  "gdn",
  "qsa",
  "moe",
  "ple",
  "periphery",
];

export type LayerKind = "gdn" | "qsa";

export function layerKind(layer: number): LayerKind {
  return layer % LAYERS_PER_TURN === 3 ? "qsa" : "gdn";
}

export function layerTurn(layer: number): number {
  return Math.floor(layer / LAYERS_PER_TURN);
}

export function layerY(layer: number): number {
  return LAYER_Y0 + layer * LAYER_STEP;
}

export function layerAngle(layer: number): number {
  return (layer % LAYERS_PER_TURN) * (Math.PI / 2);
}

export function stationPosition(layer: number): [number, number, number] {
  const angle = layerAngle(layer);
  return [
    Math.cos(angle) * STATION_RADIUS,
    layerY(layer),
    Math.sin(angle) * STATION_RADIUS,
  ];
}

export function stationVector(layer: number): THREE.Vector3 {
  const [x, y, z] = stationPosition(layer);
  return new THREE.Vector3(x, y, z);
}

export function stationEmphasis(layer: number, chapter: ChapterId): number {
  switch (chapter) {
    case "overview":
      return 1;
    case "residual":
      return 0.2;
    case "turn":
      return layerTurn(layer) === FOCUS_TURN ? 1 : 0.05;
    case "gdn":
      if (layerKind(layer) !== "gdn") return 0.04;
      return layer === FOCUS_GDN ? 1 : 0.2;
    case "qsa":
      if (layerKind(layer) !== "qsa") return 0.04;
      return layer === FOCUS_QSA ? 1 : 0.18;
    case "moe":
      if (layer === FOCUS_GDN) return 0.24;
      return layerTurn(layer) === FOCUS_TURN ? 0.14 : 0.04;
    case "ple":
      return layer === PLE_LAYER ? 0.88 : 0.04;
    case "periphery":
      return 0.24;
  }
}

export function crownEmphasis(layer: number, chapter: ChapterId): number {
  switch (chapter) {
    case "overview":
      return 0.9;
    case "residual":
      return 0.22;
    case "turn":
      return layerTurn(layer) === FOCUS_TURN ? 0.92 : 0.05;
    case "gdn":
      return 0.08;
    case "qsa":
      return 0.08;
    case "moe":
      if (layer === FOCUS_GDN) return 1;
      return layerTurn(layer) === FOCUS_TURN ? 0.42 : 0.06;
    case "ple":
      return layer === PLE_LAYER ? 0.24 : 0.04;
    case "periphery":
      return 0.24;
  }
}

export const COMPONENT_EMPHASIS: Record<
  ChapterId,
  { rails: number; ple: number; vision: number; mtp: number; signal: number }
> = {
  overview: { rails: 0.72, ple: 0.8, vision: 0.85, mtp: 0.72, signal: 0.95 },
  residual: { rails: 1, ple: 0.16, vision: 0.14, mtp: 0.08, signal: 0.65 },
  turn: { rails: 0.18, ple: 0.1, vision: 0.06, mtp: 0.05, signal: 0.48 },
  gdn: { rails: 0.24, ple: 0.08, vision: 0.05, mtp: 0.04, signal: 0.38 },
  qsa: { rails: 0.24, ple: 0.08, vision: 0.05, mtp: 0.04, signal: 0.38 },
  moe: { rails: 0.2, ple: 0.08, vision: 0.05, mtp: 0.04, signal: 0.38 },
  ple: { rails: 0.2, ple: 1, vision: 0.12, mtp: 0.04, signal: 0.34 },
  periphery: { rails: 0.26, ple: 0.2, vision: 1, mtp: 1, signal: 0.42 },
};

export type CameraView = {
  position: [number, number, number];
  target: [number, number, number];
};

export const CAMERA_VIEWS: Record<ChapterId, CameraView> = {
  overview: {
    position: [11.8, 15.15, 19.5],
    target: [0, 5.0, 0],
  },
  residual: {
    position: [11.3, 8.6, 18.8],
    target: [0, 4.8, 0],
  },
  turn: {
    position: [3.9, 6.25, 9.1],
    target: [0, layerY(FOCUS_GDN) + 0.24, 0.72],
  },
  gdn: {
    position: [1.9, 5.85, 6.6],
    target: [0, layerY(FOCUS_GDN), 1.4],
  },
  qsa: {
    position: [-1.9, 6.3, -6.6],
    target: [0, layerY(FOCUS_QSA), -1.4],
  },
  moe: {
    position: [3.0, 5.85, 6.9],
    target: [0, layerY(FOCUS_GDN) + 0.05, 1.35],
  },
  ple: {
    position: [-0.75, 2.3, 8.35],
    target: [-0.55, 0.9, 2.1],
  },
  periphery: {
    position: [-12.0, 10.2, 20.4],
    target: [0, 4.95, 0],
  },
};

export type QwenHover = {
  label: string;
  color: string;
  position: [number, number, number];
};

export type QwenHoverHandler = (hover: QwenHover | null) => void;

export type Callout = {
  position: [number, number, number];
  label: string;
  color: string;
  align?: "left" | "right";
};

export const CALLOUTS: Partial<Record<ChapterId, Callout[]>> = {
  overview: [
    {
      position: [1.96, layerY(16) + 0.12, 0.12],
      label: "Gated DeltaNet · 3 per turn",
      color: COLORS.gdn,
    },
    {
      position: [0.18, layerY(27) + 0.22, -1.72],
      label: "Qwen Sparse Attention · 1 per turn",
      color: COLORS.qsa,
    },
    {
      position: [-2.02, layerY(20) + 0.1, 0.12],
      label: "Mixture of experts · after every layer",
      color: COLORS.moe,
      align: "left",
    },
    {
      position: [PLE_CENTER.x - 0.52, 1.6, PLE_CENTER.z - 0.16],
      label: "n-gram table · 20.48B params · layer 2",
      color: COLORS.ple,
      align: "left",
    },
    {
      position: [MTP_POS.x + 0.7, MTP_POS.y + 0.34, MTP_POS.z],
      label: "MTP drafter · optional",
      color: COLORS.mtp,
    },
  ],
  residual: [
    {
      position: [RAIL_RADIUS, 3.35, RAIL_RADIUS],
      label: "Four residual streams",
      color: COLORS.bone,
    },
  ],
  turn: [
    {
      position: [0.12, layerY(FOCUS_GDN) + 0.88, 1.05],
      label: "Turn 6 · layers 21–24",
      color: COLORS.bone,
    },
  ],
  gdn: [
    {
      position: [0, layerY(FOCUS_GDN) + 0.38, STATION_RADIUS],
      label: "Gated DeltaNet · fixed-size state",
      color: COLORS.gdn,
    },
  ],
  qsa: [
    {
      position: [0, layerY(FOCUS_QSA) + 0.38, -STATION_RADIUS],
      label: "Qwen Sparse Attention · 512-block budget",
      color: COLORS.qsa,
    },
  ],
  moe: [
    {
      position: [0.72, layerY(FOCUS_GDN) + 0.34, STATION_RADIUS + 0.16],
      label: "256 experts · 8 routed + 1 shared",
      color: COLORS.moe,
      align: "left",
    },
  ],
  ple: [
    {
      position: [PLE_CENTER.x - 0.35, 1.72, PLE_CENTER.z + 0.05],
      label: "20.48B parameters · docked at layer 2",
      color: COLORS.ple,
    },
  ],
  periphery: [
    {
      position: [VISION_POS.x + 0.34, VISION_POS.y + 0.88, VISION_POS.z + 0.05],
      label: "Vision encoder · 16×16 patches",
      color: COLORS.qsa,
    },
    {
      position: [MTP_POS.x - 0.12, MTP_POS.y + 0.44, MTP_POS.z],
      label: "MTP drafter · optional",
      color: COLORS.mtp,
      align: "left",
    },
  ],
};

export function getView(chapter: ChapterId, aspect: number): CameraView {
  const view = CAMERA_VIEWS[chapter];
  if (aspect >= 0.92) return view;
  const wide = chapter === "overview" || chapter === "periphery";
  const scale = wide
    ? aspect < 0.66
      ? 1.52
      : 1.22
    : chapter === "turn"
      ? 1.12
      : 1.2;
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
  { length: LAYER_COUNT },
  (_, layer) => {
    const offset = (layer * 13) % 32;
    return Array.from({ length: ACTIVE_EXPERTS }, (_, k) => {
      return (Math.floor((k * EXPERTS) / ACTIVE_EXPERTS) + offset) % EXPERTS;
    });
  },
);
