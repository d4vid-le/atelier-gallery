"use client";

import { Suspense, type CSSProperties } from "react";
import { Canvas } from "@react-three/fiber";
import { Environment, Html, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import type { ProbeRef } from "@/content/types";
import { Base } from "./Base";
import { CameraRig } from "./CameraRig";
import { Drafter } from "./Drafter";
import { Encoder } from "./Encoder";
import { MemoryDial } from "./MemoryDial";
import { QuantDock } from "./QuantDock";
import { Spire } from "./Spire";
import { CALLOUTS, CAMERA_VIEWS, type ChapterId } from "./layout";

export type MuseCanvasProps = {
  chapterId: ChapterId;
  resetSignal: number;
  reducedMotion: boolean;
  onSelectChapter: (chapter: ChapterId) => void;
  probeRef?: ProbeRef;
};

function SlidingSpire({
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
      <Base />
      <MemoryDial chapterId={chapterId} probeRef={probeRef} onSelect={onSelectChapter} />
      <Encoder chapterId={chapterId} onSelect={onSelectChapter} />
      <Spire chapterId={chapterId} onSelect={onSelectChapter} />
      <Drafter chapterId={chapterId} probeRef={probeRef} onSelect={onSelectChapter} />
      <QuantDock chapterId={chapterId} onSelect={onSelectChapter} />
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
            className={`scene-callout${callout.align === "left" ? " scene-callout--left" : ""}${callout.wrap ? " scene-callout--wrap" : ""}`}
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

export default function MuseCanvas({
  chapterId,
  resetSignal,
  reducedMotion,
  onSelectChapter,
  probeRef,
}: MuseCanvasProps) {
  return (
    <Canvas
      className="muse-canvas"
      dpr={[1, 1.75]}
      camera={{
        fov: 33,
        near: 0.1,
        far: 260,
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
      <pointLight position={[-0.3, 6.4, 4.6]} intensity={28} distance={16} decay={2} color="#e8f6ff" />
      <pointLight position={[-4.6, 4.4, 3.2]} intensity={14} distance={10} decay={2} color="#7fe3dc" />
      <pointLight position={[2.4, 9.8, 3.2]} intensity={16} distance={11} decay={2} color="#ffb6d2" />
      <pointLight position={[0.6, 2.0, 6.2]} intensity={9} distance={10} decay={2} color="#bfd0ff" />

      <Suspense fallback={null}>
        <Environment resolution={128} frames={1} environmentIntensity={0.55}>
          <Lightformer
            form="rect"
            intensity={1.45}
            color="#ffe8cf"
            position={[7, 10, 5]}
            scale={[5, 7, 1]}
            target={[0, 5.0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.05}
            color="#7464e8"
            position={[-8, 6, -2]}
            scale={[5, 8, 1]}
            target={[0, 5.0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={0.95}
            color="#4bc9c2"
            position={[-5, 3, -7]}
            scale={[5, 4, 1]}
            target={[0, 5.0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.0}
            color="#ff9fbf"
            position={[5, 6, -6]}
            scale={[4, 4, 1]}
            target={[0, 5.0, 0]}
          />
          <Lightformer
            form="ring"
            intensity={0.6}
            color="#e6fffc"
            position={[0.2, 14, 2]}
            scale={3.2}
            target={[0, 5.0, 0]}
          />
        </Environment>

        <SlidingSpire
          chapterId={chapterId}
          onSelectChapter={onSelectChapter}
          probeRef={probeRef}
        />
        <Callouts chapterId={chapterId} />
        <CameraRig chapterId={chapterId} resetSignal={resetSignal} reducedMotion={reducedMotion} />
      </Suspense>
    </Canvas>
  );
}
