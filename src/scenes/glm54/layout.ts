import * as THREE from "three";

/* ——— Physical spine ——————————————————————————————————————— */

export const TOTAL_LAYERS = 78;
export const PRELUDE_LAYERS = 26;
export const LOOP_LAYERS = 28;
export const CODA_LAYERS = 24;
export const LOOP_CYCLES = 2;
export const TOKEN_EXECUTIONS = 106;

export const SPINE_X = -0.35;
export const SPINE_Z = 0;

export const PRELUDE_Y0 = 0.6;
export const PRELUDE_STEP = 0.105;
export const LOOP_Y0 = 3.48;
export const LOOP_STEP = 0.135;
export const CODA_Y0 = 7.42;
export const CODA_STEP = 0.105;

export const LOOP_TOP_Y = LOOP_Y0 + (LOOP_LAYERS - 1) * LOOP_STEP;
export const CODA_TOP_Y = CODA_Y0 + (CODA_LAYERS - 1) * CODA_STEP;
export const HEAD_HALO_Y = CODA_TOP_Y + 0.32;

export const RING_RADIUS = 0.44;
export const CROWN_RADIUS = 0.7;
export const SHARED_RING_RADIUS = 0.6;
export const DENSE_COLLAR_RADIUS = 0.6;
export const EXPERTS = 256;
export const ACTIVE_EXPERTS = 8;
export const LOOP_WINDOW_RADIUS = 1.02;

export const GROUND_Y = -0.45;
export const DAIS_TOP = 0;
export const DAIS_X = 0.95;
export const DAIS_Z = 0.15;
export const DAIS_RADIUS = 4.85;

/* ——— Sidecars & memory gauge —————————————————————————————— */

export const VISION_STACK_POS = new THREE.Vector3(-2.25, 1.25, 0.72);
export const MOSAIC_POS = new THREE.Vector3(-3.15, 1.62, 0.98);
export const VISION_POS_FOR_BEAMS = new THREE.Vector3(SPINE_X + 0.2, 0.38, SPINE_Z + 0.08);
export const MTP_POS = new THREE.Vector3(1.58, 10.0, 0.18);
export const KV_START = new THREE.Vector3(0.98, 1.55, 1.35);
export const KV_MAX_LENGTH = 4.6;
export const CACHE_RAIL_FILL = 0.55;
export const KV_MAIN_BYTES_PER_TOKEN = 576 * 78 * 2; // 89,856 B · BF16
export const LOOP_WINDOW_BYTES = 128 * 28 * 576 * 2; // 4,128,768 B per sequence
export const KV_TICK_FRACTIONS = [0, 0.25, 0.5, 0.75, 1];

/* ——— Loop geometry: same drum, visited twice ——————————————— */

/** Damp gate 1 sits on the seam between prelude and loop (L26 | L27). */
export const GATE1_Y = (PRELUDE_Y0 + (PRELUDE_LAYERS - 1) * PRELUDE_STEP + LOOP_Y0) / 2;
/** Damp gate 2 sits on the seam between loop and coda (L54 | L55). */
export const GATE2_Y = (LOOP_TOP_Y + CODA_Y0) / 2;
export const VALVE_RADIUS = 0.8;
export const VALVE_VANES = 8;
export const LOOP_STRAND_RADIUS = 0.555;
export const LOOP_STRAND_TURNS = 1.5;
export const LOOP_STRAND_PHASE = Math.PI * 0.55;
export const LOOP_WINDOW_Y = LOOP_Y0 + 0.6;

/** The return arc leaves the top loop coil (L54) and plugs into the β₁ valve at the loop's foot. */
export const ARC_EXIT = new THREE.Vector3(SPINE_X + RING_RADIUS, LOOP_TOP_Y, SPINE_Z);
export const ARC_ENTRY = new THREE.Vector3(
  SPINE_X + VALVE_RADIUS - 0.04,
  GATE1_Y,
  SPINE_Z,
);

