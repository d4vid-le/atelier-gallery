export type ExhibitStatus = "live" | "forthcoming" | "research";

export type SceneId = "qwen4" | "deepseek41" | "glm54" | "lewm" | "jepa" | "muse";

export type ProbeKind =
  | "token"
  | "context"
  | "sigreg"
  | "cem"
  | "slice"
  | "lambda"
  | "memory"
  | "draft";

export type ExhibitProbeState = {
  /** 0..1 through the executed token path (GLM-5.4). */
  tokenT: number;
  /** 0..1 through the context-length sweep (GLM-5.4 KV memory; Muse Glimmer KV memory). */
  contextT: number;
  /** 0..1 → λ 0..0.2, SIGReg weight on LeWM. 0.5 → λ 0.1 (the paper default). */
  sigregT: number;
  /** 0..1 → CEM iterations 1..30 on LeWM. 1 → 30 iterations. */
  cemT: number;
  /** 0..1 → sweep across the 1024 random projection directions (JEPA). */
  sliceT: number;
  /** 0..1 → λ 0..0.1, loss balance on JEPA. 0.5 → λ 0.05 (the paper default). */
  lambdaT: number;
  /** 0..1 → DFlash-2 draft block size 1..16 (Muse Glimmer). 1 → 16 tokens. */
  draftT: number;
};

export const DEFAULT_PROBE_STATE: ExhibitProbeState = {
  tokenT: 0.5,
  contextT: 0.55,
  sigregT: 0.5,
  cemT: 1,
  sliceT: 0.3,
  lambdaT: 0.5,
  draftT: 1,
};

export type ProbeRef = {
  current: ExhibitProbeState;
};

export type ExhibitStat = {
  value: string;
  label: string;
};

export type Fact = {
  label: string;
  value: string;
};

export type GalleryExhibit = {
  slug: string;
  plate: string;
  name: string;
  suffix?: string;
  sculpture: string;
  family: string;
  familyShort: string;
  maker: string;
  year: string;
  released: string;
  status: ExhibitStatus;
  summary: string;
  dek: string;
  stats: ExhibitStat[];
  tags: string[];
  facts: Fact[];
  accent: string;
  accentSoft: string;
  formulaA: string;
  formulaB: string;
  poster?: string;
  scene: SceneId;
  tourStops: number;
  stageNote: string;
};

export type ForthcomingExhibit = {
  plate: string;
  name: string;
  family: string;
  description: string;
  status: "Forthcoming" | "In research";
};

export type LegendItem = {
  color: string;
  label: string;
};

export type Chapter = {
  id: string;
  kicker: string;
  title: string;
  body: string;
  detail?: string;
  legend?: LegendItem[];
  callout?: string;
  /** Optional interactive probe rendered in the tour panel for this stop. */
  probe?: ProbeKind;
};

export type Source = {
  label: string;
  href: string;
  note?: string;
};

export type SpecRow = {
  label: string;
  value: string;
  note?: string;
};

export type IdeaCard = {
  number: string;
  title: string;
  body: string;
};

export type FormulaSegment = {
  text: string;
  tone?: "num" | "op" | "plain" | "group-a" | "group-b";
};

export type FormulaContent = {
  label: string;
  segments: FormulaSegment[];
  foot: string;
};

export type ChartSegment = {
  label: string;
  value: string;
  color: string;
  /** Percentage of a whole; used by stacked "share" charts. */
  share?: number;
  /** 0..1 magnitude relative to the chart's largest value; used by "bars" charts. */
  ratio?: number;
  /** Right-hand annotation for "bars" charts. */
  meta?: string;
};

export type ChartContent = {
  kind: "share" | "bars";
  index: string;
  eyebrow: string;
  heading: string;
  ariaLabel: string;
  segments: ChartSegment[];
  notes: { label: string; text: string }[];
};

export type ExhibitContent = {
  exhibit: GalleryExhibit;
  chapters: Chapter[];
  lead: string;
  formula: FormulaContent;
  ideas: IdeaCard[];
  chart: ChartContent;
  specs: SpecRow[];
  sources: Source[];
  disclaimer: string;
  truth: {
    literal: string;
    metaphor: string;
  };
};
