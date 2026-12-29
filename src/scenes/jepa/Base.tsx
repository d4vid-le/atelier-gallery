"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { ProbeRef } from "@/content/types";
import {
  DAIS_RADIUS,
  DAIS_X,
  DAIS_Z,
  GROUND_Y,
  ORB_C,
  RIM_TICKS,
  sliceDirection,
  type ChapterId,
} from "./layout";
import { createRadialTexture } from "./helpers";

type BaseProps = {
  probeRef?: ProbeRef;
  onSelect: (chapter: ChapterId) => void;
};

const TICK_DIM = new THREE.Color("#5c6478");
const TICK_MAJOR = new THREE.Color("#c9c3b6");

export function Base({ probeRef, onSelect }: BaseProps) {
  const ticksRef = useRef<THREE.InstancedMesh>(null);
  const activeTickRef = useRef<THREE.Mesh>(null);
  const dirRef = useRef(new THREE.Vector3());

  const setup = useMemo(() => {
    const poolTexture = createRadialTexture(
      "rgba(120, 86, 150, 0.34)",
      "rgba(52, 38, 86, 0.2)",
      "rgba(0,0,0,0)",
    );
    const wellTexture = createRadialTexture(
      "rgba(255, 228, 214, 0.45)",
      "rgba(255, 150, 130, 0.14)",
      "rgba(0,0,0,0)",
    );
    return { poolTexture, wellTexture };
  }, []);

  useEffect(() => {
    return () => {
      setup.poolTexture.dispose();
      setup.wellTexture.dispose();
    };
  }, [setup]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "";
    };
  }, []);

  useLayoutEffect(() => {
    const ticks = ticksRef.current;
    if (!ticks) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < RIM_TICKS; i += 1) {
      const angle = (i / RIM_TICKS) * Math.PI * 2;
      const radius = DAIS_RADIUS - 0.34;
      const major = i % 8 === 0;
      dummy.position.set(
        DAIS_X + Math.cos(angle) * radius,
        0.006,
        DAIS_Z + Math.sin(angle) * radius,
      );
      dummy.rotation.set(0, Math.PI / 2 - angle, 0);
      dummy.scale.set(0.012, 0.004, major ? 0.24 : 0.11);
      dummy.updateMatrix();
      ticks.setMatrixAt(i, dummy.matrix);
      ticks.setColorAt(i, major ? TICK_MAJOR : TICK_DIM);
    }
    ticks.instanceMatrix.needsUpdate = true;
    if (ticks.instanceColor) ticks.instanceColor.needsUpdate = true;
  }, []);

  useFrame(() => {
    const dir = sliceDirection(probeRef?.current.sliceT ?? 0.3, dirRef.current);
    const angle = Math.atan2(dir.z, dir.x);
    const radius = DAIS_RADIUS - 0.34;
    const tick = activeTickRef.current;
    if (tick) {
      tick.position.set(
        DAIS_X + Math.cos(angle) * radius,
        0.011,
        DAIS_Z + Math.sin(angle) * radius,
      );
      tick.rotation.y = Math.PI / 2 - angle;
    }
  });

  return (
    <group>
      {/* Pool of light beneath the observatory */}
      <mesh rotation-x={-Math.PI / 2} position={[DAIS_X, GROUND_Y, DAIS_Z]}>
        <planeGeometry args={[34, 34]} />
        <meshBasicMaterial
          map={setup.poolTexture}
          transparent
          opacity={0.95}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Observatory floor */}
      <mesh position={[DAIS_X, -0.1, DAIS_Z]}>
        <cylinderGeometry args={[DAIS_RADIUS, DAIS_RADIUS + 0.08, 0.2, 128]} />
        <meshStandardMaterial
          color="#0b0c11"
          roughness={0.56}
          metalness={0.38}
          envMapIntensity={0.35}
        />
      </mesh>
      <mesh position={[DAIS_X, -0.012, DAIS_Z]}>
        <cylinderGeometry args={[DAIS_RADIUS - 0.14, DAIS_RADIUS - 0.14, 0.028, 128]} />
        <meshStandardMaterial
          color="#101218"
          roughness={0.52}
          metalness={0.36}
          envMapIntensity={0.35}
        />
      </mesh>
      <mesh position={[DAIS_X, 0.004, DAIS_Z]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[DAIS_RADIUS - 0.02, 0.014, 10, 180]} />
        <meshStandardMaterial
          color="#8c8373"
          roughness={0.32}
          metalness={0.74}
          envMapIntensity={0.5}
          emissive="#d6c8a8"
          emissiveIntensity={0.1}
        />
      </mesh>
      <mesh position={[DAIS_X, 0.006, DAIS_Z]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[DAIS_RADIUS - 0.62, 0.006, 8, 160]} />
        <meshBasicMaterial color="#7f7c83" transparent opacity={0.32} toneMapped={false} />
      </mesh>

      {/* 64 rim ticks: one per sampled direction, the rose one tracks the slice probe */}
      <instancedMesh ref={ticksRef} args={[undefined, undefined, RIM_TICKS]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
      <mesh ref={activeTickRef} position={[DAIS_X, 0.011, DAIS_Z + DAIS_RADIUS - 0.34]}>
        <boxGeometry args={[0.032, 0.01, 0.44]} />
        <meshBasicMaterial color="#ff9a84" toneMapped={false} />
      </mesh>

      {/* Well beneath the orb */}
      <mesh
        rotation-x={-Math.PI / 2}
        position={[ORB_C.x, 0.008, DAIS_Z]}
        onClick={(event) => {
          event.stopPropagation();
          onSelect("sigreg");
        }}
      >
        <planeGeometry args={[6.2, 6.2]} />
        <meshBasicMaterial
          map={setup.wellTexture}
          transparent
          opacity={0.6}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[ORB_C.x, 0.012, DAIS_Z]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[2.12, 0.009, 8, 96]} />
        <meshBasicMaterial color="#ffc4b4" transparent opacity={0.3} toneMapped={false} />
      </mesh>
      <mesh position={[ORB_C.x, 0.012, DAIS_Z]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[2.7, 0.006, 8, 96]} />
        <meshBasicMaterial color="#a9a29a" transparent opacity={0.2} toneMapped={false} />
      </mesh>
    </group>
  );
}
