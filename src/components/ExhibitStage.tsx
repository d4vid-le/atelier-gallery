"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Component,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import type {
  Chapter,
  ExhibitProbeState,
  ProbeKind,
  ProbeRef,
  SceneId,
} from "@/content/types";
import { DEFAULT_PROBE_STATE } from "@/content/types";
import { withBasePath } from "@/lib/basePath";
import type { ChapterId as QwenChapterId } from "@/scenes/qwen4/layout";
import type { ChapterId as DeepSeekChapterId } from "@/scenes/deepseek41/layout";
import {
  contextInfo,
  tokenStep,
  type ChapterId as GlmChapterId,
} from "@/scenes/glm54/layout";
import type { ChapterId as LeWmChapterId } from "@/scenes/lewm/layout";
import type { ChapterId as JepaChapterId } from "@/scenes/jepa/layout";
import {
  museContextInfo,
  type ChapterId as MuseChapterId,
} from "@/scenes/muse/layout";
import { usePrefersReducedMotion } from "@/scenes/qwen4/helpers";
import "@/styles/stage.css";

const Qwen4Canvas = dynamic(() => import("@/scenes/qwen4/Qwen4Canvas"), {
  ssr: false,
});

const DeepSeek41Canvas = dynamic(() => import("@/scenes/deepseek41/DeepSeekCanvas"), {
  ssr: false,
});

const Glm54Canvas = dynamic(() => import("@/scenes/glm54/Glm54Canvas"), {
  ssr: false,
});

const LeWmCanvas = dynamic(() => import("@/scenes/lewm/LeWmCanvas"), {
  ssr: false,
});

const JepaCanvas = dynamic(() => import("@/scenes/jepa/JepaCanvas"), {
  ssr: false,
});

const MuseCanvas = dynamic(() => import("@/scenes/muse/MuseCanvas"), {
  ssr: false,
});

/* ——— Interactive probes (token, context, λ, CEM iterations, slices) ————— */

function formatTokens(value: number) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 100_000) return `${Math.round(value / 1000)}K`;
  if (value >= 1000) return `${(value / 1000).toFixed(1)}K`;
  return `${Math.round(value)}`;
}

function ProbeShell({
  label,
  readout,
  value,
  onChange,
  ariaLabel,
  scale,
  min = 0.001,
  max = 1,
  step = 0.001,
}: {
  label: string;
  readout: string;
  value: number;
  onChange: (next: number) => void;
  ariaLabel: string;
  scale: string[];
  min?: number;
  max?: number;
  step?: number;
}) {
  return (
    <div className="probe">
      <div className="probe__head">
        <span className="probe__label">{label}</span>
        <span className="probe__readout" aria-live="polite">
          {readout}
        </span>
      </div>
      <input
        className="probe__range"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={ariaLabel}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <div className="probe__scale" aria-hidden="true">
        {scale.map((item) => (
          <span key={item}>{item}</span>
        ))}
      </div>
    </div>
  );
}