export const LOOP_ARC_CURVE = new THREE.CatmullRomCurve3(
  [
    ARC_EXIT.clone(),
    new THREE.Vector3(SPINE_X + 1.16, LOOP_TOP_Y + 0.07, 0.2),
    new THREE.Vector3(SPINE_X + 2.36, LOOP_TOP_Y + 0.42, 0.42),
    new THREE.Vector3(SPINE_X + 3.02, 5.42, 0.46),
    new THREE.Vector3(SPINE_X + 2.5, 3.84, 0.34),
    new THREE.Vector3(SPINE_X + 1.56, GATE1_Y - 0.1, 0.14),
    ARC_ENTRY.clone(),
  ],
  false,
  "centripetal",
  0.5,
);

export const GATE1_POS = new THREE.Vector3(SPINE_X, GATE1_Y, SPINE_Z);
export const GATE2_POS = new THREE.Vector3(SPINE_X, GATE2_Y, SPINE_Z);

/** Fixed 128-token loop-pass-2 window: ring centre height + where the cache conduit couples. */
export const CACHE_FEED_PORT = new THREE.Vector3(
  SPINE_X + Math.cos(0.5) * LOOP_WINDOW_RADIUS,
  LOOP_WINDOW_Y,
  SPINE_Z + Math.sin(0.5) * LOOP_WINDOW_RADIUS,
);

/* ——— Loop demo cycle (loop chapter): pass 1 → gate 1 → arc → pass 2 → gate 2 —— */

export type LoopDemo = {
  pass1: number | null;
  arc: number | null;
  pass2: number | null;
  gate1: number;
  gate2: number;
};

export const LOOP_DEMO_PERIOD = 10.6;

function bell(t: number, start: number, peak: number, end: number) {
  if (t <= start || t >= end) return 0;
  if (t < peak) {
    const u = (t - start) / (peak - start);
    return u * u * (3 - 2 * u);
  }
  const u = (t - peak) / (end - peak);
  return 1 - u * u * (3 - 2 * u);
}

export function loopDemo(time: number): LoopDemo {
  const t = ((time % LOOP_DEMO_PERIOD) + LOOP_DEMO_PERIOD) % LOOP_DEMO_PERIOD;
  let pass1: number | null = null;
  let arc: number | null = null;
  let pass2: number | null = null;
  if (t >= 0.4 && t < 4.2) pass1 = (t - 0.4) / 3.8;
  else if (t >= 4.2 && t < 5.4) arc = (t - 4.2) / 1.2;
  else if (t >= 5.4 && t < 9.2) pass2 = (t - 5.4) / 3.8;
  return {
    pass1,
    arc,
    pass2,
    gate1: bell(t, 3.85, 4.75, 5.7),
    gate2: bell(t, 8.65, 9.5, 10.45),
  };
}

/** Trail brightness of a wave whose leading edge sits at `lead` (0..1) over layer fraction `u`. */
export function waveTrail(lead: number | null, u: number): number {
  if (lead === null) return 0;
  if (lead < u) return 0;
  return Math.exp(-(lead - u) * 6.5);
}

/* ——— Canonical mechanism palette (shared across plates) ——————— */

export const COLORS = {
  loop: "#a79bff",
  attention: "#7fe3dc",
  vision: "#7fe3dc",
  experts: "#f0b36a",
  residual: "#ece7dc",
  indexer: "#ff8b78",
  speculation: "#ff9dbf",
  memory: "#6de3ae",
  reuse: "#7d86b4",
  dense: "#c2beb3",
  dim: "#171922",
};

export type ChapterId =
  | "overview"
  | "token"
  | "loop"
  | "kv"
  | "experts"
  | "indexers"
  | "sidecars"
  | "ledger";

export const CHAPTER_IDS: ChapterId[] = [
  "overview",
  "token",
  "loop",
  "kv",
  "experts",
  "indexers",
  "sidecars",
  "ledger",
];

/* ——— Layer table ————————————————————————————————————————— */

export type LayerSection = "prelude" | "loop" | "coda";
export type LayerKind = "dense" | "moe";

export type LayerMeta = {
  index: number;
  layer: number;
  section: LayerSection;
  local: number;
  y: number;
  kind: LayerKind;
  ownsIndexer: boolean;
  sharedFrom: number | null;
};

/** 0-based indices of the 21 layers that own an indexer (from config.indexer_types). */
export const FULL_INDEXERS = [
  0, 1, 2, 6, 10, 14, 18, 22, 26, 30, 34, 38, 42, 46, 50, 54, 58, 62, 66, 70, 74,
];
const FULL_SET = new Set(FULL_INDEXERS);

