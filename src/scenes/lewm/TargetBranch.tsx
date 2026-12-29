"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { ProbeRef } from "@/content/types";
import {
  COMPONENTS,
  GOAL_POS,
  STOP_GRAD_T,
  TARGET_ENC_LAYERS,
  TARGET_ENC_POS,
  TARGET_FRAME_POS,
  TARGET_FRAME_SIZE,
  TUG_PULL_DISTANCE,
  sigregSpread,
  tugForChapter,
  type ChapterId,
} from "./layout";
import {
  createPatchMosaicTexture,
  createRadialTexture,
  smoothstep,
  useDampedNumber,
} from "./helpers";

type TargetBranchProps = {
  chapterId: ChapterId;
  probeRef?: ProbeRef;
  onSelect: (chapter: ChapterId) => void;
};

const BEAM_SEGS = 20;
const Z_AXIS = new THREE.Vector3(0, 0, 1);
const GHOST = new THREE.Color("#8fa8e2");
const GHOST_DIM = new THREE.Color("#222c44");

function quadPoint(
  a: THREE.Vector3,
  b: THREE.Vector3,
  c: THREE.Vector3,
  t: number,
  target: THREE.Vector3,
) {
  const u = 1 - t;
  return target.set(
    u * u * a.x + 2 * u * t * b.x + t * t * c.x,
    u * u * a.y + 2 * u * t * b.y + t * t * c.y,
    u * u * a.z + 2 * u * t * b.z + t * t * c.z,
  );
}

