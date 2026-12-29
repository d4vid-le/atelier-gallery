"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  BASE_COLLAR_Y,
  COLORS,
  COMPONENTS,
  GLOBAL_RADIUS,
  LOCAL_RADIUS,
  MUSE_LAYERS,
  SPINE_BOTTOM_Y,
  SPINE_TOP_Y,
  SPINE_X,
  SPINE_Z,
  floorBaseY,
  type ChapterId,
} from "./layout";
import { smoothstep, useDampedNumber } from "./helpers";

type SpireProps = {
  chapterId: ChapterId;
  onSelect: (chapter: ChapterId) => void;
};

const CAGE_REST_FLOOR = 5;
const CAGE_Y_OFFSET = 0.145;
const CAGE_PERIOD = 10.4;

export function Spire({ chapterId, onSelect }: SpireProps) {
  const towerLevel = useDampedNumber(COMPONENTS[chapterId].tower, 4.2);
  const spineLevel = useDampedNumber(COMPONENTS[chapterId].spine, 4.2);
  const cageLevel = useDampedNumber(COMPONENTS[chapterId].cage, 4.2);
  const tokenRefs = useRef<Array<THREE.Mesh | null>>([]);
  const cageRef = useRef<THREE.Group>(null);

  const setup = useMemo(() => {
    const localMat = new THREE.MeshStandardMaterial({
      color: "#2b6f72",
      emissive: "#5fe3dc",
      emissiveIntensity: 0.6,
      roughness: 0.3,
      metalness: 0.6,
    });
    const globalMat = new THREE.MeshStandardMaterial({
      color: "#cdf7f2",
      emissive: "#b9fffb",
      emissiveIntensity: 1.0,
      roughness: 0.24,
      metalness: 0.42,
    });
    const globalHaloMat = new THREE.MeshBasicMaterial({
      color: "#b9fffb",
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const spineMat = new THREE.MeshStandardMaterial({
      color: COLORS.residual,
      emissive: "#9fe9e4",
      emissiveIntensity: 0.4,
      roughness: 0.28,
      metalness: 0.68,
    });
    const tokenMat = new THREE.MeshBasicMaterial({
      color: "#fff7e6",
      transparent: true,
      opacity: 0.9,
      toneMapped: false,
    });
    const collarMat = new THREE.MeshStandardMaterial({
      color: "#d9d3c6",
      emissive: "#7fe3dc",
      emissiveIntensity: 0.4,
      roughness: 0.28,
      metalness: 0.68,
    });
    const cageMat = new THREE.MeshBasicMaterial({
      color: COLORS.indexer,
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const crownMat = new THREE.MeshStandardMaterial({
      color: "#d8d2c4",
      emissive: "#b9fffb",
      emissiveIntensity: 0.35,
      roughness: 0.3,
      metalness: 0.72,
    });
    return { localMat, globalMat, globalHaloMat, spineMat, tokenMat, collarMat, cageMat, crownMat };
  }, []);

  useEffect(() => {
    return () => {
      setup.localMat.dispose();
      setup.globalMat.dispose();
      setup.globalHaloMat.dispose();
      setup.spineMat.dispose();
      setup.tokenMat.dispose();
      setup.collarMat.dispose();
      setup.cageMat.dispose();
      setup.crownMat.dispose();
    };
  }, [setup]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "";
    };
  }, []);

  useFrame((state) => {
    const time = state.clock.elapsedTime;
    const easedTower = smoothstep(Math.min(1, Math.max(0, towerLevel.current)));
    const easedSpine = smoothstep(Math.min(1, Math.max(0, spineLevel.current)));
    const easedCage = smoothstep(Math.min(1, Math.max(0, cageLevel.current)));

    setup.localMat.emissiveIntensity =
      0.07 + easedTower * (0.82 + 0.16 * Math.sin(time * 1.4));
    setup.globalMat.emissiveIntensity =
      0.1 + easedTower * (1.15 + 0.22 * Math.sin(time * 1.1 + 1.2));
    setup.globalHaloMat.opacity = 0.015 + easedTower * 0.22;
    setup.spineMat.emissiveIntensity = 0.05 + easedSpine * 0.62;
    setup.collarMat.emissiveIntensity = 0.08 + easedSpine * 0.85;
    setup.crownMat.emissiveIntensity = 0.06 + easedTower * 0.6;
    setup.tokenMat.opacity = 0.06 + easedSpine * 0.9;

    tokenRefs.current.forEach((mesh, index) => {
      if (!mesh) return;
      const visible = easedSpine > 0.04;
      mesh.visible = visible;
      if (!visible) return;
      const phase = (time * 0.085 + index / 3) % 1;
      const height = SPINE_TOP_Y - SPINE_BOTTOM_Y - 0.35;
      mesh.position.set(
        SPINE_X + Math.sin(phase * 9 + index * 2.1) * 0.055,
        SPINE_BOTTOM_Y + 0.1 + phase * height,
        SPINE_Z + Math.cos(phase * 7 + index * 1.3) * 0.05,
      );
      const edge = Math.sin(phase * Math.PI);
      mesh.scale.setScalar((0.66 + easedSpine * 0.45) * (0.7 + 0.5 * edge));
    });

    if (cageRef.current) {
      let cageFloor = CAGE_REST_FLOOR;
      if (chapterId === "spine") {
        const u = (((time % CAGE_PERIOD) + CAGE_PERIOD) % CAGE_PERIOD) / CAGE_PERIOD;
        const slot = u * 13;
        const base = Math.min(12, Math.floor(slot));
        const frac = slot - base;
        const move = smoothstep(Math.min(1, Math.max(0, (frac - 0.55) / 0.45)));
        cageFloor = Math.min(12, base + move);
      }
      cageRef.current.position.y = floorBaseY(cageFloor) + CAGE_Y_OFFSET;
      cageRef.current.rotation.y = time * 0.25;
      cageRef.current.scale.setScalar(0.94 + easedCage * 0.14);
    }
    setup.cageMat.opacity = 0.015 + easedCage * 0.84;
  });

  const cageRadius = 0.53;

  return (
    <group>
      {/* Residual spine */}
      <mesh
        position={[SPINE_X, (SPINE_BOTTOM_Y + SPINE_TOP_Y) / 2, SPINE_Z]}
        material={setup.spineMat}
        onClick={(event) => {
          event.stopPropagation();
          onSelect("spine");
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
        }}
      >
        <cylinderGeometry args={[0.03, 0.038, SPINE_TOP_Y - SPINE_BOTTOM_Y, 12]} />
      </mesh>

      {/* Embedding collar: text tokens + visual tokens merge here */}
      <mesh position={[SPINE_X, BASE_COLLAR_Y, SPINE_Z]} rotation-x={Math.PI / 2} material={setup.collarMat}>
        <torusGeometry args={[0.47, 0.026, 12, 56]} />
      </mesh>
      <mesh position={[SPINE_X - 0.42, BASE_COLLAR_Y, SPINE_Z + 0.12]}>
        <sphereGeometry args={[0.06, 14, 14]} />
        <meshBasicMaterial color="#d8fffb" toneMapped={false} />
      </mesh>

      {/* 13 floors × [Local, Local, Local, Global] */}
      {MUSE_LAYERS.map((meta) => {
        const isGlobal = meta.kind === "global";
        return (
          <group key={meta.index}>
            <mesh
              position={[SPINE_X, meta.y, SPINE_Z]}
              rotation-x={Math.PI / 2}
              material={isGlobal ? setup.globalMat : setup.localMat}
              onClick={(event) => {
                event.stopPropagation();
                onSelect("spine");
              }}
              onPointerOver={(event) => {
                event.stopPropagation();
                document.body.style.cursor = "pointer";
              }}
              onPointerOut={() => {
                document.body.style.cursor = "";
              }}
            >
              <torusGeometry
                args={[isGlobal ? GLOBAL_RADIUS : LOCAL_RADIUS, isGlobal ? 0.05 : 0.033, 12, isGlobal ? 76 : 54]}
              />
            </mesh>
            {isGlobal ? (
              <mesh
                position={[SPINE_X, meta.y, SPINE_Z]}
                rotation-x={Math.PI / 2}
                material={setup.globalHaloMat}
              >
                <torusGeometry args={[GLOBAL_RADIUS + 0.17, 0.011, 8, 80]} />
              </mesh>
            ) : null}
          </group>
        );
      })}

      {/* Residual token beads rising through the floors */}
      {[0, 1, 2].map((index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            tokenRefs.current[index] = mesh;
          }}
          position={[SPINE_X, 2, SPINE_Z]}
          material={setup.tokenMat}
        >
          <sphereGeometry args={[0.048, 12, 12]} />
        </mesh>
      ))}

      {/* Rose sliding-window cage: travels the local triples in the spine chapter */}
      <group ref={cageRef} position={[SPINE_X, floorBaseY(CAGE_REST_FLOOR) + CAGE_Y_OFFSET, SPINE_Z]}>
        <mesh position={[0, -0.09, 0]} rotation-x={Math.PI / 2} material={setup.cageMat}>
          <torusGeometry args={[cageRadius, 0.013, 8, 64]} />
        </mesh>
        <mesh position={[0, 0.23, 0]} rotation-x={Math.PI / 2} material={setup.cageMat}>
          <torusGeometry args={[cageRadius, 0.013, 8, 64]} />
        </mesh>
        {[0, 1, 2, 3].map((index) => {
          const angle = (index / 4) * Math.PI * 2 + Math.PI / 4;
          return (
            <mesh
              key={index}
              position={[Math.cos(angle) * cageRadius, 0.07, Math.sin(angle) * cageRadius]}
              material={setup.cageMat}
            >
              <boxGeometry args={[0.015, 0.32, 0.015]} />
            </mesh>
          );
        })}
      </group>

      {/* Crown halo */}
      <mesh position={[SPINE_X, SPINE_TOP_Y + 0.06, SPINE_Z]} rotation-x={Math.PI / 2} material={setup.crownMat}>
        <torusGeometry args={[0.5, 0.014, 10, 64]} />
      </mesh>
      <mesh position={[SPINE_X, SPINE_TOP_Y + 0.17, SPINE_Z]} scale={[1, 1.4, 1]}>
        <octahedronGeometry args={[0.05, 0]} />
        <meshBasicMaterial color="#e9e2d4" toneMapped={false} />
      </mesh>
    </group>
  );
}