function buildLayers(): LayerMeta[] {
  const layers: LayerMeta[] = [];
  let lastFull = -1;

  for (let index = 0; index < TOTAL_LAYERS; index += 1) {
    let section: LayerSection;
    let local: number;
    let y: number;

    if (index < PRELUDE_LAYERS) {
      section = "prelude";
      local = index;
      y = PRELUDE_Y0 + local * PRELUDE_STEP;
    } else if (index < PRELUDE_LAYERS + LOOP_LAYERS) {
      section = "loop";
      local = index - PRELUDE_LAYERS;
      y = LOOP_Y0 + local * LOOP_STEP;
    } else {
      section = "coda";
      local = index - PRELUDE_LAYERS - LOOP_LAYERS;
      y = CODA_Y0 + local * CODA_STEP;
    }

    const ownsIndexer = FULL_SET.has(index);
    layers.push({
      index,
      layer: index + 1,
      section,
      local,
      y,
      kind: index < 3 ? "dense" : "moe",
      ownsIndexer,
      sharedFrom: ownsIndexer || lastFull < 0 ? null : lastFull,
    });
    if (ownsIndexer) lastFull = index;
  }

  return layers;
}

export const LAYERS: LayerMeta[] = buildLayers();

export const MOE_LAYERS = LAYERS.filter((layer) => layer.kind === "moe");

export function layerY(index: number): number {
  return LAYERS[index].y;
}

export const FOCUS_EXPERT_LAYER = 29; // L30, inside the loop block
export const FOCUS_INDEXER_LAYER = 30; // L31, owns an indexer

/* ——— Token pulse —————————————————————————————————————————— */

export type TokenPhase = "prelude" | "loop1" | "arc" | "loop2" | "coda";

export type TokenStep = {
  phase: TokenPhase;
  layerIndex: number | null;
  passLabel: string;
  layerLabel: string;
  executed: number | null;
};

/** Maps 0..1 to the 109 units of movement across 106 executed layers + 3 arc units. */
export function tokenStep(tokenT: number): TokenStep {
  const u = THREE.MathUtils.clamp(tokenT, 0, 0.9999) * 109;

  if (u < PRELUDE_LAYERS) {
    const k = Math.floor(u);
    return {
      phase: "prelude",
      layerIndex: k,
      passLabel: "Prelude",
      layerLabel: `Layer L${k + 1} · prelude`,
      executed: k + 1,
    };
  }
  if (u < PRELUDE_LAYERS + LOOP_LAYERS) {
    const k = Math.floor(u - PRELUDE_LAYERS);
    const layerIndex = PRELUDE_LAYERS + k;
    return {
      phase: "loop1",
      layerIndex,
      passLabel: "Loop pass 1",
      layerLabel: `Layer L${layerIndex + 1} · first pass`,
      executed: 27 + k,
    };
  }
  if (u < PRELUDE_LAYERS + LOOP_LAYERS + 3) {
    return {
      phase: "arc",
      layerIndex: null,
      passLabel: "Loop return",
      layerLabel: "Damp gate 1 → back to L27",
      executed: null,
    };
  }
  if (u < PRELUDE_LAYERS + LOOP_LAYERS + 3 + LOOP_LAYERS) {
    const k = Math.floor(u - PRELUDE_LAYERS - LOOP_LAYERS - 3);
    const layerIndex = PRELUDE_LAYERS + k;
    return {
      phase: "loop2",
      layerIndex,
      passLabel: "Loop pass 2",
      layerLabel: `Layer L${layerIndex + 1} · shared weights`,
      executed: 55 + k,
    };
  }
  const k = Math.min(
    CODA_LAYERS - 1,
    Math.floor(u - PRELUDE_LAYERS - LOOP_LAYERS - 3 - LOOP_LAYERS),
  );
  const layerIndex = PRELUDE_LAYERS + LOOP_LAYERS + k;
  return {
    phase: "coda",
    layerIndex,
    passLabel: "Coda",
    layerLabel: `Layer L${layerIndex + 1} · coda`,
    executed: 83 + k,
  };
}

export function tokenActiveLayer(tokenT: number): number | null {
  return tokenStep(tokenT).layerIndex;
}

