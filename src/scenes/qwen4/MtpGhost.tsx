"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  COLORS,
  COMPONENT_EMPHASIS,
  MTP_POS,
  TOP_HALO_Y,
  type ChapterId,
  type QwenHoverHandler,
} from "./layout";
import { createRadialTexture, smoothstep, useDampedNumber } from "./helpers";

type MtpGhostProps = {
  chapterId: ChapterId;
  onSelect: (chapter: ChapterId) => void;
  onHover?: QwenHoverHandler;
};

const CUBES = [
  { position: [0.34, 0.33, 0.03] as [number, number, number], size: 0.12, phase: 0.2 },
  { position: [0.56, 0.57, -0.02] as [number, number, number], size: 0.1, phase: 1.4 },
  { position: [0.74, 0.79, -0.07] as [number, number, number], size: 0.08, phase: 2.6 },
];

export function MtpGhost({ chapterId, onSelect, onHover }: MtpGhostProps) {
  const emphasis = COMPONENT_EMPHASIS[chapterId].mtp;
  const level = useDampedNumber(emphasis, 4.2);
  const groupRef = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Group>(null);
  const cubeRefs = useRef<Array<THREE.Group | null>>([]);

  const setup = useMemo(() => {
    const glowTexture = createRadialTexture(
      "rgba(255, 196, 220, 0.92)",
      "rgba(255, 130, 174, 0.25)",
      "rgba(0,0,0,0)",
    );
    const ghost = new THREE.MeshBasicMaterial({
      color: "#ff9dbf",
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const line = new THREE.LineBasicMaterial({
      color: "#ffd0e1",
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const glow = new THREE.SpriteMaterial({
      map: glowTexture,
      color: "#ff9dbf",
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const cubeEdgeGeometry = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1));

    const connector = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(1.0, TOP_HALO_Y + 0.03, -0.03),
      new THREE.Vector3(1.72, TOP_HALO_Y + 0.28, -0.08),
      new THREE.Vector3(MTP_POS.x - 0.25, MTP_POS.y, MTP_POS.z),
    );
    const points = connector.getPoints(26);
    const positions: number[] = [];
    for (let i = 0; i < points.length - 1; i += 1) {
      positions.push(points[i].x, points[i].y, points[i].z);
      positions.push(points[i + 1].x, points[i + 1].y, points[i + 1].z);
    }
    const connectorGeometry = new THREE.BufferGeometry();
    connectorGeometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3),
    );

    return {
      glowTexture,
      ghost,
      line,
      glow,
      cubeEdgeGeometry,
      connectorGeometry,
      connector,
    };
  }, []);

  useEffect(() => {
    return () => {
      setup.glowTexture.dispose();
      setup.ghost.dispose();
      setup.line.dispose();
      setup.glow.dispose();
      setup.cubeEdgeGeometry.dispose();
      setup.connectorGeometry.dispose();
    };
  }, [setup]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "";
    };
  }, []);

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    const value = level.current;
    const eased = smoothstep(value);

    setup.ghost.opacity = 0.06 + eased * 0.58;
    setup.line.opacity = 0.08 + eased * 0.72;
    setup.glow.opacity = 0.008 + value * 0.24;

    if (groupRef.current) {
      groupRef.current.position.y = MTP_POS.y + Math.sin(time * 0.65) * 0.045 * (0.35 + value);
      const scale = 0.9 + Math.min(1, value) * 0.1;
      groupRef.current.scale.setScalar(scale);
    }
    if (coreRef.current) {
      coreRef.current.rotation.y += delta * (0.14 + value * 0.46);
      coreRef.current.rotation.x = Math.sin(time * 0.4) * 0.12;
    }

    cubeRefs.current.forEach((cube, index) => {
      if (!cube) return;
      const spec = CUBES[index];
      cube.position.y = spec.position[1] + Math.sin(time * 0.8 + spec.phase) * 0.035;
      cube.rotation.y += delta * (0.25 + value * 0.55) * (index % 2 === 0 ? 1 : -1);
      cube.rotation.x += delta * 0.12;
    });
  });

  return (
    <>
      <lineSegments geometry={setup.connectorGeometry} material={setup.line} />

      <group
        ref={groupRef}
        position={[MTP_POS.x, MTP_POS.y, MTP_POS.z]}
        onClick={(event) => {
          event.stopPropagation();
          onSelect("periphery");
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          document.body.style.cursor = "pointer";
          onHover?.({
            label: "MTP drafter · optional",
            color: COLORS.mtp,
            position: [MTP_POS.x + 0.2, MTP_POS.y + 0.56, MTP_POS.z],
          });
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
          onHover?.(null);
        }}
      >
        <sprite position={[0.15, 0.16, 0]} scale={[2.4, 2.4, 1]} material={setup.glow} />

        <group ref={coreRef}>
          <mesh rotation-x={Math.PI / 2} material={setup.ghost}>
            <torusGeometry args={[0.21, 0.013, 8, 48]} />
          </mesh>
          <mesh material={setup.ghost}>
            <torusGeometry args={[0.21, 0.009, 8, 48]} />
          </mesh>
          <mesh rotation-y={Math.PI / 2} material={setup.ghost}>
            <torusGeometry args={[0.21, 0.009, 8, 48]} />
          </mesh>
          <mesh rotation-x={Math.PI / 2} material={setup.ghost}>
            <torusGeometry args={[0.33, 0.009, 8, 56]} />
          </mesh>
          <mesh material={setup.ghost}>
            <octahedronGeometry args={[0.085, 0]} />
          </mesh>
        </group>

        {CUBES.map((cube, index) => (
          <group
            key={index}
            ref={(group) => {
              cubeRefs.current[index] = group;
            }}
            position={cube.position}
            scale={cube.size}
          >
            <lineSegments geometry={setup.cubeEdgeGeometry} material={setup.line} />
            <mesh material={setup.ghost}>
              <boxGeometry args={[1, 1, 1]} />
            </mesh>
          </group>
        ))}

        <mesh>
          <sphereGeometry args={[0.95, 12, 12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>
    </>
  );
}