function ProbeControl({ kind, probeRef }: { kind: ProbeKind; probeRef: ProbeRef }) {
  const [values, setValues] = useState<ExhibitProbeState>({ ...DEFAULT_PROBE_STATE });

  useEffect(() => {
    setValues({ ...probeRef.current });
  }, [probeRef]);

  if (kind === "token") {
    const step = tokenStep(values.tokenT);
    const readout = step.executed
      ? `Call ${String(step.executed).padStart(3, "0")} / 106 · ${step.passLabel} · L${(step.layerIndex ?? 0) + 1}`
      : `${step.passLabel} · ${step.layerLabel}`;
    return (
      <ProbeShell
        label="Token pulse"
        readout={readout}
        value={values.tokenT}
        onChange={(next) => {
          probeRef.current.tokenT = next;
          setValues((previous) => ({ ...previous, tokenT: next }));
        }}
        ariaLabel="Token pulse — scrub through the 106 executed layer calls"
        scale={["Prelude L1–26", "Loop L27–54 × 2", "Coda L55–78"]}
      />
    );
  }

  if (kind === "context") {
    const info = contextInfo(values.contextT);
    const mainKv =
      info.mainGB >= 1
        ? `${info.mainGB.toFixed(2)} GB`
        : `${(info.mainBytes / 1e6).toFixed(1)} MB`;
    return (
      <ProbeShell
        label="Context length"
        readout={`${formatTokens(info.tokens)} tokens · main KV ${mainKv} BF16 · loop-2 window ${info.windowMB.toFixed(2)} MB (fixed)`}
        value={values.contextT}
        onChange={(next) => {
          probeRef.current.contextT = next;
          setValues((previous) => ({ ...previous, contextT: next }));
        }}
        ariaLabel="Context length on a logarithmic scale from 4 thousand to 1 million tokens"
        scale={["4K", "128K", "1M"]}
      />
    );
  }

  if (kind === "sigreg") {
    const lambda = values.sigregT * 0.2;
    const state =
      lambda < 0.012 ? "collapse" : lambda < 0.094 ? "Gaussian forming" : "isotropic Gaussian";
    return (
      <ProbeShell
        label="SIGReg weight λ"
        readout={`λ = ${lambda.toFixed(3)} · ${state}`}
        value={values.sigregT}
        onChange={(next) => {
          probeRef.current.sigregT = next;
          setValues((previous) => ({ ...previous, sigregT: next }));
        }}
        ariaLabel="SIGReg weight lambda — from zero (representation collapse) to 0.2"
        scale={["λ 0 · collapse", "λ 0.1 default", "λ 0.2"]}
      />
    );
  }

  if (kind === "cem") {
    const iterations = Math.max(1, Math.round(1 + values.cemT * 29));
    return (
      <ProbeShell
        label="CEM iterations"
        readout={`iter ${iterations} / 30 · 300 samples → 30 elites · horizon 5 · planning < 1 s`}
        value={values.cemT}
        onChange={(next) => {
          probeRef.current.cemT = next;
          setValues((previous) => ({ ...previous, cemT: next }));
        }}
        ariaLabel="Cross-entropy method iterations, from 1 to 30"
        scale={["1 · wide fan", "15 iterations", "30 · converged"]}
      />
    );
  }

  if (kind === "slice") {
    const index = Math.round(values.sliceT * 1023) + 1;
    return (
      <ProbeShell
        label="Projection slice"
        readout={`u${index} / 1024 · project embeddings onto one random direction · Epps–Pulley`}
        value={values.sliceT}
        onChange={(next) => {
          probeRef.current.sliceT = next;
          setValues((previous) => ({ ...previous, sliceT: next }));
        }}
        ariaLabel="Sweep the active one-dimensional projection direction through random unit vectors"
        scale={["u₁", "random unit direction", "u₁₀₂₄"]}
      />
    );
  }

  if (kind === "memory") {
    const info = museContextInfo(values.contextT);
    return (
      <ProbeShell
        label="Context length"
        readout={`${formatTokens(info.tokens)} tokens · global KV ${info.globalGiB.toFixed(2)} GiB BF16 (${info.global4BitGiB.toFixed(2)} GiB 4-bit) · local ${info.localMiB.toFixed(0)} MiB fixed`}
        value={values.contextT}
        onChange={(next) => {
          probeRef.current.contextT = next;
          setValues((previous) => ({ ...previous, contextT: next }));
        }}
        ariaLabel="Context length on a logarithmic scale from 4 thousand to 1 million tokens — the 13 global KV spokes grow while the 39 local windows stay capped"
        scale={["4K", "128K", "1M"]}
      />
    );
  }

  if (kind === "draft") {
    const block = Math.max(1, Math.round(1 + values.draftT * 15));
    return (
      <ProbeShell
        label="Speculative block"
        readout={`block ${block} tokens · 1 drafter pass → verified in parallel by the 30B model`}
        value={values.draftT}
        onChange={(next) => {
          probeRef.current.draftT = next;
          setValues((previous) => ({ ...previous, draftT: next }));
        }}
        ariaLabel="Speculative draft block size, from 1 to 16 tokens"
        scale={["1 token", "8 tokens", "16 tokens"]}
      />
    );
  }

  const lambda = values.lambdaT * 0.1;
  const state = lambda < 0.01 ? "collapse" : "isotropic Gaussian";
  return (
    <ProbeShell
      label="Loss balance λ"
      readout={`λ = ${lambda.toFixed(3)} · ${Math.round(lambda * 100)}% SIGReg / ${Math.round((1 - lambda) * 100)}% prediction · ${state}`}
      value={values.lambdaT}
      onChange={(next) => {
        probeRef.current.lambdaT = next;
        setValues((previous) => ({ ...previous, lambdaT: next }));
      }}
      ariaLabel="Loss balance lambda — zero (prediction only, collapse) to 0.1"
      scale={["0 · collapse", "0.05 default", "0.10"]}
    />
  );
}

type ExhibitStageProps = {
  chapters: Chapter[];
  poster: string;
  exhibitName: string;
  plate: string;
  slug: string;
  scene: SceneId;
  stageNote: string;
};

