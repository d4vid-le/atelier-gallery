"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { ProbeRef } from "@/content/types";
import {
  COLORS,
  COMPONENTS,
  DRAFT_DARTS,
  DRAFT_FEED,
  DRAFT_POS,
  draftBlock,
  type ChapterId,
} from "./layout";
import { createRadialTexture, smoothstep, useDampedNumber } from "./helpers";

type DrafterProps = {
  chapterId: ChapterId;
  probeRef?: ProbeRef;
  onSelect: (chapter: ChapterId) => void;
};

const PINK = new THREE.Color(COLORS.speculation);
const PINK_DIM = new THREE.Color("#3b1d2b");
const FAN_SPREAD = 0.78;

export function Drafter({ chapterId, probeRef, onSelect }: DrafterProps) {
  const level = useDampedNumber(COMPONENTS[chapterId].drafter, 4.2);
  const podSpinRef = useRef<THREE.Group>(null);
  const dartRefs = useRef<Array<THREE.Mesh | null>>([]);
  const sweepRef = useRef<THREE.Mesh>(null);
  const feedPulseRefs = useRef<Array<THREE.Mesh | null>>([]);
  const tempRef = useRef(new THREE.Vector3());

  const setup = useMemo(() => {
    const ringMat = new THREE.MeshStandardMaterial({
      color: PINK,
      emissive: "#ff7fae",
      emissiveIntensity: 0.8,
      roughness: 0.26,
      metalness: 0.5,
      transparent: true,
      opacity: 0.9,
    });
    const wireMat = new THREE.MeshBasicMaterial({
      color: "#ffd0e1",
      transparent: true,
      opacity: 0.5,
      toneMapped: false,
    });
    const coreMat = new THREE.MeshBasicMaterial({
      color: "#ffe0eb",
      toneMapped: false,
    });
    const dartMat = new THREE.MeshBasicMaterial({
      color: PINK,
      transparent: true,
      opacity: 0.85,
      toneMapped: false,
    });
    const dartTipMat = new THREE.MeshBasicMaterial({
      color: "#ffe3ee",
      transparent: true,
      opacity: 0.9,
      toneMapped: false,
    });
    const feedMat = new THREE.LineBasicMaterial({
      color: COLORS.speculation,
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const pulseMat = new THREE.MeshBasicMaterial({
      color: "#ffe3ee",
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const sweepMat = new THREE.MeshBasicMaterial({
      color: "#fff0f5",
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const haloTexture = createRadialTexture(
      "rgba(255, 214, 230, 0.85)",
      "rgba(255, 130, 174, 0.26)",
      "rgba(0,0,0,0)",
    );
    const haloMat = new THREE.SpriteMaterial({
      map: haloTexture,
      color: "#ff9dbf",
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });

    const feedPositions: number[] = [];
    const feedPoints = DRAFT_FEED.getPoints(16);
    for (let i = 0; i < feedPoints.length - 1; i += 1) {
      feedPositions.push(
        feedPoints[i].x,
        feedPoints[i].y,
        feedPoints[i].z,
        feedPoints[i + 1].x,
        feedPoints[i + 1].y,
        feedPoints[i + 1].z,
      );
    }
    const feedGeom = new THREE.BufferGeometry();
    feedGeom.setAttribute("position", new THREE.Float32BufferAttribute(feedPositions, 3));

    const darts = Array.from({ length: DRAFT_DARTS }, (_, index) => {
      const alpha = (index / (DRAFT_DARTS - 1) - 0.5) * 2 * FAN_SPREAD;
      const distance = 0.6 + 0.03 * Math.abs(index - 7.5);
      return {
        alpha,
        position: new THREE.Vector3(
          DRAFT_POS.x + Math.cos(alpha) * distance,
          DRAFT_POS.y + Math.sin(alpha) * distance,
          DRAFT_POS.z,
        ),
        rotationZ: alpha - Math.PI / 2,
      };
    });

    return {
      ringMat,
      wireMat,
      coreMat,
      dartMat,
      dartTipMat,
      feedMat,
      pulseMat,
      sweepMat,
      haloTexture,
      haloMat,
      feedGeom,
      darts,
    };
  }, []);

  useEffect(() => {
    return () => {
      setup.ringMat.dispose();
      setup.wireMat.dispose();
      setup.coreMat.dispose();
      setup.dartMat.dispose();
      setup.dartTipMat.dispose();
      setup.feedMat.dispose();
      setup.pulseMat.dispose();
      setup.sweepMat.dispose();
      setup.haloTexture.dispose();
      setup.haloMat.dispose();
      setup.feedGeom.dispose();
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
    const blockSize = draftBlock(probeRef?.current.draftT ?? 1);

    setup.ringMat.color.lerpColors(PINK_DIM, PINK, eased);
    setup.ringMat.emissiveIntensity = 0.08 + eased * 1.1;
    setup.wireMat.opacity = 0.06 + eased * 0.55;
    setup.dartMat.opacity = 0.06 + eased * 0.84;
    setup.dartTipMat.opacity = 0.06 + eased * 0.86;
    setup.feedMat.opacity = 0.02 + eased * 0.5;
    setup.pulseMat.opacity = 0.04 + eased * 0.86;
    setup.haloMat.opacity = 0.02 + eased * 0.24;
    setup.coreMat.color.set("#ffe0eb");

    if (podSpinRef.current) {
      podSpinRef.current.rotation.y += 0.006 + eased * 0.012;
    }

    dartRefs.current.forEach((mesh, index) => {
      if (!mesh) return;
      const visible = index < blockSize && eased > 0.04;
      mesh.visible = visible;
      if (!visible) return;
      const flicker = 0.9 + 0.1 * Math.sin(time * 4 + index * 0.5);
      mesh.scale.set(0.055 * (0.7 + eased * 0.4), (0.3 + eased * 0.14) * flicker, 0.055 * (0.7 + eased * 0.4));
    });

    feedPulseRefs.current.forEach((mesh, index) => {
      if (!mesh) return;
      const visible = eased > 0.04;
      mesh.visible = visible;
      if (!visible) return;
      const t = (time * 0.42 + index * 0.5) % 1;
      DRAFT_FEED.getPoint(t, tempRef.current);
      mesh.position.copy(tempRef.current);
      mesh.scale.setScalar(0.6 + eased * 0.55);
    });

    const sweep = sweepRef.current;
    if (sweep) {
      if (chapterId === "draft" && eased > 0.08) {
        const u = (time * 0.5) % 1;
        sweep.visible = true;
        sweep.position.set(DRAFT_POS.x + 0.46 + u * 0.95, DRAFT_POS.y, DRAFT_POS.z + 0.09);
        setup.sweepMat.opacity = 0.42 * eased * Math.sin(u * Math.PI);
      } else {
        sweep.visible = false;
        setup.sweepMat.opacity = 0;
      }
    }
  });

  return (
    <group
      onClick={(event) => {
        event.stopPropagation();
        onSelect("draft");
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "";
      }}
    >
      {/* Feature feed from the crown to the drafter pod */}
      <lineSegments geometry={setup.feedGeom} material={setup.feedMat} />
      {[0, 1].map((index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            feedPulseRefs.current[index] = mesh;
          }}
          material={setup.pulseMat}
        >
          <sphereGeometry args={[0.042, 10, 10]} />
        </mesh>
      ))}

      <group position={DRAFT_POS}>
        <sprite scale={[2.4, 2.4, 1]} material={setup.haloMat} />
        <group ref={podSpinRef}>
          {/* Gimbal pod */}
          <mesh rotation-x={Math.PI / 2} material={setup.ringMat}>
            <torusGeometry args={[0.42, 0.032, 14, 64]} />
          </mesh>
          <mesh rotation-y={Math.PI / 2} material={setup.ringMat}>
            <torusGeometry args={[0.42, 0.024, 12, 60]} />
          </mesh>
          <mesh rotation-x={Math.PI / 2} material={setup.wireMat}>
            <torusGeometry args={[0.26, 0.011, 8, 48]} />
          </mesh>
          <mesh material={setup.coreMat}>
            <octahedronGeometry args={[0.11, 0]} />
          </mesh>
        </group>
      </group>

      {/* Draft block: up to 16 pink darts fanned toward the output */}
      {setup.darts.map((dart, index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            dartRefs.current[index] = mesh;
          }}
          position={dart.position}
          rotation-z={dart.rotationZ}
        >
          <octahedronGeometry args={[1, 0]} />
          <primitive object={index % 2 === 0 ? setup.dartMat : setup.dartTipMat} attach="material" />
        </mesh>
      ))}

      {/* Verification sweep (draft chapter) */}
      <mesh ref={sweepRef} position={[DRAFT_POS.x + 0.6, DRAFT_POS.y, DRAFT_POS.z + 0.09]} material={setup.sweepMat} visible={false}>
        <boxGeometry args={[0.035, 1.25, 0.035]} />
      </mesh>
    </group>
  );
}
