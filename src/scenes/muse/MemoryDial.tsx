"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { ProbeRef } from "@/content/types";
import {
  COLORS,
  COMPONENTS,
  DIAL_INNER_R,
  GLOBAL_BAR_MAX,
  GLOBAL_BAR_MIN,
  LOCAL_BAR_LEN,
  LOCAL_CAP_RADIUS,
  MUSE_LAYERS,
  SPINE_X,
  SPINE_Z,
  type ChapterId,
} from "./layout";
import { smoothstep, useDampedNumber } from "./helpers";

type MemoryDialProps = {
  chapterId: ChapterId;
  probeRef?: ProbeRef;
  onSelect: (chapter: ChapterId) => void;
};

export function MemoryDial({ chapterId, probeRef, onSelect }: MemoryDialProps) {
  const level = useDampedNumber(COMPONENTS[chapterId].dial, 4.2);
  const fillRef = useRef(0.55);
  const globalBarRefs = useRef<Array<THREE.Mesh | null>>([]);
  const globalTipRefs = useRef<Array<THREE.Mesh | null>>([]);

  const setup = useMemo(() => {
    const localMat = new THREE.MeshBasicMaterial({
      color: "#4fbfb8",
      transparent: true,
      opacity: 0.5,
      toneMapped: false,
    });
    const globalMat = new THREE.MeshBasicMaterial({
      color: "#c9fffa",
      transparent: true,
      opacity: 0.85,
      toneMapped: false,
    });
    const tipMat = new THREE.MeshBasicMaterial({
      color: "#ffffff",
      toneMapped: false,
    });
    const capMat = new THREE.MeshBasicMaterial({
      color: COLORS.indexer,
      transparent: true,
      opacity: 0.7,
      toneMapped: false,
    });
    const baseRingMat = new THREE.MeshBasicMaterial({
      color: "#7d86b4",
      transparent: true,
      opacity: 0.4,
      toneMapped: false,
    });
    const globalAngles = Array.from({ length: 13 }, (_, i) => {
      const layerIndex = i * 4 + 3;
      return (layerIndex / 52) * Math.PI * 2;
    });
    return { localMat, globalMat, tipMat, capMat, baseRingMat, globalAngles };
  }, []);

  useEffect(() => {
    return () => {
      setup.localMat.dispose();
      setup.globalMat.dispose();
      setup.tipMat.dispose();
      setup.capMat.dispose();
      setup.baseRingMat.dispose();
    };
  }, [setup]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "";
    };
  }, []);

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    const eased = smoothstep(Math.min(1, Math.max(0, level.current)));

    const targetFill = probeRef?.current.contextT ?? 0.55;
    fillRef.current = THREE.MathUtils.damp(fillRef.current, targetFill, 6, delta);
    const length = GLOBAL_BAR_MIN + fillRef.current * (GLOBAL_BAR_MAX - GLOBAL_BAR_MIN);

    setup.localMat.opacity = 0.14 + eased * 0.62;
    setup.globalMat.opacity = 0.22 + eased * 0.74;
    setup.capMat.opacity = 0.1 + eased * 0.74;
    setup.baseRingMat.opacity = 0.1 + eased * 0.34;

    setup.globalAngles.forEach((angle, index) => {
      const bar = globalBarRefs.current[index];
      const tip = globalTipRefs.current[index];
      const cx = Math.cos(angle);
      const sz = Math.sin(angle);
      if (bar) {
        bar.scale.x = length;
        bar.position.set(
          SPINE_X + cx * (DIAL_INNER_R + length / 2),
          0.05,
          SPINE_Z + sz * (DIAL_INNER_R + length / 2),
        );
      }
      if (tip) {
        const r = DIAL_INNER_R + length + 0.04;
        tip.position.set(SPINE_X + cx * r, 0.075, SPINE_Z + sz * r);
        tip.scale.setScalar(
          (0.75 + eased * 0.3) * (1 + Math.sin(time * 3.1 + index * 1.2) * 0.08),
        );
      }
    });
  });

  return (
    <group
      onClick={(event) => {
        event.stopPropagation();
        onSelect("memory");
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "";
      }}
    >
      {/* Inner hub ring */}
      <mesh position={[SPINE_X, 0.025, SPINE_Z]} rotation-x={Math.PI / 2} material={setup.baseRingMat}>
        <torusGeometry args={[DIAL_INNER_R - 0.06, 0.012, 8, 96]} />
      </mesh>

      {/* Rose cap: local caches cannot pass this ring (2,048 tokens per layer) */}
      <mesh position={[SPINE_X, 0.034, SPINE_Z]} rotation-x={Math.PI / 2} material={setup.capMat}>
        <torusGeometry args={[LOCAL_CAP_RADIUS, 0.015, 10, 112]} />
      </mesh>
      <mesh position={[SPINE_X, 0.05, SPINE_Z]} rotation-x={Math.PI / 2} material={setup.capMat}>
        <torusGeometry args={[LOCAL_CAP_RADIUS + 0.09, 0.006, 8, 112]} />
      </mesh>

      {/* 39 clamped local KV bars */}
      {MUSE_LAYERS.map((meta) => {
        if (meta.kind !== "local") return null;
        const angle = (meta.index / 52) * Math.PI * 2;
        return (
          <mesh
            key={meta.index}
            position={[
              SPINE_X + Math.cos(angle) * (DIAL_INNER_R + LOCAL_BAR_LEN / 2),
              0.042,
              SPINE_Z + Math.sin(angle) * (DIAL_INNER_R + LOCAL_BAR_LEN / 2),
            ]}
            rotation-y={-angle}
            material={setup.localMat}
          >
            <boxGeometry args={[LOCAL_BAR_LEN, 0.032, 0.042]} />
          </mesh>
        );
      })}

      {/* 13 growing global KV bars */}
      {setup.globalAngles.map((angle, index) => (
        <group key={index}>
          <mesh
            ref={(mesh) => {
              globalBarRefs.current[index] = mesh;
            }}
            position={[
              SPINE_X + Math.cos(angle) * (DIAL_INNER_R + 1.8),
              0.05,
              SPINE_Z + Math.sin(angle) * (DIAL_INNER_R + 1.8),
            ]}
            rotation-y={-angle}
            material={setup.globalMat}
          >
            <boxGeometry args={[1, 0.055, 0.06]} />
          </mesh>
          <mesh
            ref={(mesh) => {
              globalTipRefs.current[index] = mesh;
            }}
            position={[SPINE_X + Math.cos(angle) * (DIAL_INNER_R + 2), 0.075, SPINE_Z + Math.sin(angle) * (DIAL_INNER_R + 2)]}
            material={setup.tipMat}
          >
            <octahedronGeometry args={[0.085, 0]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
