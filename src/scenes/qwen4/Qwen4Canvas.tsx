"use client";

import { Suspense, type CSSProperties } from "react";
import { Canvas } from "@react-three/fiber";
import { Environment, Html, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import type { ProbeRef } from "@/content/types";
import { Base } from "./Base";
import { CameraRig } from "./CameraRig";
import { Crowns } from "./Crowns";
import { GateFrames } from "./GateFrames";
import { MtpGhost } from "./MtpGhost";
import { PleBeams, PleLibrary } from "./Ple";
import { Rails } from "./Rails";
import { Station } from "./Stations";
import { VisionPrism } from "./VisionPrism";
import {
  CALLOUTS,
  CAMERA_VIEWS,
  LAYER_COUNT,
  type ChapterId,
} from "./layout";

export type Qwen4CanvasProps = {
  chapterId: ChapterId;
  resetSignal: number;
  reducedMotion: boolean;
  onSelectChapter: (chapter: ChapterId) => void;
  probeRef?: ProbeRef;
};

function QwenColumn({
  chapterId,
  onSelectChapter,
}: {
  chapterId: ChapterId;
  onSelectChapter: (chapter: ChapterId) => void;
}) {
  return (
    <group>
      <Base chapterId={chapterId} />
      <Rails chapterId={chapterId} onSelect={onSelectChapter} />
      <GateFrames chapterId={chapterId} />

      {Array.from({ length: LAYER_COUNT }).map((_, layer) => (
        <Station
          key={layer}
          layer={layer}
          chapterId={chapterId}
          onSelect={onSelectChapter}
        />
      ))}

      <Crowns chapterId={chapterId} onSelect={onSelectChapter} />
      <PleLibrary chapterId={chapterId} onSelect={onSelectChapter} />
      <PleBeams chapterId={chapterId} />
      <VisionPrism chapterId={chapterId} onSelect={onSelectChapter} />
      <MtpGhost chapterId={chapterId} onSelect={onSelectChapter} />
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

export default function Qwen4Canvas({
  chapterId,
  resetSignal,
  reducedMotion,
  onSelectChapter,
}: Qwen4CanvasProps) {
  return (
    <Canvas
      className="qwen-canvas"
      dpr={[1, 1.75]}
      camera={{
        fov: 33,
        near: 0.1,
        far: 140,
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
      <ambientLight intensity={0.2} color="#aab3f5" />
      <directionalLight position={[7, 12, 9]} intensity={1.35} color="#ffe9d2" />
      <directionalLight position={[-8, 6, -6]} intensity={0.55} color="#7f73e8" />
      <pointLight
        position={[1.0, 5.6, 5.6]}
        intensity={22}
        distance={16}
        decay={2}
        color="#ffecd4"
      />
      <pointLight
        position={[-4.6, 2.0, 3.4]}
        intensity={11}
        distance={9}
        decay={2}
        color="#ffc98f"
      />
      <pointLight
        position={[4.6, 8.4, -2.6]}
        intensity={10}
        distance={9}
        decay={2}
        color="#9d8fff"
      />

      <Suspense fallback={null}>
        <Environment resolution={128} frames={1} environmentIntensity={0.55}>
          <Lightformer
            form="rect"
            intensity={1.6}
            color="#ffe8cf"
            position={[6, 8, 4]}
            scale={[4, 7, 1]}
            target={[0, 4.2, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.15}
            color="#7464e8"
            position={[-7, 4, -2]}
            scale={[4, 9, 1]}
            target={[0, 4.2, 0]}
          />
          <Lightformer
            form="rect"
            intensity={0.9}
            color="#4bc9c2"
            position={[4, 2, -7]}
            scale={[5, 4, 1]}
            target={[0, 4.2, 0]}
          />
          <Lightformer
            form="ring"
            intensity={0.65}
            color="#ffd7a8"
            position={[0.8, 11, 2]}
            scale={2.5}
            target={[0, 4.2, 0]}
          />
        </Environment>

        <QwenColumn chapterId={chapterId} onSelectChapter={onSelectChapter} />
        <Callouts chapterId={chapterId} />
        <CameraRig
          chapterId={chapterId}
          resetSignal={resetSignal}
          reducedMotion={reducedMotion}
        />
      </Suspense>
    </Canvas>
  );
}
