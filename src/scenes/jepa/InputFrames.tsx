"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  COMPONENTS,
  CONTEXT_FRAME_POS,
  FRAME_SIZE,
  TARGET_FRAME_POS,
  type ChapterId,
} from "./layout";
import {
  createPatchMosaicTexture,
  createRadialTexture,
  smoothstep,
  useDampedNumber,
} from "./helpers";

type InputFramesProps = {
  chapterId: ChapterId;
  onSelect: (chapter: ChapterId) => void;
};

export function InputFrames({ chapterId, onSelect }: InputFramesProps) {
  const level = useDampedNumber(COMPONENTS[chapterId].frames, 4.2);
  const ctxMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const tgtMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const echoMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const haloMatRef = useRef<THREE.SpriteMaterial>(null);
  const frameGroups = useRef<Array<THREE.Group | null>>([]);

  const setup = useMemo(() => {
    const ctxTexture = createPatchMosaicTexture(211, "#7fe3dc");
    const tgtTexture = createPatchMosaicTexture(223, "#93a9df");
    const backing = new THREE.MeshStandardMaterial({
      color: "#0a0f14",
      roughness: 0.42,
      metalness: 0.64,
    });
    const track = new THREE.MeshStandardMaterial({
      color: "#0c0e14",
      roughness: 0.42,
      metalness: 0.7,
    });
    const haloTexture = createRadialTexture(
      "rgba(200, 250, 246, 0.8)",
      "rgba(90, 190, 205, 0.2)",
      "rgba(0,0,0,0)",
    );
    return { ctxTexture, tgtTexture, backing, track, haloTexture };
  }, []);

  useEffect(() => {
    return () => {
      setup.ctxTexture.dispose();
      setup.tgtTexture.dispose();
      setup.backing.dispose();
      setup.track.dispose();
      setup.haloTexture.dispose();
    };
  }, [setup]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "";
    };
  }, []);

  useFrame((state) => {
    const time = state.clock.elapsedTime;
    const eased = smoothstep(Math.min(1, Math.max(0, level.current)));
    if (ctxMatRef.current) ctxMatRef.current.opacity = 0.04 + eased * 0.94;
    if (tgtMatRef.current) tgtMatRef.current.opacity = 0.04 + eased * 0.86;
    if (echoMatRef.current) echoMatRef.current.opacity = 0.015 + eased * 0.3;
    if (haloMatRef.current) haloMatRef.current.opacity = 0.02 + eased * 0.24;

    frameGroups.current.forEach((group, index) => {
      if (!group) return;
      group.position.y =
        (index === 0 ? CONTEXT_FRAME_POS.y : TARGET_FRAME_POS.y) +
        Math.sin(time * 0.9 + index * 1.3) * 0.03 * (0.3 + eased);
    });
  });

  const frames = [
    {
      pos: CONTEXT_FRAME_POS,
      texture: setup.ctxTexture,
      target: false,
      matRef: ctxMatRef,
      rotation: 0.22,
    },
    {
      pos: TARGET_FRAME_POS,
      texture: setup.tgtTexture,
      target: true,
      matRef: tgtMatRef,
      rotation: -0.22,
    },
  ];

  return (
    <group>
      {frames.map((frame, index) => (
        <group key={index}>
          <group
            ref={(group) => {
              frameGroups.current[index] = group;
            }}
            position={frame.pos}
            rotation-y={frame.rotation}
            rotation-x={-0.06}
            onClick={(event) => {
              event.stopPropagation();
              onSelect("views");
            }}
            onPointerOver={(event) => {
              event.stopPropagation();
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              document.body.style.cursor = "";
            }}
          >
            {frame.target ? (
              <sprite position={[0, 0, -0.12]} scale={[2.6, 2.6, 1]}>
                <spriteMaterial
                  ref={haloMatRef}
                  map={setup.haloTexture}
                  color="#93a9df"
                  transparent
                  opacity={0.2}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                  toneMapped={false}
                />
              </sprite>
            ) : null}
            <mesh position={[0, 0, -0.04]} material={setup.backing}>
              <boxGeometry args={[FRAME_SIZE + 0.1, FRAME_SIZE + 0.1, 0.05]} />
            </mesh>
            {frame.target ? (
              <mesh position={[0.025, 0.03, -0.028]}>
                <planeGeometry args={[FRAME_SIZE * 1.07, FRAME_SIZE * 1.07]} />
                <meshBasicMaterial
                  ref={echoMatRef}
                  map={frame.texture}
                  color="#9fb2e0"
                  transparent
                  opacity={0.25}
                  blending={THREE.AdditiveBlending}
                  depthWrite={false}
                  toneMapped={false}
                />
              </mesh>
            ) : null}
            <mesh position={[0, 0, 0.003]}>
              <planeGeometry args={[FRAME_SIZE, FRAME_SIZE]} />
              <meshBasicMaterial
                ref={frame.matRef}
                map={frame.texture}
                color={frame.target ? "#cdd8f0" : "#e4fffb"}
                transparent
                opacity={0.9}
                toneMapped={false}
              />
            </mesh>
            <mesh>
              <boxGeometry args={[FRAME_SIZE + 0.34, FRAME_SIZE + 0.34, 0.26]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
            </mesh>
          </group>

          {/* Small stands under the two views */}
          <mesh position={[frame.pos.x, frame.pos.y * 0.47, frame.pos.z - 0.1]}>
            <cylinderGeometry args={[0.03, 0.036, frame.pos.y - 0.3, 10]} />
            <primitive object={setup.track} attach="material" />
          </mesh>
          <mesh position={[frame.pos.x, 0.045, frame.pos.z - 0.1]} material={setup.track}>
            <cylinderGeometry args={[0.22, 0.27, 0.09, 24]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
