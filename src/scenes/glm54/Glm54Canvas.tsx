"use client";

import { Suspense, useRef, type CSSProperties } from "react";
import { Canvas } from "@react-three/fiber";
import { Environment, Html, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import type { ProbeRef } from "@/content/types";
import { Base } from "./Base";
import { CameraRig } from "./CameraRig";
import { DampValve, LoopArc, LoopStrands, SpineFlow } from "./Loop";
import { CacheFeed, KvRail, LoopWindow } from "./Memory";
import { MtpHead, VisionTower } from "./Sidecars";
import { Crowns, LayerStation } from "./Stations";
import {
  CALLOUTS,
  CAMERA_VIEWS,
  CACHE_RAIL_FILL,
  KV_MAX_LENGTH,
  KV_START,
  LAYERS,
  type ChapterId,
} from "./layout";

export type Glm54CanvasProps = {
  chapterId: ChapterId;
  resetSignal: number;
  reducedMotion: boolean;
  onSelectChapter: (chapter: ChapterId) => void;
  probeRef?: ProbeRef;
};

function GlmColumn({
  chapterId,
  onSelectChapter,
  probeRef,
}: {
  chapterId: ChapterId;
  onSelectChapter: (chapter: ChapterId) => void;
  probeRef?: ProbeRef;
}) {
  const cacheEndRef = useRef(
    new THREE.Vector3(
      KV_START.x + KV_MAX_LENGTH * CACHE_RAIL_FILL,
      KV_START.y,
      KV_START.z,
    ),
  );

  return (
    <group>
      <Base chapterId={chapterId} />
      <KvRail
        chapterId={chapterId}
        onSelect={onSelectChapter}
        probeRef={probeRef}
        cacheEndRef={cacheEndRef}
      />
      <CacheFeed
        chapterId={chapterId}
        onSelect={onSelectChapter}
        probeRef={probeRef}
        cacheEndRef={cacheEndRef}
      />
      <LoopWindow chapterId={chapterId} onSelect={onSelectChapter} />

      {LAYERS.map((meta) => (
        <LayerStation
          key={meta.index}
          layer={meta.index}
          chapterId={chapterId}
          onSelect={onSelectChapter}
          probeRef={probeRef}
        />
      ))}

      <Crowns chapterId={chapterId} onSelect={onSelectChapter} probeRef={probeRef} />
      <DampValve
        which={1}
        chapterId={chapterId}
        onSelect={onSelectChapter}
        probeRef={probeRef}
      />
      <DampValve
        which={2}
        chapterId={chapterId}
        onSelect={onSelectChapter}
        probeRef={probeRef}
      />
      <LoopStrands chapterId={chapterId} onSelect={onSelectChapter} probeRef={probeRef} />
      <LoopArc chapterId={chapterId} onSelect={onSelectChapter} probeRef={probeRef} />
      <SpineFlow chapterId={chapterId} onSelect={onSelectChapter} probeRef={probeRef} />
      <VisionTower chapterId={chapterId} onSelect={onSelectChapter} />
      <MtpHead chapterId={chapterId} onSelect={onSelectChapter} />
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

export default function Glm54Canvas({
  chapterId,
  resetSignal,
  reducedMotion,
  onSelectChapter,
  probeRef,
}: Glm54CanvasProps) {
  return (
    <Canvas
      className="glm-canvas"
      dpr={[1, 1.75]}
      camera={{
        fov: 33,
        near: 0.1,
        far: 180,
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
      <ambientLight intensity={0.2} color="#aab4f7" />
      <directionalLight position={[7, 12, 9]} intensity={1.35} color="#ffe9d2" />
      <directionalLight position={[-8, 6, -6]} intensity={0.55} color="#8074ec" />
      <pointLight
        position={[1.2, 5.8, 6.4]}
        intensity={22}
        distance={18}
        decay={2}
        color="#ffecd4"
      />
      <pointLight
        position={[-4.6, 2.0, 4.2]}
        intensity={10}
        distance={10}
        decay={2}
        color="#ffd0a0"
      />
      <pointLight
        position={[-3.0, 2.2, 3.0]}
        intensity={9}
        distance={8}
        decay={2}
        color="#7fe3dc"
      />
      <pointLight
        position={[4.6, 8.6, 1.6]}
        intensity={14}
        distance={12}
        decay={2}
        color="#cdd4ff"
      />
      <pointLight
        position={[2.4, 11.4, 4.4]}
        intensity={18}
        distance={16}
        decay={2}
        color="#ffe6f0"
      />

      <Suspense fallback={null}>
        <Environment resolution={128} frames={1} environmentIntensity={0.55}>
          <Lightformer
            form="rect"
            intensity={1.6}
            color="#ffe8cf"
            position={[6, 8, 4]}
            scale={[4, 7, 1]}
            target={[0, 5, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.15}
            color="#7464e8"
            position={[-7, 4, -2]}
            scale={[4, 9, 1]}
            target={[0, 5, 0]}
          />
          <Lightformer
            form="rect"
            intensity={0.9}
            color="#4bc9c2"
            position={[4, 2, -7]}
            scale={[5, 4, 1]}
            target={[0, 5, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.1}
            color="#b8c4ff"
            position={[3, 12, 6]}
            scale={[4, 5, 1]}
            target={[0, 8, 0]}
          />
          <Lightformer
            form="ring"
            intensity={0.65}
            color="#ffd7a8"
            position={[0.8, 12, 2]}
            scale={2.5}
            target={[0, 5, 0]}
          />
        </Environment>

        <GlmColumn
          chapterId={chapterId}
          onSelectChapter={onSelectChapter}
          probeRef={probeRef}
        />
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
