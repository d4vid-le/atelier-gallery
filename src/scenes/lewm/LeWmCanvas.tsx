"use client";

import { Suspense, type CSSProperties } from "react";
import { Canvas } from "@react-three/fiber";
import { Environment, Html, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import type { ProbeRef } from "@/content/types";
import { Base } from "./Base";
import { CameraRig } from "./CameraRig";
import { Encoder } from "./Encoder";
import { LatentGlobe } from "./Globe";
import { Planning } from "./Planning";
import { Predictor } from "./Predictor";
import { Probes } from "./Probes";
import { TargetBranch } from "./TargetBranch";
import { CALLOUTS, CAMERA_VIEWS, type ChapterId } from "./layout";

export type LeWmCanvasProps = {
  chapterId: ChapterId;
  resetSignal: number;
  reducedMotion: boolean;
  onSelectChapter: (chapter: ChapterId) => void;
  probeRef?: ProbeRef;
};

function Orrery({
  chapterId,
  onSelectChapter,
  probeRef,
}: {
  chapterId: ChapterId;
  onSelectChapter: (chapter: ChapterId) => void;
  probeRef?: ProbeRef;
}) {
  return (
    <group>
      <Base chapterId={chapterId} onSelect={onSelectChapter} />
      <Encoder chapterId={chapterId} onSelect={onSelectChapter} />
      <LatentGlobe chapterId={chapterId} probeRef={probeRef} onSelect={onSelectChapter} />
      <Predictor chapterId={chapterId} onSelect={onSelectChapter} />
      <Planning chapterId={chapterId} probeRef={probeRef} onSelect={onSelectChapter} />
      <TargetBranch chapterId={chapterId} probeRef={probeRef} onSelect={onSelectChapter} />
      <Probes chapterId={chapterId} onSelect={onSelectChapter} />
    </group>
  );
}

function Callouts({ chapterId }: { chapterId: ChapterId }) {
  const callouts = CALLOUTS[chapterId] ?? [];

  return (
    <>
      {callouts.map((callout) => (
        <Html
          key={`${chapterId}-${callout.label}`}
          position={callout.position}
          zIndexRange={[40, 0]}
          pointerEvents="none"
          style={{ pointerEvents: "none" }}
        >
          <div
            className={`scene-callout${callout.align === "left" ? " scene-callout--left" : ""}`}
            style={{ "--callout-color": callout.color } as CSSProperties}
          >
            <span className="scene-callout__dot" aria-hidden="true" />
            <span className="scene-callout__text">{callout.label}</span>
          </div>
        </Html>
      ))}
    </>
  );
}

export default function LeWmCanvas({
  chapterId,
  resetSignal,
  reducedMotion,
  onSelectChapter,
  probeRef,
}: LeWmCanvasProps) {
  return (
    <Canvas
      className="lewm-canvas"
      dpr={[1, 1.75]}
      camera={{
        fov: 33,
        near: 0.1,
        far: 240,
        position: CAMERA_VIEWS.overview.position,
      }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      }}
      fallback={
        <div className="stage-webgl-fallback">
          This browser could not start WebGL. The exhibit notes below describe the same
          architecture without the 3D stage.
        </div>
      }
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.0;
      }}
    >
      <ambientLight intensity={0.22} color="#b8c4f7" />
      <directionalLight position={[8, 14, 10]} intensity={1.3} color="#fff0dc" />
      <directionalLight position={[-9, 6, -7]} intensity={0.55} color="#8a7dff" />
      <pointLight
        position={[-0.35, 5.2, 3.6]}
        intensity={24}
        distance={14}
        decay={2}
        color="#e8ecff"
      />
      <pointLight
        position={[-4.4, 5.3, 2.6]}
        intensity={13}
        distance={9}
        decay={2}
        color="#7fe3dc"
      />
      <pointLight
        position={[4.7, 5.9, 2.8]}
        intensity={17}
        distance={11}
        decay={2}
        color="#ffb6d2"
      />
      <pointLight
        position={[0, 1.8, 6.0]}
        intensity={10}
        distance={11}
        decay={2}
        color="#a9b8ff"
      />

      <Suspense fallback={null}>
        <Environment resolution={128} frames={1} environmentIntensity={0.55}>
          <Lightformer
            form="rect"
            intensity={1.5}
            color="#ffe8cf"
            position={[7, 9, 5]}
            scale={[5, 7, 1]}
            target={[0, 4.5, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.1}
            color="#7464e8"
            position={[-8, 5, -2]}
            scale={[5, 8, 1]}
            target={[0, 4.5, 0]}
          />
          <Lightformer
            form="rect"
            intensity={0.95}
            color="#4bc9c2"
            position={[-5, 3, -7]}
            scale={[5, 4, 1]}
            target={[0, 4.5, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.0}
            color="#ff9fbf"
            position={[5, 5, -6]}
            scale={[4, 4, 1]}
            target={[0, 4.5, 0]}
          />
          <Lightformer
            form="ring"
            intensity={0.6}
            color="#e6e0ff"
            position={[0.2, 13, 2]}
            scale={3.2}
            target={[0, 4.5, 0]}
          />
        </Environment>

        <Orrery chapterId={chapterId} onSelectChapter={onSelectChapter} probeRef={probeRef} />
        <Callouts chapterId={chapterId} />
        <CameraRig chapterId={chapterId} resetSignal={resetSignal} reducedMotion={reducedMotion} />
      </Suspense>
    </Canvas>
  );
}