export function tokenBeadPosition(tokenT: number, target = new THREE.Vector3()): THREE.Vector3 {
  const u = THREE.MathUtils.clamp(tokenT, 0, 0.9999) * 109;
  const P = PRELUDE_LAYERS;
  const L = LOOP_LAYERS;
  const arcUnits = 3;

  if (u < P) {
    return target.set(
      SPINE_X,
      0.45 + (u / PRELUDE_LAYERS) * (LOOP_Y0 - 0.45),
      SPINE_Z,
    );
  }
  if (u < P + L) {
    return target.set(SPINE_X, LOOP_Y0 + (u - P) * LOOP_STEP, SPINE_Z);
  }
  if (u < P + L + arcUnits) {
    return LOOP_ARC_CURVE.getPoint((u - P - L) / arcUnits, target);
  }
  if (u < P + L + arcUnits + L) {
    return target.set(
      SPINE_X,
      LOOP_Y0 + (u - P - L - arcUnits) * LOOP_STEP,
      SPINE_Z,
    );
  }
  return target.set(
    SPINE_X,
    CODA_Y0 + (u - P - L - arcUnits - L) * CODA_STEP,
    SPINE_Z,
  );
}

/* ——— Context-length sweep ————————————————————————————————— */

export type ContextInfo = {
  tokens: number;
  mainBytes: number;
  mainGB: number;
  windowMB: number;
  windowBytes: number;
};

export function contextInfo(contextT: number): ContextInfo {
  const t = THREE.MathUtils.clamp(contextT, 0, 1);
  const tokens = 4096 * Math.pow(256, t); // 4K → 1M
  const mainBytes = tokens * KV_MAIN_BYTES_PER_TOKEN;
  return {
    tokens,
    mainBytes,
    mainGB: mainBytes / 1e9,
    windowMB: LOOP_WINDOW_BYTES / 1e6,
    windowBytes: LOOP_WINDOW_BYTES,
  };
}

/* ——— Emphasis tables —————————————————————————————————————— */

export function layerEmphasis(index: number, chapter: ChapterId, activeLayer: number | null): number {
  const meta = LAYERS[index];

  switch (chapter) {
    case "overview":
      return meta.section === "loop" ? 0.96 : 0.76;
    case "token":
      return activeLayer === index ? 1 : 0.03;
    case "loop":
      return meta.section === "loop" ? 1 : 0.1;
    case "kv":
      if (meta.section === "loop") return 0.4;
      return meta.section === "prelude" ? 0.2 : 0.12;
    case "experts":
      if (meta.kind === "dense") return 0.34;
      return index === FOCUS_EXPERT_LAYER ? 0.24 : meta.section === "loop" ? 0.1 : 0.06;
    case "indexers":
      return meta.ownsIndexer ? 1 : 0.26;
    case "sidecars":
      return 0.18;
    case "ledger":
      return meta.section === "loop" ? 0.62 : 0.44;
  }
}

export function crownEmphasis(index: number, chapter: ChapterId, activeLayer: number | null): number {
  const meta = LAYERS[index];

  switch (chapter) {
    case "overview":
      return meta.section === "loop" ? 0.82 : 0.64;
    case "token":
      return activeLayer === index ? 1 : 0.022;
    case "loop":
      return meta.section === "loop" ? 0.28 : 0.06;
    case "kv":
      return 0.07;
    case "experts":
      return index === FOCUS_EXPERT_LAYER ? 1 : 0.04;
    case "indexers":
      return 0.05;
    case "sidecars":
      return 0.08;
    case "ledger":
      return 0.42;
  }
}

/** Only the 21 indexer owners carry rose eye hardware; borrowers have no orbit of their own. */
export function indexerEmphasis(index: number, chapter: ChapterId): number {
  const meta = LAYERS[index];
  if (!meta.ownsIndexer) return 0;

  switch (chapter) {
    case "overview":
      return meta.section === "loop" ? 0.6 : 0.46;
    case "token":
      return 0.06;
    case "loop":
      return meta.section === "loop" ? 0.3 : 0.14;
    case "kv":
      return 0.08;
    case "experts":
      return 0.04;
    case "indexers":
      return 1;
    case "sidecars":
      return 0.06;
    case "ledger":
      return meta.section === "loop" ? 0.42 : 0.3;
  }
}

