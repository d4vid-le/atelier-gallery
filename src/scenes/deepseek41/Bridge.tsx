"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  BRIDGE_END,
  BRIDGE_START,
  COMPONENTS,
  type ChapterId,
} from "./layout";
import { createRadialTexture, smoothstep, useDampedNumber } from "./helpers";

type BridgeProps = {
  chapterId: ChapterId;
  onSelect: (chapter: ChapterId) => void;
};

const RIBBON_OFFSETS: Array<[number, number, number]> = [
  [0, 0.086, 0],
  [0, 0.03, 0.072],
  [0, -0.03, 0.072],
  [0, -0.086, 0],
];
const PULSE_COUNT = 4;

const PIPE_DIM = new THREE.Color("#123033");
const PIPE_BASE = new THREE.Color("#5fe3dc");
const RING_DIM = new THREE.Color("#20333a");
const RING_BASE = new THREE.Color("#d6fffb");

export function Bridge({ chapterId, onSelect }: BridgeProps) {
  const level = useDampedNumber(COMPONENTS[chapterId].bridge, 4.2);
  const pulseRefs = useRef<Array<THREE.Sprite | null>>([]);

  const setup = useMemo(() => {
    const c1 = new THREE.Vector3(-0.95, 6.98, 0.26);
    const c2 = new THREE.Vector3(1.0, 6.98, -0.26);

    const curves: THREE.CubicBezierCurve3[] = RIBBON_OFFSETS.map((offset) => {
      const o = new THREE.Vector3(...offset);
      return new THREE.CubicBezierCurve3(
        BRIDGE_START.clone().add(o),
        c1.clone().add(o),
        c2.clone().add(o),
        BRIDGE_END.clone().add(o),
      );
    });

    const centerCurve = curves[1];
    const pulseCurve = centerCurve;

    const ribbonGeometries = curves.map(
      (curve) => new THREE.TubeGeometry(curve, 110, 0.021, 8, false),
    );
    const glowGeometry = new THREE.TubeGeometry(curves[0], 90, 0.085, 8, false);

    const pipeMaterial = new THREE.MeshStandardMaterial({
      color: "#5fe3dc",
      emissive: "#4fd8d0",
      emissiveIntensity: 1.1,
      roughness: 0.24,
      metalness: 0.58,
    });
    const glowMaterial = new THREE.MeshBasicMaterial({
      color: "#4fd8d0",
      transparent: true,
      opacity: 0.05,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });

    const tangent = centerCurve.getTangent(0.5).normalize();
    const mid = centerCurve.getPoint(0.5);
    const ringQuat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 0, 1),
      tangent,
    );

    const apertureMaterial = new THREE.MeshStandardMaterial({
      color: "#d6fffb",
      emissive: "#7fe3dc",
      emissiveIntensity: 1.1,
      roughness: 0.26,
      metalness: 0.72,
    });
    const lensMaterial = new THREE.MeshBasicMaterial({
      color: "#7fe3dc",
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });

    const glowTexture = createRadialTexture(
      "rgba(255,255,255,1)",
      "rgba(146,166,255,0.45)",
      "rgba(0,0,0,0)",
    );
    const pulseMaterial = new THREE.SpriteMaterial({
      map: glowTexture,
      color: "#e6fffc",
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const lensGlowMaterial = new THREE.SpriteMaterial({
      map: glowTexture,
      color: "#4fd8d0",
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });

    return {
      curves,
      centerCurve,
      pulseCurve,
      ribbonGeometries,
      glowGeometry,
      pipeMaterial,
      glowMaterial,
      apertureMaterial,
      lensMaterial,
      glowTexture,
      pulseMaterial,
      lensGlowMaterial,
      ringQuat,
      mid,
    };
  }, []);

  useEffect(() => {
    return () => {
      setup.ribbonGeometries.forEach((geometry) => geometry.dispose());
      setup.glowGeometry.dispose();
      setup.glowTexture.dispose();
      setup.pipeMaterial.dispose();
      setup.glowMaterial.dispose();
      setup.apertureMaterial.dispose();
      setup.lensMaterial.dispose();
      setup.pulseMaterial.dispose();
      setup.lensGlowMaterial.dispose();
    };
  }, [setup]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "";
    };
  }, []);

  useFrame((state) => {
    const time = state.clock.elapsedTime;
    const value = level.current;
    const eased = smoothstep(value);
    const boost = Math.pow(eased, 4);

    setup.pipeMaterial.color.lerpColors(PIPE_DIM, PIPE_BASE, eased);
    setup.pipeMaterial.emissiveIntensity = 0.06 + eased * 0.9 + boost * 0.4;
    setup.glowMaterial.opacity = 0.003 + eased * 0.032 + boost * 0.03;
    setup.apertureMaterial.color.lerpColors(RING_DIM, RING_BASE, eased);
    setup.apertureMaterial.emissiveIntensity = 0.06 + eased * 0.85 + boost * 0.4;
    setup.lensMaterial.opacity = 0.02 + eased * 0.14 + boost * 0.08;
    setup.pulseMaterial.opacity = 0.04 + value * 0.78;
    setup.lensGlowMaterial.opacity = 0.015 + value * 0.26;

    pulseRefs.current.forEach((sprite, index) => {
      if (!sprite) return;
      const t = (time * 0.21 + index / PULSE_COUNT) % 1;
      setup.pulseCurve.getPointAt(t, sprite.position);
      const edge = Math.sin(t * Math.PI);
      sprite.scale.setScalar((0.22 + value * 0.24) * (0.5 + 0.5 * edge));
    });
  });

  return (
    <group>
      {/* Halo around the bundle */}
      <mesh
        geometry={setup.glowGeometry}
        material={setup.glowMaterial}
        onClick={(event) => {
          event.stopPropagation();
          onSelect("ced");
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
        }}
      />

      {/* Four KV ribbons */}
      {setup.ribbonGeometries.map((geometry, index) => (
        <mesh
          key={index}
          geometry={geometry}
          material={setup.pipeMaterial}
          onClick={(event) => {
            event.stopPropagation();
            onSelect("ced");
          }}
          onPointerOver={(event) => {
            event.stopPropagation();
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            document.body.style.cursor = "";
          }}
        />
      ))}

      {/* Anchors at both ends */}
      <mesh position={BRIDGE_START}>
        <sphereGeometry args={[0.065, 20, 20]} />
        <meshBasicMaterial color="#c9fbf6" toneMapped={false} />
      </mesh>
      <mesh position={BRIDGE_END}>
        <sphereGeometry args={[0.075, 20, 20]} />
        <meshBasicMaterial color="#c9fbf6" toneMapped={false} />
      </mesh>

      {/* KV projection aperture */}
      <group position={setup.mid} quaternion={setup.ringQuat}>
        <sprite scale={[3.5, 3.5, 1]} material={setup.lensGlowMaterial} />
        <mesh>
          <torusGeometry args={[0.48, 0.024, 14, 80]} />
          <primitive object={setup.apertureMaterial} attach="material" />
        </mesh>
        <mesh>
          <torusGeometry args={[0.38, 0.012, 10, 64]} />
          <primitive object={setup.apertureMaterial} attach="material" />
        </mesh>
        <mesh>
          <circleGeometry args={[0.43, 48]} />
          <primitive object={setup.lensMaterial} attach="material" />
        </mesh>
        <mesh rotation-y={Math.PI / 4}>
          <octahedronGeometry args={[0.1, 0]} />
          <meshBasicMaterial color="#f0fffd" toneMapped={false} />
        </mesh>
        <mesh>
          <circleGeometry args={[0.72, 32]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>

      {/* Pulses crossing the bridge */}
      {Array.from({ length: PULSE_COUNT }).map((_, index) => (
        <sprite
          key={index}
          ref={(sprite) => {
            pulseRefs.current[index] = sprite;
          }}
          material={setup.pulseMaterial}
        />
      ))}
    </group>
  );
}
