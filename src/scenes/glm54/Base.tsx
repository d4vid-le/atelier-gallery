"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  COLORS,
  COMPONENTS,
  DAIS_RADIUS,
  DAIS_TOP,
  DAIS_X,
  DAIS_Z,
  FULL_INDEXERS,
  GROUND_Y,
  HEAD_HALO_Y,
  LAYERS,
  SPINE_X,
  SPINE_Z,
  TOTAL_LAYERS,
  layerY,
  type ChapterId,
} from "./layout";
import { createRadialTexture, smoothstep, useDampedNumber } from "./helpers";

type BaseProps = {
  chapterId: ChapterId;
};

const TICK_BONE = new THREE.Color("#7b776e");
const TICK_BONE_BRIGHT = new THREE.Color("#c7c0b2");
const TICK_LOOP = new THREE.Color("#9c90ff");
const TICK_INDEXER = new THREE.Color("#ff8b78");

const POOL_TEXTURE = {
  inner: "rgba(88, 98, 190, 0.36)",
  middle: "rgba(44, 36, 84, 0.2)",
  outer: "rgba(0, 0, 0, 0)",
};

const INDEX_BUS_ANGLE = 0.58;
const INDEX_BUS_RADIUS = 0.86;

export function Base({ chapterId }: BaseProps) {
  const ticksRef = useRef<THREE.InstancedMesh>(null);
  const haloRef = useRef<THREE.MeshStandardMaterial>(null);
  const indexBusLevel = useDampedNumber(COMPONENTS[chapterId].indexBuses, 4.2);

  const setup = useMemo(() => {
    const poolTexture = createRadialTexture(
      POOL_TEXTURE.inner,
      POOL_TEXTURE.middle,
      POOL_TEXTURE.outer,
    );

    // Rose index buses: one bracket per owned indexer, with taps to its three borrowers.
    // Borrowing coils get no orbit of their own — only this shared line.
    const busPositions: number[] = [];
    const cosA = Math.cos(INDEX_BUS_ANGLE);
    const sinA = Math.sin(INDEX_BUS_ANGLE);
    const bx = SPINE_X + cosA * INDEX_BUS_RADIUS;
    const bz = SPINE_Z + sinA * INDEX_BUS_RADIUS;
    const stubbed = INDEX_BUS_RADIUS - 0.29;

    FULL_INDEXERS.forEach((source, idx) => {
      const next = FULL_INDEXERS[idx + 1];
      const lastShared = (next ?? TOTAL_LAYERS) - 1;
      const ySource = layerY(source);
      const tapX = SPINE_X + cosA * stubbed;
      const tapZ = SPINE_Z + sinA * stubbed;

      if (lastShared > source) {
        busPositions.push(bx, ySource, bz, bx, layerY(lastShared), bz);
        for (let layer = source; layer <= lastShared; layer += 1) {
          const y = layerY(layer);
          busPositions.push(bx, y, bz, tapX, y, tapZ);
        }
      } else {
        busPositions.push(bx, ySource, bz, tapX, ySource, tapZ);
      }
    });
    const busGeometry = new THREE.BufferGeometry();
    busGeometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(busPositions, 3),
    );

    const busMaterial = new THREE.LineBasicMaterial({
      color: COLORS.indexer,
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });

    return { poolTexture, busGeometry, busMaterial };
  }, []);

  useEffect(() => {
    return () => {
      setup.poolTexture.dispose();
      setup.busGeometry.dispose();
      setup.busMaterial.dispose();
    };
  }, [setup]);

  useLayoutEffect(() => {
    const ticks = ticksRef.current;
    if (!ticks) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    const boundaries = new Set([0, 25, 26, 53, 54, 77]);

    LAYERS.forEach((meta) => {
      const angle = (meta.index / TOTAL_LAYERS) * Math.PI * 2;
      const radius = DAIS_RADIUS - 0.36;
      const major = meta.ownsIndexer || boundaries.has(meta.index);
      dummy.position.set(
        DAIS_X + Math.cos(angle) * radius,
        DAIS_TOP + 0.004,
        DAIS_Z + Math.sin(angle) * radius,
      );
      dummy.rotation.set(0, Math.PI / 2 - angle, 0);
      dummy.scale.set(0.014, 0.004, major ? 0.23 : 0.11);
      dummy.updateMatrix();
      ticks.setMatrixAt(meta.index, dummy.matrix);

      if (meta.ownsIndexer) {
        color.copy(TICK_INDEXER);
      } else if (meta.section === "loop") {
        color.copy(TICK_LOOP);
      } else {
        color.copy(boundaries.has(meta.index) ? TICK_BONE_BRIGHT : TICK_BONE);
      }
      ticks.setColorAt(meta.index, color);
    });

    ticks.instanceMatrix.needsUpdate = true;
    if (ticks.instanceColor) ticks.instanceColor.needsUpdate = true;
  }, []);

  useFrame((_, delta) => {
    const buses = indexBusLevel.current;
    const eased = smoothstep(buses);
    setup.busMaterial.opacity = 0.02 + eased * 0.62;
    if (haloRef.current) {
      const target = chapterId === "ledger" ? 0.42 : 0.28;
      haloRef.current.emissiveIntensity = THREE.MathUtils.damp(
        haloRef.current.emissiveIntensity,
        target,
        4,
        delta,
      );
    }
  });

  return (
    <group>
      {/* Pool of light beneath the plinth */}
      <mesh rotation-x={-Math.PI / 2} position={[DAIS_X - 0.4, GROUND_Y, DAIS_Z]}>
        <planeGeometry args={[28, 28]} />
        <meshBasicMaterial
          map={setup.poolTexture}
          transparent
          opacity={0.95}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Plinth */}
      <mesh position={[DAIS_X, DAIS_TOP - 0.1, DAIS_Z]}>
        <cylinderGeometry args={[DAIS_RADIUS, DAIS_RADIUS + 0.07, 0.19, 128]} />
        <meshStandardMaterial
          color="#0b0c10"
          roughness={0.58}
          metalness={0.38}
          envMapIntensity={0.35}
        />
      </mesh>
      <mesh position={[DAIS_X, DAIS_TOP - 0.012, DAIS_Z]}>
        <cylinderGeometry args={[DAIS_RADIUS - 0.07, DAIS_RADIUS - 0.07, 0.024, 128]} />
        <meshStandardMaterial
          color="#101116"
          roughness={0.56}
          metalness={0.36}
          envMapIntensity={0.35}
        />
      </mesh>
      <mesh position={[DAIS_X, DAIS_TOP - 0.03, DAIS_Z]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[DAIS_RADIUS + 0.004, 0.012, 10, 160]} />
        <meshStandardMaterial
          color="#8c8373"
          roughness={0.32}
          metalness={0.74}
          envMapIntensity={0.5}
          emissive="#d6c8a8"
          emissiveIntensity={0.1}
        />
      </mesh>
      <mesh position={[DAIS_X, DAIS_TOP + 0.002, DAIS_Z]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[DAIS_RADIUS - 0.45, 0.006, 8, 160]} />
        <meshBasicMaterial color="#847e73" transparent opacity={0.3} toneMapped={false} />
      </mesh>

      {/* 78 rim ticks, one per physical layer; rose = own indexer, violet = loop */}
      <instancedMesh
        ref={ticksRef}
        args={[undefined, undefined, TOTAL_LAYERS]}
        frustumCulled={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial transparent opacity={0.86} toneMapped={false} />
      </instancedMesh>

      {/* Input embedding hub */}
      <group position={[SPINE_X, 0, SPINE_Z]}>
        <mesh position={[0, DAIS_TOP + 0.008, 0]} rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.5, 0.009, 8, 64]} />
          <meshBasicMaterial color="#97a4a0" transparent opacity={0.5} toneMapped={false} />
        </mesh>
        <mesh position={[0, DAIS_TOP + 0.09, 0]}>
          <sphereGeometry args={[0.065, 24, 24]} />
          <meshBasicMaterial color={COLORS.residual} toneMapped={false} />
        </mesh>
        <pointLight
          position={[0, DAIS_TOP + 0.2, 0]}
          color="#7fe3dc"
          intensity={1.5}
          distance={2.8}
          decay={2}
        />
      </group>

      {/* Tower base collar and crown halo */}
      <mesh position={[SPINE_X, 0.32, SPINE_Z]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.86, 0.014, 12, 96]} />
        <meshStandardMaterial
          color="#7b7568"
          roughness={0.34}
          metalness={0.72}
          emissive="#bfb6ff"
          emissiveIntensity={0.14}
        />
      </mesh>
      <mesh position={[SPINE_X, HEAD_HALO_Y, SPINE_Z]} rotation-x={Math.PI / 2} rotation-z={0.04}>
        <torusGeometry args={[0.86, 0.011, 10, 128]} />
        <meshStandardMaterial
          ref={haloRef}
          color="#b9b2a4"
          emissive="#bfb4ff"
          emissiveIntensity={0.28}
          roughness={0.3}
          metalness={0.72}
        />
      </mesh>
      <mesh
        position={[SPINE_X, HEAD_HALO_Y + 0.14, SPINE_Z]}
        rotation-x={Math.PI / 2}
        rotation-z={-0.05}
      >
        <torusGeometry args={[0.58, 0.006, 8, 96]} />
        <meshBasicMaterial color="#cbc4b6" transparent opacity={0.34} toneMapped={false} />
      </mesh>
      <mesh position={[SPINE_X, HEAD_HALO_Y + 0.07, SPINE_Z]} scale={[1, 1.3, 1]}>
        <octahedronGeometry args={[0.05, 0]} />
        <meshBasicMaterial color="#e9e2d4" toneMapped={false} />
      </mesh>

      {/* Shared-indexer buses (rose, 19 groups of three borrowed layers) */}
      <lineSegments geometry={setup.busGeometry} material={setup.busMaterial} />
    </group>
  );
}