export type ComponentEmphasis = {
  loopArc: number;
  loopStrand1: number;
  loopStrand2: number;
  vision: number;
  mtp: number;
  kvRail: number;
  loopWindow: number;
  spine: number;
  indexBuses: number;
};

export const COMPONENTS: Record<ChapterId, ComponentEmphasis> = {
  overview: {
    loopArc: 0.9,
    loopStrand1: 0.85,
    loopStrand2: 0.55,
    vision: 0.72,
    mtp: 0.68,
    kvRail: 0.55,
    loopWindow: 0.3,
    spine: 0.56,
    indexBuses: 0.45,
  },
  token: {
    loopArc: 0.9,
    loopStrand1: 0.9,
    loopStrand2: 0.9,
    vision: 0.1,
    mtp: 0.07,
    kvRail: 0.75,
    loopWindow: 0.7,
    spine: 0.96,
    indexBuses: 0.25,
  },
  loop: {
    loopArc: 1,
    loopStrand1: 1,
    loopStrand2: 0.95,
    vision: 0.07,
    mtp: 0.07,
    kvRail: 0.85,
    loopWindow: 0.8,
    spine: 0.45,
    indexBuses: 0.22,
  },
  kv: {
    loopArc: 0.52,
    loopStrand1: 0.3,
    loopStrand2: 0.35,
    vision: 0.07,
    mtp: 0.06,
    kvRail: 1,
    loopWindow: 1,
    spine: 0.3,
    indexBuses: 0.34,
  },
  experts: {
    loopArc: 0.2,
    loopStrand1: 0.08,
    loopStrand2: 0.05,
    vision: 0.06,
    mtp: 0.07,
    kvRail: 0.05,
    loopWindow: 0.04,
    spine: 0.24,
    indexBuses: 0.16,
  },
  indexers: {
    loopArc: 0.28,
    loopStrand1: 0.1,
    loopStrand2: 0.06,
    vision: 0.06,
    mtp: 0.05,
    kvRail: 0.05,
    loopWindow: 0.04,
    spine: 0.2,
    indexBuses: 1,
  },
  sidecars: {
    loopArc: 0.18,
    loopStrand1: 0.06,
    loopStrand2: 0.04,
    vision: 1,
    mtp: 1,
    kvRail: 0.04,
    loopWindow: 0.04,
    spine: 0.24,
    indexBuses: 0.14,
  },
  ledger: {
    loopArc: 0.68,
    loopStrand1: 0.55,
    loopStrand2: 0.4,
    vision: 0.58,
    mtp: 0.58,
    kvRail: 0.55,
    loopWindow: 0.34,
    spine: 0.48,
    indexBuses: 0.4,
  },
};

/* ——— Camera ——————————————————————————————————————————————— */

export type CameraView = {
  position: [number, number, number];
  target: [number, number, number];
};

export const CAMERA_VIEWS: Record<ChapterId, CameraView> = {
  overview: {
    position: [7.2, 10.4, 19.8],
    target: [0.1, 5.0, 0.1],
  },
  token: {
    position: [4.9, 8.5, 15.9],
    target: [-0.2, 5.05, 0.05],
  },
  loop: {
    position: [3.9, 8.1, 14.2],
    target: [0.55, 4.55, 0.35],
  },
  kv: {
    position: [4.2, 9.4, 17.2],
    target: [1.65, 4.65, 0.45],
  },
  experts: {
    position: [2.9, 5.7, 7.4],
    target: [SPINE_X, layerY(FOCUS_EXPERT_LAYER), 0],
  },
  indexers: {
    position: [3.2, 6.5, 8.7],
    target: [SPINE_X, 4.15, 0],
  },
  sidecars: {
    position: [-6.6, 9.2, 20.5],
    target: [0.0, 5.25, 0.3],
  },
  ledger: {
    position: [5.6, 10.3, 20.7],
    target: [0.1, 4.95, 0.1],
  },
};

export type Callout = {
  position: [number, number, number];
  label: string;
  color: string;
  align?: "left" | "right";
};