type BoundaryProps = {
  fallback: ReactNode;
  children: ReactNode;
};

class StageBoundary extends Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (this.state.failed) return this.props.fallback;
    return this.props.children;
  }
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

export function ExhibitStage({
  chapters,
  poster,
  exhibitName,
  plate,
  slug,
  scene,
  stageNote,
}: ExhibitStageProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [resetSignal, setResetSignal] = useState(0);
  const reducedMotion = usePrefersReducedMotion();
  const probeRef = useRef<ExhibitProbeState>({ ...DEFAULT_PROBE_STATE });

  const chapter = chapters[activeIndex];
  const chapterIds = useMemo(() => chapters.map((item) => item.id), [chapters]);
  const chapterId = chapterIds[activeIndex] ?? chapterIds[0] ?? "overview";
  const total = chapters.length;
  const isLast = activeIndex === total - 1;

  const selectChapter = useCallback(
    (id: string) => {
      const index = chapterIds.indexOf(id);
      if (index >= 0) setActiveIndex(index);
    },
    [chapterIds],
  );

  const goPrevious = () => {
    setActiveIndex((index) => Math.max(0, index - 1));
  };

  const goNext = () => {
    setActiveIndex((index) => (index === total - 1 ? 0 : index + 1));
  };

  const fallback = (
    <div className="stage-webgl-fallback">
      <span className="stage-webgl-fallback__label">Static view</span>
      <p>
        The 3D stage could not start in this browser, but the full guided description, the
        parameter map and the sources are below.
      </p>
    </div>
  );

  return (
    <section
      id="stage"
      className="exhibit-stage"
      aria-label={`${exhibitName} guided 3D exhibit`}
    >
      {/* Full-bleed artwork first */}
      <div className="hero-stage">
        <div
          className="hero-stage__canvas"
          role="img"
          aria-label={`Interactive 3D model of ${exhibitName}. Use the tour controls to move between stops and read the description below.`}
        >
          <img className="stage-poster" src={withBasePath(poster)} alt="" aria-hidden="true" />
          <div className="hero-stage__vignette" aria-hidden="true" />
          <div className="hero-stage__host">
            <StageBoundary fallback={fallback}>
              {scene === "qwen4" ? (
                <Qwen4Canvas
                  chapterId={chapterId as QwenChapterId}
                  resetSignal={resetSignal}
                  reducedMotion={reducedMotion}
                  onSelectChapter={selectChapter}
                  probeRef={probeRef}
                />
              ) : scene === "deepseek41" ? (
                <DeepSeek41Canvas
                  chapterId={chapterId as DeepSeekChapterId}
                  resetSignal={resetSignal}
                  reducedMotion={reducedMotion}
                  onSelectChapter={selectChapter}
                  probeRef={probeRef}
                />
              ) : scene === "glm54" ? (
                <Glm54Canvas
                  chapterId={chapterId as GlmChapterId}
                  resetSignal={resetSignal}
                  reducedMotion={reducedMotion}
                  onSelectChapter={selectChapter}
                  probeRef={probeRef}
                />
              ) : scene === "lewm" ? (
                <LeWmCanvas
                  chapterId={chapterId as LeWmChapterId}
                  resetSignal={resetSignal}
                  reducedMotion={reducedMotion}
                  onSelectChapter={selectChapter}
                  probeRef={probeRef}
                />
              ) : scene === "jepa" ? (
                <JepaCanvas
                  chapterId={chapterId as JepaChapterId}
                  resetSignal={resetSignal}
                  reducedMotion={reducedMotion}
                  onSelectChapter={selectChapter}
                  probeRef={probeRef}
                />
              ) : (
                <MuseCanvas
                  chapterId={chapterId as MuseChapterId}
                  resetSignal={resetSignal}
                  reducedMotion={reducedMotion}
                  onSelectChapter={selectChapter}
                  probeRef={probeRef}
                />
              )}
            </StageBoundary>
          </div>
        </div>

        <div className="hero-top">
          <div className="hero-top__inner">
            <div className="hero-brand">
              <Link href="/" className="hero-wordmark" aria-label="Atelier Gallery — home">
                <span className="hero-wordmark__name">Atelier</span>
                <span className="hero-wordmark__sub">Gallery</span>
              </Link>
              <span className="hero-brand__rule" aria-hidden="true" />
              <span className="hero-crumb">
                <strong>Plate {plate}</strong>
                <span aria-hidden="true">/</span>
                <span>{exhibitName}</span>
              </span>
            </div>

            <span className="hero-hint">
              Drag to orbit <i>·</i> Scroll to zoom <i>·</i> Click a part
            </span>

            <nav className="hero-nav" aria-label="Exhibit">
              <Link href={`/?at=${slug}`} className="hero-nav__link">
                <span aria-hidden="true">←</span> Museum
              </Link>
              <Link href="/catalogue/" className="hero-nav__link">
                Catalogue
              </Link>
              <a href="#exhibit-info" className="hero-nav__link">
                The notes <span aria-hidden="true">↓</span>
              </a>
            </nav>
          </div>
        </div>

        <div className="hero-hud">
          <div className="hero-hud__inner">
            <div className="hero-hud__chapter" aria-hidden="true">
              <span className="hero-hud__count">
                <strong>{pad(activeIndex + 1)}</strong> / {pad(total)}
              </span>
              <span className="hero-hud__rule" />
              <span className="hero-hud__kicker">{chapter.kicker}</span>
            </div>

            <div className="hero-hud__progress" role="group" aria-label="Tour stops">
              {chapters.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  className={`hero-tick${index === activeIndex ? " is-active" : ""}${
                    index < activeIndex ? " is-past" : ""
                  }`}
                  onClick={() => setActiveIndex(index)}
                  aria-label={`Stop ${index + 1}: ${item.kicker}`}
                  aria-current={index === activeIndex ? "step" : undefined}
                >
                  <span aria-hidden="true" />
                </button>
              ))}
            </div>

            <div className="hero-hud__actions">
              <button
                type="button"
                className="hero-action hero-action--reset"
                onClick={() => setResetSignal((value) => value + 1)}
                aria-label="Reset camera view"
                title="Reset view"
              >
                <svg viewBox="0 0 16 16" aria-hidden="true">
                  <path
                    d="M13.2 8a5.2 5.2 0 1 1-1.53-3.68M13.4 2.2v3.1h-3.1"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>Reset</span>
              </button>
              <button
                type="button"
                className="hero-action"
                onClick={goPrevious}
                disabled={activeIndex === 0}
                aria-label="Previous stop"
              >
                <span aria-hidden="true">←</span>
              </button>
              <button
                type="button"
                className="hero-action hero-action--next"
                onClick={goNext}
                aria-label={isLast ? "Start over at the first stop" : "Next stop"}
              >
                <span aria-hidden="true">{isLast ? "↺" : "→"}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Tour text underneath the artwork */}
      <div className="tour-panel">
        <div className="tour-panel__inner container">
          <div className="tour-panel__lead" key={`${chapter.id}-lead`}>
            <p className="eyebrow">
              <span className="eyebrow__index">{pad(activeIndex + 1)}</span>
              <span className="eyebrow__rule" aria-hidden="true" />
              {chapter.kicker}
              <span className="tour-panel__of">of {pad(total)}</span>
            </p>
            <h2 className="tour-panel__title">{chapter.title}</h2>

            <div className="tour-nav">
              <button
                type="button"
                className="tour-nav__btn"
                onClick={goPrevious}
                disabled={activeIndex === 0}
              >
                <span aria-hidden="true">←</span>
                Previous
              </button>
              <button
                type="button"
                className="tour-nav__btn tour-nav__btn--next"
                onClick={goNext}
              >
                {isLast ? "Start over" : "Next stop"}
                <span aria-hidden="true">{isLast ? "↺" : "→"}</span>
              </button>
            </div>
          </div>

          <div className="tour-panel__content" key={`${chapter.id}-content`} aria-live="polite">
            <p className="tour-panel__text">{chapter.body}</p>

            {chapter.legend && chapter.legend.length > 0 ? (
              <ul className="tour-legend" aria-label="Colour key">
                {chapter.legend.map((item) => (
                  <li key={item.label}>
                    <span
                      className="tour-legend__swatch"
                      style={{ "--swatch": item.color } as CSSProperties}
                      aria-hidden="true"
                    />
                    {item.label}
                  </li>
                ))}
              </ul>
            ) : null}

            {chapter.detail ? (
              <p className="tour-detail">
                <span>Spec</span>
                {chapter.detail}
              </p>
            ) : null}

            {chapter.probe ? (
              <ProbeControl kind={chapter.probe} probeRef={probeRef} />
            ) : null}
          </div>
        </div>
      </div>

      <p className="stage-note container">
        <span>Reading the sculpture</span>
        {stageNote}
      </p>
    </section>
  );
}
