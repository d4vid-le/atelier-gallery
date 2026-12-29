"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  COLORS,
  DAIS_RADIUS,
  DAIS_TOP,
  GROUND_Y,
  LAYER_COUNT,
  LAYERS_PER_TURN,
  TOP_HALO_Y,
  type ChapterId,
} from "./layout";
import { createRadialTexture } from "./helpers";

type BaseProps = {
  chapterId: ChapterId;
};

const POOL_TEXTURE = {
  inner: "rgba(96, 104, 208, 0.33)",
  middle: "rgba(44, 48, 112, 0.15)",
  outer: "rgba(0, 0, 0, 0)",
};

// Radial sheen laid on the plinth top: clear in the middle, faint steel across the deck,
// warm specular catch at the outer bevel so the base reads as a lit solid.
const SHEEN_TEXTURE = {
  inner: "rgba(10, 10, 18, 0)",
  middle: "rgba(96, 100, 156, 0.1)",
  outer: "rgba(236, 214, 172, 0.55)",
};

export function Base({ chapterId }: BaseProps) {
  const ticksRef = useRef<THREE.InstancedMesh>(null);
  const haloRef = useRef<THREE.MeshStandardMaterial>(null);
  const rimRef = useRef<THREE.MeshStandardMaterial>(null);
  const rimGlowRef = useRef<THREE.MeshBasicMaterial>(null);

  const pool = useMemo(
    () => createRadialTexture(POOL_TEXTURE.inner, POOL_TEXTURE.middle, POOL_TEXTURE.outer),
    [],
  );
  const sheen = useMemo(
    () => createRadialTexture(SHEEN_TEXTURE.inner, SHEEN_TEXTURE.middle, SHEEN_TEXTURE.outer),
    [],
  );

  useEffect(() => {
    return () => {
      pool.dispose();
      sheen.dispose();
    };
  }, [pool, sheen]);

  useLayoutEffect(() => {
    const mesh = ticksRef.current;
    if (!mesh) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const dim = new THREE.Color("#746f65");
    const turnMark = new THREE.Color("#c7bfb1");

    for (let layer = 0; layer < LAYER_COUNT; layer += 1) {
      const angle = (layer / LAYER_COUNT) * Math.PI * 2;
      const isTurnMark = layer % LAYERS_PER_TURN === 0;
      const radius = DAIS_RADIUS - 0.3;
      dummy.position.set(
        Math.cos(angle) * radius,
        DAIS_TOP + 0.004,
        Math.sin(angle) * radius,
      );
      dummy.rotation.set(0, Math.PI / 2 - angle, 0);
      dummy.scale.set(0.01, 0.004, isTurnMark ? 0.2 : 0.1);
      dummy.updateMatrix();
      mesh.setMatrixAt(layer, dummy.matrix);
      color.copy(isTurnMark ? turnMark : dim);
      mesh.setColorAt(layer, color);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, []);

  useFrame((_, delta) => {
    const halo = haloRef.current;
    if (halo) {
      const target = chapterId === "overview" ? 0.42 : 0.22;
      halo.emissiveIntensity = THREE.MathUtils.damp(halo.emissiveIntensity, target, 4, delta);
    }
    const rim = rimRef.current;
    if (rim) {
      const target = chapterId === "overview" ? 0.62 : 0.36;
      rim.emissiveIntensity = THREE.MathUtils.damp(rim.emissiveIntensity, target, 4, delta);
    }
    const rimGlow = rimGlowRef.current;
    if (rimGlow) {
      const target = chapterId === "overview" ? 0.22 : 0.13;
      rimGlow.opacity = THREE.MathUtils.damp(rimGlow.opacity, target, 4, delta);
    }
  });

  return (
    <group>
      {/* Soft pool of light beneath the plinth — no horizon */}
      <mesh rotation-x={-Math.PI / 2} position={[0, GROUND_Y, 0]}>
        <planeGeometry args={[17, 17]} />
        <meshBasicMaterial
          map={pool}
          transparent
          opacity={0.9}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Plinth */}
      <mesh position={[0, DAIS_TOP - 0.095, 0]}>
        <cylinderGeometry args={[DAIS_RADIUS, DAIS_RADIUS + 0.055, 0.19, 96]} />
        <meshStandardMaterial
          color="#12141f"
          roughness={0.4}
          metalness={0.62}
          envMapIntensity={0.85}
        />
      </mesh>
      <mesh position={[0, DAIS_TOP - 0.012, 0]}>
        <cylinderGeometry args={[DAIS_RADIUS - 0.055, DAIS_RADIUS - 0.055, 0.024, 96]} />
        <meshStandardMaterial
          color="#191c2d"
          roughness={0.36}
          metalness={0.58}
          envMapIntensity={0.9}
        />
      </mesh>

      {/* Soft radial sheen across the deck, pooling toward the rim */}
      <mesh position={[0, DAIS_TOP + 0.003, 0]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[DAIS_RADIUS - 0.075, 96]} />
        <meshBasicMaterial
          map={sheen}
          transparent
          opacity={0.6}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Machined rim, halo and inner bevel rings */}
      <mesh position={[0, DAIS_TOP - 0.03, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[DAIS_RADIUS + 0.004, 0.014, 12, 128]} />
        <meshStandardMaterial
          ref={rimRef}
          color="#a9a08e"
          roughness={0.24}
          metalness={0.82}
          envMapIntensity={0.9}
          emissive="#e6d6b0"
          emissiveIntensity={0.34}
        />
      </mesh>
      <mesh position={[0, DAIS_TOP - 0.03, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[DAIS_RADIUS + 0.02, 0.055, 10, 128]} />
        <meshBasicMaterial
          ref={rimGlowRef}
          color="#ffd9a4"
          transparent
          opacity={0.14}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, DAIS_TOP + 0.002, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[DAIS_RADIUS - 0.13, 0.006, 8, 128]} />
        <meshBasicMaterial color="#cfc6b4" transparent opacity={0.24} toneMapped={false} />
      </mesh>
      <mesh position={[0, DAIS_TOP + 0.002, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[DAIS_RADIUS - 0.46, 0.005, 8, 128]} />
        <meshBasicMaterial color="#8f897d" transparent opacity={0.34} toneMapped={false} />
      </mesh>

      {/* Low rim lights that catch the plinth edge without lifting the black gallery */}
      <pointLight
        position={[3.4, 0.35, 4.3]}
        color="#ffd6a2"
        intensity={4.2}
        distance={8}
        decay={2}
      />
      <pointLight
        position={[-4.4, 0.7, -2.6]}
        color="#7f8cff"
        intensity={2.6}
        distance={8}
        decay={2}
      />

      <instancedMesh
        ref={ticksRef}
        args={[undefined, undefined, LAYER_COUNT]}
        frustumCulled={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial transparent opacity={0.8} toneMapped={false} />
      </instancedMesh>

      {/* Input hub */}
      <mesh position={[0, DAIS_TOP + 0.006, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.5, 0.008, 8, 64]} />
        <meshBasicMaterial color="#928b7d" transparent opacity={0.5} toneMapped={false} />
      </mesh>
      <mesh position={[0, DAIS_TOP + 0.08, 0]}>
        <sphereGeometry args={[0.062, 24, 24]} />
        <meshBasicMaterial color={COLORS.gdn} toneMapped={false} />
      </mesh>
      <pointLight
        position={[0, DAIS_TOP + 0.18, 0]}
        color="#8070ff"
        intensity={1.6}
        distance={2.8}
        decay={2}
      />

      {/* Crown halo */}
      <mesh position={[0, TOP_HALO_Y, 0]} rotation-x={Math.PI / 2} rotation-z={0.045}>
        <torusGeometry args={[1.0, 0.011, 10, 128]} />
        <meshStandardMaterial
          ref={haloRef}
          color="#b9b2a4"
          emissive="#b7a9ff"
          emissiveIntensity={0.32}
          roughness={0.3}
          metalness={0.72}
        />
      </mesh>
      <mesh position={[0, TOP_HALO_Y + 0.16, 0]} rotation-x={Math.PI / 2} rotation-z={-0.05}>
        <torusGeometry args={[0.72, 0.006, 8, 96]} />
        <meshBasicMaterial color="#cbc4b6" transparent opacity={0.36} toneMapped={false} />
      </mesh>
      <mesh position={[0, TOP_HALO_Y + 0.08, 0]} scale={[1, 1.35, 1]}>
        <octahedronGeometry args={[0.055, 0]} />
        <meshBasicMaterial color="#e9e2d4" toneMapped={false} />
      </mesh>
    </group>
  );
}