export function TargetBranch({ chapterId, probeRef, onSelect }: TargetBranchProps) {
  const level = useDampedNumber(COMPONENTS[chapterId].target, 4.2);
  const springRef = useRef<THREE.Group>(null);
  const gateRef = useRef<THREE.Group>(null);
  const haloRef = useRef<THREE.Sprite>(null);
  const pulseRefs = useRef<Array<THREE.Mesh | null>>([]);
  const startRef = useRef(new THREE.Vector3());
  const endRef = useRef(new THREE.Vector3());
  const ctrlRef = useRef(new THREE.Vector3());
  const tempRef = useRef(new THREE.Vector3());
  const tangentRef = useRef(new THREE.Vector3());

  const setup = useMemo(() => {
    const texture = createPatchMosaicTexture(41, "#93a9df");

    const frameMat = new THREE.MeshBasicMaterial({
      map: texture,
      color: "#c9d6f2",
      transparent: true,
      opacity: 0.6,
      toneMapped: false,
    });
    const frameEchoMat = new THREE.MeshBasicMaterial({
      map: texture,
      color: "#9fb2e0",
      transparent: true,
      opacity: 0.25,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const backingMat = new THREE.MeshStandardMaterial({
      color: "#101624",
      roughness: 0.42,
      metalness: 0.62,
    });
    const ghostRingMat = new THREE.MeshStandardMaterial({
      color: "#3e4c6e",
      emissive: "#7f9be0",
      emissiveIntensity: 0.5,
      roughness: 0.3,
      metalness: 0.6,
      transparent: true,
      opacity: 0.62,
    });
    const echoMat1 = new THREE.MeshBasicMaterial({
      color: "#a9c0f5",
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const echoMat2 = echoMat1.clone();
    const capMat = new THREE.MeshStandardMaterial({
      color: "#c3cde4",
      emissive: "#8fa6dd",
      emissiveIntensity: 0.4,
      roughness: 0.3,
      metalness: 0.68,
      transparent: true,
      opacity: 0.8,
    });
    const tubeMat = new THREE.MeshBasicMaterial({
      color: "#93a9df",
      transparent: true,
      opacity: 0.06,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const haloTexture = createRadialTexture(
      "rgba(214, 228, 255, 0.8)",
      "rgba(122, 148, 230, 0.26)",
      "rgba(0,0,0,0)",
    );
    const haloMat = new THREE.SpriteMaterial({
      map: haloTexture,
      color: "#9db4ee",
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const frameBeamMat = new THREE.LineBasicMaterial({
      color: "#9db3e6",
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const beamMat = new THREE.LineBasicMaterial({
      color: "#b9c9ee",
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const pulseMat = new THREE.MeshBasicMaterial({
      color: "#e6efff",
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const gateMat = new THREE.MeshStandardMaterial({
      color: "#aebfe6",
      emissive: "#8fa6dd",
      emissiveIntensity: 0.7,
      roughness: 0.3,
      metalness: 0.6,
      transparent: true,
      opacity: 0.8,
    });

    // Target frame → ghost spring beam (static).
    const frameCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(TARGET_FRAME_POS.x - 0.36, TARGET_FRAME_POS.y - 0.58, TARGET_FRAME_POS.z - 0.05),
      new THREE.Vector3(TARGET_FRAME_POS.x - 0.55, 5.6, 0.22),
      new THREE.Vector3(TARGET_ENC_POS.x, TARGET_ENC_POS.y + 0.8, TARGET_ENC_POS.z + 0.02),
    );
    const framePositions: number[] = [];
    const framePoints = frameCurve.getPoints(14);
    for (let i = 0; i < framePoints.length - 1; i += 1) {
      framePositions.push(framePoints[i].x, framePoints[i].y, framePoints[i].z);
      framePositions.push(framePoints[i + 1].x, framePoints[i + 1].y, framePoints[i + 1].z);
    }
    const frameBeamGeometry = new THREE.BufferGeometry();
    frameBeamGeometry.setAttribute("position", new THREE.Float32BufferAttribute(framePositions, 3));

    // Ghost spring → loss joint beam (dynamic).
    const beamGeometry = new THREE.BufferGeometry();
    beamGeometry.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array(BEAM_SEGS * 2 * 3), 3),
    );

    return {
      texture,
      frameMat,
      frameEchoMat,
      backingMat,
      ghostRingMat,
      echoMat1,
      echoMat2,
      capMat,
      tubeMat,
      haloTexture,
      haloMat,
      frameBeamMat,
      beamMat,
      pulseMat,
      gateMat,
      frameBeamGeometry,
      beamGeometry,
    };
  }, []);

  useEffect(() => {
    return () => {
      setup.texture.dispose();
      setup.frameMat.dispose();
      setup.frameEchoMat.dispose();
      setup.backingMat.dispose();
      setup.ghostRingMat.dispose();
      setup.echoMat1.dispose();
      setup.echoMat2.dispose();
      setup.capMat.dispose();
      setup.tubeMat.dispose();
      setup.haloTexture.dispose();
      setup.haloMat.dispose();
      setup.frameBeamMat.dispose();
      setup.beamMat.dispose();
      setup.pulseMat.dispose();
      setup.gateMat.dispose();
      setup.frameBeamGeometry.dispose();
      setup.beamGeometry.dispose();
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
    const eased = smoothstep(Math.min(1, Math.max(0, value)));
    const spreadNow =
      chapterId === "sigreg" && probeRef ? sigregSpread(probeRef.current.sigregT) : undefined;
    const tug = tugForChapter(chapterId, time, spreadNow);
    const drift = Math.max(0, tug.drift);
    const flare = tug.flare;

    // The ghost stretches, leans and flares as it yanks the target back.
    const spring = springRef.current;
    if (spring) {
      const stretch = 1 + 0.05 * drift + 0.09 * flare;
      const squeeze = 1 - 0.04 * drift - 0.03 * flare;
      spring.scale.set(squeeze, stretch, squeeze);
      spring.position.x = TARGET_ENC_POS.x - 0.16 * drift - 0.12 * flare;
      spring.rotation.z = 0.045 * drift + 0.085 * flare;
    }

    setup.ghostRingMat.color.lerpColors(GHOST_DIM, GHOST, eased);
    setup.ghostRingMat.emissiveIntensity = 0.12 + eased * 0.78 + flare * 1.3;
    setup.ghostRingMat.opacity = 0.18 + eased * 0.48 + flare * 0.24;
    setup.echoMat1.opacity = 0.02 + eased * 0.2 + flare * 0.42;
    setup.echoMat2.opacity = 0.012 + eased * 0.12 + flare * 0.3;
    setup.capMat.emissiveIntensity = 0.08 + eased * 0.7 + flare * 0.8;
    setup.capMat.opacity = 0.22 + eased * 0.58 + flare * 0.14;
    setup.tubeMat.opacity = 0.012 + eased * 0.1 + flare * 0.1;
    setup.haloMat.opacity = 0.02 + eased * 0.14 + flare * 0.34;
    setup.frameMat.opacity = 0.05 + eased * 0.85;
    setup.frameEchoMat.opacity = 0.01 + eased * 0.28 + flare * 0.12;
    setup.frameBeamMat.opacity = 0.015 + eased * 0.42;
    setup.beamMat.opacity = 0.02 + eased * 0.66 + flare * 0.3;
    setup.pulseMat.opacity = 0.04 + eased * 0.84;
    setup.gateMat.emissiveIntensity = 0.1 + eased * 0.85 + flare * 1.05;
    setup.gateMat.opacity = 0.22 + eased * 0.62;

    if (haloRef.current) {
      const s = 2.7 + flare * 1.1;
      haloRef.current.scale.set(s, s * 1.15, 1);
    }

    // Dynamic target beam: ghost spring left rim → loss joint right rim.
    const springX = TARGET_ENC_POS.x - 0.16 * drift - 0.12 * flare;
    const start = startRef.current.set(springX - 0.3, TARGET_ENC_POS.y + 0.05, TARGET_ENC_POS.z);
    const endX = GOAL_POS.x - tug.drift * TUG_PULL_DISTANCE + 0.4;
    const end = endRef.current.set(endX, GOAL_POS.y + 0.02, GOAL_POS.z);
    const ctrl = ctrlRef.current.set(
      (start.x + end.x) * 0.5,
      (start.y + end.y) * 0.5 - 0.15,
      0.29,
    );
    const attr = setup.beamGeometry.getAttribute("position") as THREE.BufferAttribute;
    let cursor = 0;
    for (let s = 0; s < BEAM_SEGS; s += 1) {
      quadPoint(start, ctrl, end, s / BEAM_SEGS, tempRef.current);
      attr.setXYZ(cursor, tempRef.current.x, tempRef.current.y, tempRef.current.z);
      cursor += 1;
      quadPoint(start, ctrl, end, (s + 1) / BEAM_SEGS, tempRef.current);
      attr.setXYZ(cursor, tempRef.current.x, tempRef.current.y, tempRef.current.z);
      cursor += 1;
    }
    attr.needsUpdate = true;

    // Stop-gradient gate rides the beam at a fixed fraction.
    const gate = gateRef.current;
    if (gate) {
      quadPoint(start, ctrl, end, STOP_GRAD_T, gate.position);
      const u = STOP_GRAD_T;
      tangentRef.current
        .set(0, 0, 0)
        .addScaledVector(ctrl, 2 * (1 - u))
        .addScaledVector(start, -2 * (1 - u))
        .addScaledVector(end, 2 * u)
        .addScaledVector(ctrl, -2 * u)
        .normalize();
      gate.quaternion.setFromUnitVectors(Z_AXIS, tangentRef.current);
    }

    // Target pulses run from the ghost into the joint; they race during the yank.
    pulseRefs.current.forEach((mesh, index) => {
      if (!mesh) return;
      const visible = eased > 0.04;
      mesh.visible = visible;
      if (!visible) return;
      const t = (time * (0.24 + tug.pull * 0.7) + index / 3) % 1;
      quadPoint(start, ctrl, end, t, mesh.position);
      mesh.scale.setScalar((0.6 + eased * 0.55) * (0.65 + 0.35 * Math.sin(t * Math.PI)));
    });
  });

  return (
    <group>
      {/* Target observation frame (ghosted echo of the filmstrip) */}
      <group
        position={TARGET_FRAME_POS}
        rotation-y={-0.22}
        onClick={(event) => {
          event.stopPropagation();
          onSelect("predict");
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
        }}
      >
        <mesh position={[0, 0, -0.04]} material={setup.backingMat}>
          <boxGeometry args={[TARGET_FRAME_SIZE + 0.1, TARGET_FRAME_SIZE + 0.1, 0.05]} />
        </mesh>
        <mesh position={[0.02, 0.025, -0.025]}>
          <planeGeometry args={[TARGET_FRAME_SIZE * 1.07, TARGET_FRAME_SIZE * 1.07]} />
          <primitive object={setup.frameEchoMat} attach="material" />
        </mesh>
        <mesh position={[0, 0, 0.003]}>
          <planeGeometry args={[TARGET_FRAME_SIZE, TARGET_FRAME_SIZE]} />
          <primitive object={setup.frameMat} attach="material" />
        </mesh>
        <mesh>
          <boxGeometry args={[TARGET_FRAME_SIZE + 0.34, TARGET_FRAME_SIZE + 0.34, 0.26]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>

      {/* Target frame → ghost spring */}
      <lineSegments geometry={setup.frameBeamGeometry} material={setup.frameBeamMat} />

      {/* Ghost target encoder: EMA copy of the context encoder under stop-gradient */}
      <group
        ref={springRef}
        position={TARGET_ENC_POS}
        onClick={(event) => {
          event.stopPropagation();
          onSelect("predict");
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
        }}
      >
        <sprite ref={haloRef} position={[0, 0, -0.12]} scale={[2.7, 3.1, 1]} material={setup.haloMat} />

        {Array.from({ length: TARGET_ENC_LAYERS }).map((_, index) => {
          const t = index / (TARGET_ENC_LAYERS - 1);
          const y = -0.66 + t * 1.32;
          const radius = 0.3 + Math.sin(t * Math.PI) * 0.028;
          return (
            <mesh key={index} position={[0, y, 0]} rotation-x={Math.PI / 2} material={setup.ghostRingMat}>
              <torusGeometry args={[radius, 0.022, 10, 48]} />
            </mesh>
          );
        })}

        {/* Blurred echoes: two offset rings of rings, additive */}
        <group position={[0.07, -0.035, 0.05]} scale={[1.06, 1.01, 1.06]}>
          {Array.from({ length: TARGET_ENC_LAYERS }).map((_, index) => {
            const y = -0.66 + (index / (TARGET_ENC_LAYERS - 1)) * 1.32;
            return (
              <mesh key={index} position={[0, y, 0]} rotation-x={Math.PI / 2} material={setup.echoMat1}>
                <torusGeometry args={[0.3, 0.011, 8, 36]} />
              </mesh>
            );
          })}
        </group>
        <group position={[-0.055, 0.045, -0.06]} scale={[0.95, 1.02, 0.95]}>
          {Array.from({ length: TARGET_ENC_LAYERS }).map((_, index) => {
            const y = -0.66 + (index / (TARGET_ENC_LAYERS - 1)) * 1.32;
            return (
              <mesh key={index} position={[0, y, 0]} rotation-x={Math.PI / 2} material={setup.echoMat2}>
                <torusGeometry args={[0.3, 0.009, 8, 32]} />
              </mesh>
            );
          })}
        </group>

        <mesh material={setup.tubeMat}>
          <cylinderGeometry args={[0.1, 0.1, 1.56, 18, 1, true]} />
        </mesh>
        <mesh position={[0, 0.7, 0]} rotation-x={Math.PI / 2} material={setup.capMat}>
          <torusGeometry args={[0.325, 0.016, 8, 44]} />
        </mesh>
        <mesh position={[0, -0.7, 0]} rotation-x={Math.PI / 2} material={setup.capMat}>
          <torusGeometry args={[0.325, 0.016, 8, 44]} />
        </mesh>
        <mesh position={[0, 0.76, 0]}>
          <sphereGeometry args={[0.055, 16, 16]} />
          <meshBasicMaterial color="#dfe9ff" transparent opacity={0.9} toneMapped={false} />
        </mesh>

        <mesh>
          <sphereGeometry args={[0.62, 10, 10]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>

      {/* Support pole and foot for the ghost spring */}
      <mesh position={[TARGET_ENC_POS.x, 2.02, TARGET_ENC_POS.z]}>
        <cylinderGeometry args={[0.034, 0.04, 4.04, 12]} />
        <meshStandardMaterial color="#0c0e14" roughness={0.42} metalness={0.7} />
      </mesh>
      <mesh position={[TARGET_ENC_POS.x, 0.045, TARGET_ENC_POS.z]}>
        <cylinderGeometry args={[0.26, 0.32, 0.09, 28]} />
        <meshStandardMaterial color="#10131b" roughness={0.45} metalness={0.62} />
      </mesh>
      <mesh position={[TARGET_ENC_POS.x, 4.0, TARGET_ENC_POS.z]}>
        <cylinderGeometry args={[0.15, 0.1, 0.08, 20]} />
        <meshStandardMaterial color="#141a28" roughness={0.45} metalness={0.62} />
      </mesh>

      {/* Target beam → loss joint */}
      <lineSegments geometry={setup.beamGeometry} material={setup.beamMat} />
      {[0, 1, 2].map((index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            pulseRefs.current[index] = mesh;
          }}
          material={setup.pulseMat}
        >
          <sphereGeometry args={[0.046, 10, 10]} />
        </mesh>
      ))}

      {/* Stop-gradient gate on the target beam */}
      <group
        ref={gateRef}
        position={[6.85, 4.88, 0.2]}
        onClick={(event) => {
          event.stopPropagation();
          onSelect("predict");
        }}
      >
        <mesh material={setup.gateMat}>
          <torusGeometry args={[0.14, 0.024, 10, 36]} />
        </mesh>
        <mesh rotation-z={Math.PI / 4} material={setup.gateMat}>
          <boxGeometry args={[0.4, 0.045, 0.045]} />
        </mesh>
      </group>
    </group>
  );
}
