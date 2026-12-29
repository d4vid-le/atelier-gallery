"use client";

import { useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { COLORS, COMPONENTS, PROBE_RIG, type ChapterId } from "./layout";
import { createRadialTexture, smoothstep, useDampedNumber } from "./helpers";

type ProbesProps = {
  chapterId: ChapterId;
  onSelect: (chapter: ChapterId) => void;
};

const Y_AXIS = new THREE.Vector3(0, 1, 0);

export function Probes({ chapterId, onSelect }: ProbesProps) {
  const level = useDampedNumber(COMPONENTS[chapterId].probes, 4.2);

  const setup = useMemo(() => {
    const needles = PROBE_RIG.map((spec) => {
      const dir = spec.tip.clone().sub(spec.pod);
      const length = dir.length();
      const mid = spec.pod.clone().addScaledVector(dir, 0.5);
      const quat = new THREE.Quaternion().setFromUnitVectors(Y_AXIS, dir.clone().normalize());
      return { mid, quat, length, spec };
    });
    const needleMaterial = new THREE.MeshBasicMaterial({
      color: "#c8f2ee",
      transparent: true,
      opacity: 0.5,
      toneMapped: false,
    });
    const tipMaterial = new THREE.MeshBasicMaterial({
      color: "#f4fffc",
      transparent: true,
      opacity: 0.9,
      toneMapped: false,
    });
    const dialMaterial = new THREE.MeshBasicMaterial({
      color: COLORS.attention,
      transparent: true,
      opacity: 0.7,
      toneMapped: false,
    });
    const podMaterial = new THREE.MeshStandardMaterial({
      color: "#1a1d2a",
      roughness: 0.42,
      metalness: 0.66,
    });
    const haloTexture = createRadialTexture(
      "rgba(210, 252, 248, 0.8)",
      "rgba(110, 205, 205, 0.2)",
      "rgba(0,0,0,0)",
    );
    const haloMaterial = new THREE.SpriteMaterial({
      map: haloTexture,
      color: "#9ff0ea",
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    return {
      needles,
      needleMaterial,
      tipMaterial,
      dialMaterial,
      podMaterial,
      haloTexture,
      haloMaterial,
    };
  }, []);

  useEffect(() => {
    return () => {
      setup.needleMaterial.dispose();
      setup.tipMaterial.dispose();
      setup.dialMaterial.dispose();
      setup.podMaterial.dispose();
      setup.haloTexture.dispose();
      setup.haloMaterial.dispose();
    };
  }, [setup]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "";
    };
  }, []);

  useFrame(() => {
    const eased = smoothstep(Math.min(1, Math.max(0, level.current)));
    setup.needleMaterial.opacity = 0.06 + eased * 0.84;
    setup.tipMaterial.opacity = 0.08 + eased * 0.9;
    setup.dialMaterial.opacity = 0.06 + eased * 0.88;
    setup.haloMaterial.opacity = 0.015 + eased * 0.55;
  });

  return (
    <group
      onClick={(event) => {
        event.stopPropagation();
        onSelect("physics");
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "";
      }}
    >
      {setup.needles.map(({ mid, quat, length, spec }, index) => (
        <group key={index}>
          <group position={spec.pod} rotation={[-0.95, 0.25, 0]}>
            <mesh material={setup.podMaterial}>
              <cylinderGeometry args={[0.16, 0.21, 0.07, 24]} />
            </mesh>
            <mesh rotation-x={Math.PI / 2} material={setup.dialMaterial}>
              <torusGeometry args={[0.175, 0.013, 8, 36]} />
            </mesh>
            <mesh position={[0, 0.055, 0]} material={setup.tipMaterial}>
              <octahedronGeometry args={[0.045, 0]} />
            </mesh>
            <mesh>
              <sphereGeometry args={[0.3, 10, 10]} />
              <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
            </mesh>
          </group>
          <mesh position={mid} quaternion={quat} material={setup.needleMaterial}>
            <cylinderGeometry args={[0.011, 0.011, length, 8]} />
          </mesh>
          <mesh position={spec.tip} material={setup.tipMaterial}>
            <octahedronGeometry args={[0.062, 0]} />
          </mesh>
          <sprite position={spec.tip} scale={[0.62, 0.62, 1]} material={setup.haloMaterial} />
        </group>
      ))}
    </group>
  );
}
