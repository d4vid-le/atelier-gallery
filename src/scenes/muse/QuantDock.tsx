"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { COLORS, COMPONENTS, QUANT_POS, type ChapterId } from "./layout";
import { smoothstep, useDampedNumber } from "./helpers";

type QuantDockProps = {
  chapterId: ChapterId;
  onSelect: (chapter: ChapterId) => void;
};

const SLATE = new THREE.Color("#7d86b4");
const SLATE_DIM = new THREE.Color("#232838");

export function QuantDock({ chapterId, onSelect }: QuantDockProps) {
  const level = useDampedNumber(COMPONENTS[chapterId].quant, 4.2);
  const bitRef = useRef<THREE.Mesh>(null);

  const setup = useMemo(() => {
    const plinthMat = new THREE.MeshStandardMaterial({
      color: "#0d1017",
      roughness: 0.5,
      metalness: 0.5,
    });
    const slabMat = new THREE.MeshStandardMaterial({
      color: SLATE,
      emissive: "#55608f",
      emissiveIntensity: 0.2,
      roughness: 0.34,
      metalness: 0.6,
      transparent: true,
      opacity: 0.9,
    });
    const bitMat = new THREE.MeshStandardMaterial({
      color: "#c4f1f6",
      emissive: "#6fe0dc",
      emissiveIntensity: 0.8,
      roughness: 0.18,
      metalness: 0.42,
    });
    const ringMat = new THREE.MeshStandardMaterial({
      color: "#cfc9bb",
      emissive: "#7fe3dc",
      emissiveIntensity: 0.4,
      roughness: 0.3,
      metalness: 0.68,
    });
    const chevMat = new THREE.MeshBasicMaterial({
      color: COLORS.residual,
      transparent: true,
      opacity: 0.75,
      toneMapped: false,
    });
    return { plinthMat, slabMat, bitMat, ringMat, chevMat };
  }, []);

  useEffect(() => {
    return () => {
      setup.plinthMat.dispose();
      setup.slabMat.dispose();
      setup.bitMat.dispose();
      setup.ringMat.dispose();
      setup.chevMat.dispose();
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
    setup.slabMat.color.lerpColors(SLATE_DIM, SLATE, eased);
    setup.slabMat.emissiveIntensity = 0.06 + eased * 0.5;
    setup.bitMat.emissiveIntensity = 0.1 + eased * 1.05 + 0.18 * Math.sin(time * 1.8);
    setup.ringMat.emissiveIntensity = 0.1 + eased * 0.8;
    setup.chevMat.opacity = 0.12 + eased * 0.7;
    if (bitRef.current) {
      bitRef.current.rotation.y = time * (0.12 + eased * 0.42);
      bitRef.current.position.y = 0.39 + Math.sin(time * 1.1) * 0.02 * (0.3 + eased);
    }
  });

  return (
    <group
      position={[QUANT_POS.x, 0, QUANT_POS.z]}
      onClick={(event) => {
        event.stopPropagation();
        onSelect("local");
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "";
      }}
    >
      {/* Plinth */}
      <mesh position={[0, 0.07, 0]} material={setup.plinthMat}>
        <cylinderGeometry args={[0.56, 0.62, 0.14, 40]} />
      </mesh>
      <mesh position={[0, 0.155, 0]} rotation-x={Math.PI / 2} material={setup.ringMat}>
        <torusGeometry args={[0.56, 0.014, 8, 48]} />
      </mesh>

      {/* BF16: four stacked slabs */}
      {[0, 1, 2, 3].map((index) => (
        <mesh key={index} position={[-0.27, 0.33 + index * 0.35, 0]} material={setup.slabMat}>
          <boxGeometry args={[0.24, 0.31, 0.28]} />
        </mesh>
      ))}

      {/* 4-bit: one compressed crystal */}
      <mesh ref={bitRef} position={[0.29, 0.39, 0]} material={setup.bitMat}>
        <boxGeometry args={[0.34, 0.42, 0.34]} />
      </mesh>
      <mesh position={[0.29, 0.39, 0]} rotation-y={0} material={setup.ringMat}>
        <boxGeometry args={[0.38, 0.03, 0.38]} />
      </mesh>

      {/* Compression chevrons */}
      <mesh position={[0.02, 0.98, 0]} rotation-z={0.6} material={setup.chevMat}>
        <boxGeometry args={[0.16, 0.03, 0.03]} />
      </mesh>
      <mesh position={[0.02, 0.88, 0]} rotation-z={-0.6} material={setup.chevMat}>
        <boxGeometry args={[0.16, 0.03, 0.03]} />
      </mesh>
      <mesh position={[0.11, 0.93, 0]} rotation-z={0.6} material={setup.chevMat}>
        <boxGeometry args={[0.16, 0.03, 0.03]} />
      </mesh>
      <mesh position={[0.11, 0.83, 0]} rotation-z={-0.6} material={setup.chevMat}>
        <boxGeometry args={[0.16, 0.03, 0.03]} />
      </mesh>

      <mesh position={[0, 0.6, 0]}>
        <sphereGeometry args={[0.72, 10, 10]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  );
}
