"use client";

import { Suspense, type CSSProperties } from "react";
import { Canvas } from "@react-three/fiber";
import { Environment, Html, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import type { ProbeRef } from "@/content/types";
import { Base } from "./Base";
import { CameraRig } from "./CameraRig";
import { ContextSpring } from "./ContextSpring";
import { GhostSpring } from "./GhostSpring";
import { InputFrames } from "./InputFrames";
import { Orb } from "./Orb";
import { PredictorArms } from "./PredictorArms";
import { CALLOUTS, CAMERA_VIEWS, type ChapterId } from "./layout";

export type JepaCanvasProps = {
  chapterId: ChapterId;
  resetSignal: number;
  reducedMotion: boolean;
  onSelectChapter: (chapter: ChapterId) => void;
  probeRef?: ProbeRef;
};

function TwinBranch({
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
      <Base probeRef={probeRef} onSelect={onSelectChapter} />
      <Orb chapterId={chapterId} probeRef={probeRef} onSelect={onSelectChapter} />
      <InputFrames chapterId={chapterId} onSelect={onSelectChapter} />
      <ContextSpring chapterId={chapterId} onSelect={onSelectChapter} />
      <GhostSpring chapterId={chapterId} probeRef={probeRef} onSelect={onSelectChapter} />
      <PredictorArms chapterId={chapterId} probeRef={probeRef} onSelect={onSelectChapter} />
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

export default function JepaCanvas({
  chapterId,
  resetSignal,
  reducedMotion,
  onSelectChapter,
  probeRef,
}: JepaCanvasProps) {
  return (
    <Canvas
      className="jepa-canvas"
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
      <ambientLight intensity={0.22} color="#c2c0f2" />
      <directionalLight position={[7, 14, 11]} intensity={1.3} color="#fff1e2" />
      <directionalLight position={[-8, 6, -7]} intensity={0.55} color="#ff9d80" />
      <pointLight position={[0, 7.4, 4.8]} intensity={26} distance={16} decay={2} color="#ffe9df" />
      <pointLight position={[0, 10.2, 0.6]} intensity={14} distance={12} decay={2} color="#a79bff" />
      <pointLight position={[-3.0, 4.6, 3.4]} intensity={12} distance={9} decay={2} color="#7fe3dc" />
      <pointLight position={[3.0, 5.2, 3.2]} intensity={12} distance={9} decay={2} color="#9fb4f0" />
      <pointLight position={[0, 2.2, 4.2]} intensity={9} distance={8} decay={2} color="#cfd9ff" />

      <Suspense fallback={null}>
        <Environment resolution={128} frames={1} environmentIntensity={0.55}>
          <Lightformer
            form="rect"
            intensity={1.45}
            color="#ffe8cf"
            position={[7, 9, 5]}
            scale={[5, 7, 1]}
            target={[0, 6.0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.05}
            color="#ff8b78"
            position={[-8, 5, -2]}
            scale={[5, 8, 1]}
            target={[0, 6.0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={0.95}
            color="#4bc9c2"
            position={[-4, 3, -7]}
            scale={[5, 4, 1]}
            target={[0, 6.0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.0}
            color="#a79bff"
            position={[5, 6, -6]}
            scale={[4, 4, 1]}
            target={[0, 6.0, 0]}
          />
          <Lightformer
            form="ring"
            intensity={0.6}
            color="#fff1e2"
            position={[0.2, 15, 2]}
            scale={3.2}
            target={[0, 6.0, 0]}
          />
        </Environment>

        <TwinBranch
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
