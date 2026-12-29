"use client";

import {
  Suspense,
  useCallback,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import type { ProbeRef } from "@/content/types";
import { Base } from "./Base";
import { CameraRig } from "./CameraRig";
import { Crowns } from "./Crowns";
import { GateFrames } from "./GateFrames";
import { MtpGhost } from "./MtpGhost";
import { PleBeams, PleConduit, PleLibrary } from "./Ple";
import { Rails } from "./Rails";
import { Station } from "./Stations";
import { VisionPrism } from "./VisionPrism";
import {
  CALLOUTS,
  CAMERA_VIEWS,
  LAYER_COUNT,
  type ChapterId,
  type QwenHover,
  type QwenHoverHandler,
} from "./layout";

export type Qwen4CanvasProps = {
  chapterId: ChapterId;
  resetSignal: number;
  reducedMotion: boolean;
  onSelectChapter: (chapter: ChapterId) => void;
  probeRef?: ProbeRef;
};

type Annotation = {
  id: string;
  position: [number, number, number];
};

function QwenColumn({
  chapterId,
  onSelectChapter,
  onHover,
}: {
  chapterId: ChapterId;
  onSelectChapter: (chapter: ChapterId) => void;
  onHover: QwenHoverHandler;
}) {
  return (
    <group>
      <Base chapterId={chapterId} />
      <Rails chapterId={chapterId} onSelect={onSelectChapter} onHover={onHover} />
      <GateFrames chapterId={chapterId} />

      {Array.from({ length: LAYER_COUNT }).map((_, layer) => (
        <Station
          key={layer}
          layer={layer}
          chapterId={chapterId}
          onSelect={onSelectChapter}
          onHover={onHover}
        />
      ))}

      <Crowns chapterId={chapterId} onSelect={onSelectChapter} onHover={onHover} />
      <PleLibrary chapterId={chapterId} onSelect={onSelectChapter} onHover={onHover} />
      <PleBeams chapterId={chapterId} />
      <PleConduit chapterId={chapterId} />
      <VisionPrism chapterId={chapterId} onSelect={onSelectChapter} onHover={onHover} />
      <MtpGhost chapterId={chapterId} onSelect={onSelectChapter} onHover={onHover} />
    </group>
  );
}

// Projects world-space label anchors into the DOM overlay below. Keeping callouts and the
// hover tooltip in the same React tree as the rest of the page (instead of a portal root per
// label) keeps chapter switches cheap and avoids root-unmount races with the canvas.
function AnnotationProjector({
  annotations,
  targets,
}: {
  annotations: Annotation[];
  targets: RefObject<Map<string, HTMLDivElement>>;
}) {
  const { camera, size } = useThree();
  const projected = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    const width = size.width;
    const height = size.height;
    for (const annotation of annotations) {
      const el = targets.current.get(annotation.id);
      if (!el) continue;
      projected.set(...annotation.position).project(camera);
      const onScreen = projected.z > -1 && projected.z < 1;
      const x = (projected.x * 0.5 + 0.5) * width;
      const y = (-projected.y * 0.5 + 0.5) * height;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      el.style.visibility = onScreen ? "visible" : "hidden";
    }
  });

  return null;
}

export default function Qwen4Canvas({
  chapterId,
  resetSignal,
  reducedMotion,
  onSelectChapter,
}: Qwen4CanvasProps) {
  const [hover, setHover] = useState<{ chapter: ChapterId; info: QwenHover } | null>(null);
  const handleHover = useCallback(
    (info: QwenHover | null) => {
      setHover(info ? { chapter: chapterId, info } : null);
    },
    [chapterId],
  );
  // A label captured in an earlier chapter is suppressed until the pointer picks something new.
  const visibleHover = hover && hover.chapter === chapterId ? hover.info : null;

  const targets = useRef(new Map<string, HTMLDivElement>());
  const callouts = CALLOUTS[chapterId] ?? [];
  const annotations: Annotation[] = callouts.map((callout, index) => ({
    id: `${chapterId}:${index}`,
    position: callout.position,
  }));
  if (visibleHover) {
    annotations.push({ id: "hover", position: visibleHover.position });
  }

  return (
    <>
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

          <QwenColumn
            chapterId={chapterId}
            onSelectChapter={onSelectChapter}
            onHover={handleHover}
          />
          <AnnotationProjector annotations={annotations} targets={targets} />
          <CameraRig
            chapterId={chapterId}
            resetSignal={resetSignal}
            reducedMotion={reducedMotion}
          />
        </Suspense>
      </Canvas>

      <div className="qwen-annotations" aria-hidden="true">
        {callouts.map((callout, index) => {
          const id = `${chapterId}:${index}`;
          return (
            <div
              key={id}
              ref={(el) => {
                if (el) {
                  targets.current.set(id, el);
                } else {
                  targets.current.delete(id);
                }
              }}
              className="qwen-annotation"
            >
              <div
                className={`scene-callout${callout.align === "left" ? " scene-callout--left" : ""}`}
                style={{ "--callout-color": callout.color } as CSSProperties}
              >
                <span className="scene-callout__dot" aria-hidden="true" />
                <span className="scene-callout__text">{callout.label}</span>
              </div>
            </div>
          );
        })}
        <div
          ref={(el) => {
            if (el) {
              targets.current.set("hover", el);
            } else {
              targets.current.delete("hover");
            }
          }}
          className={`qwen-annotation${visibleHover ? "" : " qwen-annotation--hidden"}`}
        >
          <div
            className="scene-hoverlabel"
            style={{ "--hover-color": visibleHover?.color ?? "#ffffff" } as CSSProperties}
          >
            <span className="scene-hoverlabel__dot" aria-hidden="true" />
            <span className="scene-hoverlabel__text">{visibleHover?.label ?? ""}</span>
          </div>
        </div>
      </div>
    </>
  );
}