export const CALLOUTS: Partial<Record<ChapterId, Callout[]>> = {
  loop: [
    {
      position: [SPINE_X - VALVE_RADIUS - 0.14, GATE1_Y, 0.32],
      label: "Damp gate 1 · β₁ valve · x₁ = x₀ + β₁(h₁ − x₀)",
      color: COLORS.loop,
      align: "left",
    },
    {
      position: [SPINE_X - VALVE_RADIUS - 0.14, GATE2_Y + 0.08, 0.3],
      label: "Damp gate 2 · β₂ valve · x₂ = x₁ + β₂(h₂ − x₁)",
      color: COLORS.loop,
      align: "left",
    },
    {
      position: [SPINE_X + 3.02, 5.42, 0.5],
      label: "Return arc · h₁ → gate 1 → same 28 layers, pass 2",
      color: COLORS.loop,
    },
    {
      position: [KV_START.x + KV_MAX_LENGTH * CACHE_RAIL_FILL + 0.12, KV_START.y + 0.38, KV_START.z],
      label: "Per-layer cache · pass-1 KV latent + top-k",
      color: COLORS.attention,
    },
  ],
  kv: [
    {
      position: [KV_START.x + KV_MAX_LENGTH * CACHE_RAIL_FILL + 0.12, KV_START.y + 0.3, KV_START.z],
      label: "Main KV cache · grows with context",
      color: COLORS.attention,
    },
    {
      position: [SPINE_X + 0.86, LOOP_WINDOW_Y + 0.22, 0.6],
      label: "Pass-2 SWA window · 128 tokens · 4.13 MB fixed",
      color: COLORS.attention,
      align: "left",
    },
    {
      position: [SPINE_X + 2.1, 2.62, 0.9],
      label: "Pass 2 draws from the pass-1 cache + local window",
      color: COLORS.attention,
    },
  ],
  experts: [
    {
      position: [SPINE_X + 0.55, layerY(FOCUS_EXPERT_LAYER) + 0.2, 0.5],
      label: "256 routed experts · 8 awake + 1 shared",
      color: COLORS.experts,
      align: "left",
    },
  ],
  indexers: [
    {
      position: [SPINE_X + 0.48, layerY(FOCUS_INDEXER_LAYER) + 0.1, 0.42],
      label: "Own indexer · top-2048 keys",
      color: COLORS.indexer,
    },
    {
      position: [SPINE_X - 0.48, layerY(27) - 0.02, 0.38],
      label: "Three layers borrow the top-k",
      color: COLORS.indexer,
      align: "left",
    },
  ],
  sidecars: [
    {
      position: [MOSAIC_POS.x + 0.2, MOSAIC_POS.y + 0.72, MOSAIC_POS.z + 0.15],
      label: "Vision · 24 layers · 0.66B",
      color: COLORS.vision,
    },
    {
      position: [MTP_POS.x + 0.1, MTP_POS.y + 0.58, MTP_POS.z],
      label: "MTP head · 1 layer · ~9.95B",
      color: COLORS.speculation,
      align: "left",
    },
  ],
  ledger: [
    {
      position: [KV_START.x + 1.9, KV_START.y + 0.38, KV_START.z],
      label: "754B stored · ~40B per pass · ~54.5B uses per token",
      color: COLORS.residual,
    },
  ],
};

export function getView(chapter: ChapterId, aspect: number): CameraView {
  const view = CAMERA_VIEWS[chapter];
  if (aspect >= 0.92) return view;

  const wide =
    chapter === "overview" ||
    chapter === "kv" ||
    chapter === "sidecars" ||
    chapter === "ledger";
  const scale = wide ? (aspect < 0.62 ? 1.82 : 1.12) : aspect < 0.62 ? 1.28 : 1.1;

  return {
    position: [
      view.target[0] + (view.position[0] - view.target[0]) * scale,
      view.target[1] + (view.position[1] - view.target[1]) * scale,
      view.target[2] + (view.position[2] - view.target[2]) * scale,
    ],
    target: view.target,
  };
}

export const ACTIVE_EXPERT_OFFSETS: number[][] = MOE_LAYERS.map((meta) => {
  const offset = (meta.index * 19) % 32;
  return Array.from({ length: ACTIVE_EXPERTS }, (_, k) => {
    return (Math.floor((k * EXPERTS) / ACTIVE_EXPERTS) + offset) % EXPERTS;
  });
});

export const MOE_LAYER_TO_SLOT: Record<number, number> = Object.fromEntries(
  MOE_LAYERS.map((meta, slot) => [meta.index, slot]),
);
