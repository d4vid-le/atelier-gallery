"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { ProbeRef } from "@/content/types";
import {
  COLORS,
  COMPONENTS,
  ENC_LAYERS,
  ENC_RADIUS,
  FRAME_SIZE,
  GHOST_ENC_POS,
  GHOST_TOP,
  STOP_GRAD_T,
  TARGET_FRAME_POS,
  jointPosition,
  jepaSpreadFromLambda,
  tugForChapter,
  type ChapterId,
} from "./layout";
import {
  createRadialTexture,
  smoothstep,
  useDampedNumber,
} from "./helpers";

type GhostSpringProps = {
  chapterId: ChapterId;
  probeRef?: ProbeRef;
  onSelect: (chapter: ChapterId) => void;
};

const BEAM_SEGS = 22;
const Z_AXIS = new THREE.Vector3(0, 0, 1);
const GHOST = new THREE.Color(COLORS.ghost);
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

export function GhostSpring({ chapterId, probeRef, onSelect }: GhostSpringProps) {
  const encoderLevel = useDampedNumber(COMPONENTS[chapterId].ghostEncoder, 4.2);
  const beamLevel = useDampedNumber(COMPONENTS[chapterId].targetBeam, 4.2);
  const stopLevel = useDampedNumber(COMPONENTS[chapterId].stopGrad, 4.2);
  const springRef = useRef<THREE.Group>(null);
  const gateRef = useRef<THREE.Group>(null);
  const haloRef = useRef<THREE.Sprite>(null);
  const pulseRefs = useRef<Array<THREE.Mesh | null>>([]);
  const framePulseRefs = useRef<Array<THREE.Mesh | null>>([]);
  const startRef = useRef(new THREE.Vector3());
  const endRef = useRef(new THREE.Vector3());
  const ctrlRef = useRef(new THREE.Vector3());
  const tempRef = useRef(new THREE.Vector3());
  const tangentRef = useRef(new THREE.Vector3());
  const jointRef = useRef(new THREE.Vector3());
  const dirRef = useRef(new THREE.Vector3());

  const setup = useMemo(() => {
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
    const trackMaterial = new THREE.MeshStandardMaterial({
      color: "#0c0e14",
      roughness: 0.42,
      metalness: 0.7,
    });

    // Target frame → ghost spring curve (static).
    const frameCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(
        TARGET_FRAME_POS.x + FRAME_SIZE * 0.35,
        TARGET_FRAME_POS.y + FRAME_SIZE * 0.52,
        TARGET_FRAME_POS.z - 0.05,
      ),
      new THREE.Vector3(2.35, 2.72, 0.62),
      new THREE.Vector3(GHOST_ENC_POS.x, GHOST_ENC_POS.y - 0.72, GHOST_ENC_POS.z + 0.02),
    );
    const framePositions: number[] = [];
    const framePoints = frameCurve.getPoints(18);
    for (let i = 0; i < framePoints.length - 1; i += 1) {
      framePositions.push(framePoints[i].x, framePoints[i].y, framePoints[i].z);
      framePositions.push(framePoints[i + 1].x, framePoints[i + 1].y, framePoints[i + 1].z);
    }
    const frameBeamGeometry = new THREE.BufferGeometry();
    frameBeamGeometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(framePositions, 3),
    );

    const beamGeometry = new THREE.BufferGeometry();
    beamGeometry.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array(BEAM_SEGS * 2 * 3), 3),
    );

    return {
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
      trackMaterial,
      frameCurve,
      frameBeamGeometry,
      beamGeometry,
    };
  }, []);

  useEffect(() => {
    return () => {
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
      setup.trackMaterial.dispose();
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
    const encoderEased = smoothstep(Math.min(1, Math.max(0, encoderLevel.current)));
    const beamEased = smoothstep(Math.min(1, Math.max(0, beamLevel.current)));
    const stopEased = smoothstep(Math.min(1, Math.max(0, stopLevel.current)));

    const lambdaT = probeRef?.current.lambdaT ?? 0.5;
    const spreadNow = chapterId === "balance" ? jepaSpreadFromLambda(lambdaT) : 1;
    const tug = tugForChapter(chapterId, time, chapterId === "balance" ? spreadNow : undefined);
    const drift = Math.max(0, tug.drift);
    const flare = tug.flare;

    // The ghost stretches, leans toward the joint and flares as it yanks the target back.
    const spring = springRef.current;
    if (spring) {
      const stretch = 1 + 0.05 * drift + 0.09 * flare;
      const squeeze = 1 - 0.04 * drift - 0.03 * flare;
      spring.scale.set(squeeze, stretch, squeeze);
      spring.position.x = GHOST_ENC_POS.x - 0.14 * drift - 0.12 * flare;
      spring.rotation.z = 0.045 * drift + 0.085 * flare;
    }

    setup.ghostRingMat.color.lerpColors(GHOST_DIM, GHOST, encoderEased);
    setup.ghostRingMat.emissiveIntensity = 0.12 + encoderEased * 0.78 + flare * 1.35;
    setup.ghostRingMat.opacity = 0.18 + encoderEased * 0.48 + flare * 0.24;
    setup.echoMat1.opacity = 0.02 + encoderEased * 0.2 + flare * 0.42;
    setup.echoMat2.opacity = 0.012 + encoderEased * 0.12 + flare * 0.3;
    setup.capMat.emissiveIntensity = 0.08 + encoderEased * 0.7 + flare * 0.8;
    setup.capMat.opacity = 0.22 + encoderEased * 0.58 + flare * 0.14;
    setup.tubeMat.opacity = 0.012 + encoderEased * 0.1 + flare * 0.1;
    setup.haloMat.opacity = 0.02 + encoderEased * 0.14 + flare * 0.34;
    setup.frameBeamMat.opacity = 0.015 + encoderEased * 0.45;
    setup.beamMat.opacity = 0.02 + beamEased * 0.68 + flare * 0.3;
    setup.pulseMat.opacity = 0.04 + beamEased * 0.84;
    setup.gateMat.emissiveIntensity = 0.1 + stopEased * 0.85 + flare * 1.05;
    setup.gateMat.opacity = 0.22 + stopEased * 0.62;

    if (haloRef.current) {
      const s = 2.8 + flare * 1.2;
      haloRef.current.scale.set(s, s * 1.15, 1);
    }

    // Dynamic target beam: ghost top → joint diamond's right rim.
    const springX = GHOST_ENC_POS.x - 0.14 * drift - 0.12 * flare;
    const start = startRef.current.set(springX - 0.3, GHOST_TOP.y - 0.04, GHOST_TOP.z);
    const joint = jointPosition(tug.drift, jointRef.current);
    const dir = dirRef.current.copy(start).sub(joint).normalize();
    const end = endRef.current.copy(joint).addScaledVector(dir, 0.44);
    const ctrl = ctrlRef.current
      .copy(start)
      .add(end)
      .multiplyScalar(0.5);
    ctrl.y += 0.24 * (1 - 0.55 * Math.min(1, drift));
    ctrl.z += 0.06;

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

    // Stop-gradient gate rides the target beam.
    const gate = gateRef.current;
    if (gate) {
      const u = STOP_GRAD_T;
      quadPoint(start, ctrl, end, u, gate.position);
      tangentRef.current
        .set(0, 0, 0)
        .addScaledVector(ctrl, 2 * (1 - u))
        .addScaledVector(start, -2 * (1 - u))
        .addScaledVector(end, 2 * u)
        .addScaledVector(ctrl, -2 * u)
        .normalize();
      gate.quaternion.setFromUnitVectors(Z_AXIS, tangentRef.current);
    }

    // Pulses travel target frame → ghost spring.
    framePulseRefs.current.forEach((mesh, index) => {
      if (!mesh) return;
      const visible = encoderEased > 0.04;
      mesh.visible = visible;
      if (!visible) return;
      const t = (time * 0.33 + index * 0.5) % 1;
      setup.frameCurve.getPoint(t, tempRef.current);
      mesh.position.copy(tempRef.current);
      mesh.scale.setScalar(0.6 + encoderEased * 0.5);
    });

    // Target pulses run ghost → joint; they race into the diamond during the yank.
    pulseRefs.current.forEach((mesh, index) => {
      if (!mesh) return;
      const visible = beamEased > 0.04;
      mesh.visible = visible;
      if (!visible) return;
      const t = (time * (0.24 + tug.pull * 0.7) + index / 3) % 1;
      quadPoint(start, ctrl, end, t, mesh.position);
      mesh.scale.setScalar((0.6 + beamEased * 0.55) * (0.65 + 0.35 * Math.sin(t * Math.PI)));
    });
  });

  return (
    <group>
      {/* Target frame → ghost spring */}
      <lineSegments geometry={setup.frameBeamGeometry} material={setup.frameBeamMat} />
      {[0, 1].map((index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            framePulseRefs.current[index] = mesh;
          }}
          material={setup.pulseMat}
        >
          <sphereGeometry args={[0.046, 10, 10]} />
        </mesh>
      ))}

      {/* Ghost target encoder: EMA copy of the context encoder under stop-gradient */}
      <group
        ref={springRef}
        position={GHOST_ENC_POS}
        onClick={(event) => {
          event.stopPropagation();
          onSelect("target");
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
        }}
      >
        <sprite ref={haloRef} position={[0, 0, -0.12]} scale={[2.8, 3.3, 1]} material={setup.haloMat} />

        {Array.from({ length: ENC_LAYERS }).map((_, index) => {
          const t = index / (ENC_LAYERS - 1);
          const y = -0.66 + t * 1.32;
          const radius = ENC_RADIUS + Math.sin(t * Math.PI) * 0.028;
          return (
            <mesh key={index} position={[0, y, 0]} rotation-x={Math.PI / 2} material={setup.ghostRingMat}>
              <torusGeometry args={[radius, 0.022, 10, 46]} />
            </mesh>
          );
        })}

        {/* Blurred echoes */}
        <group position={[0.07, -0.035, 0.05]} scale={[1.06, 1.01, 1.06]}>
          {Array.from({ length: ENC_LAYERS }).map((_, index) => {
            const y = -0.66 + (index / (ENC_LAYERS - 1)) * 1.32;
            return (
              <mesh key={index} position={[0, y, 0]} rotation-x={Math.PI / 2} material={setup.echoMat1}>
                <torusGeometry args={[ENC_RADIUS, 0.011, 8, 34]} />
              </mesh>
            );
          })}
        </group>
        <group position={[-0.055, 0.045, -0.06]} scale={[0.95, 1.02, 0.95]}>
          {Array.from({ length: ENC_LAYERS }).map((_, index) => {
            const y = -0.66 + (index / (ENC_LAYERS - 1)) * 1.32;
            return (
              <mesh key={index} position={[0, y, 0]} rotation-x={Math.PI / 2} material={setup.echoMat2}>
                <torusGeometry args={[ENC_RADIUS, 0.009, 8, 30]} />
              </mesh>
            );
          })}
        </group>

        <mesh material={setup.tubeMat}>
          <cylinderGeometry args={[0.1, 0.1, 1.56, 18, 1, true]} />
        </mesh>
        <mesh position={[0, 0.7, 0]} rotation-x={Math.PI / 2} material={setup.capMat}>
          <torusGeometry args={[ENC_RADIUS + 0.02, 0.016, 8, 42]} />
        </mesh>
        <mesh position={[0, -0.7, 0]} rotation-x={Math.PI / 2} material={setup.capMat}>
          <torusGeometry args={[ENC_RADIUS + 0.02, 0.016, 8, 42]} />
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

      {/* Its own pole and foot */}
      <mesh position={[GHOST_ENC_POS.x, 1.86, GHOST_ENC_POS.z]} material={setup.trackMaterial}>
        <cylinderGeometry args={[0.034, 0.04, 3.72, 12]} />
      </mesh>
      <mesh position={[GHOST_ENC_POS.x, 0.045, GHOST_ENC_POS.z]} material={setup.trackMaterial}>
        <cylinderGeometry args={[0.26, 0.32, 0.09, 28]} />
      </mesh>
      <mesh position={[GHOST_ENC_POS.x, 3.72, GHOST_ENC_POS.z]} material={setup.trackMaterial}>
        <cylinderGeometry args={[0.15, 0.1, 0.08, 20]} />
      </mesh>

      {/* Target beam → the joint */}
      <lineSegments geometry={setup.beamGeometry} material={setup.beamMat} />
      {[0, 1, 2].map((index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            pulseRefs.current[index] = mesh;
          }}
          material={setup.pulseMat}
        >
          <sphereGeometry args={[0.05, 10, 10]} />
        </mesh>
      ))}

      {/* Stop-gradient gate */}
      <group
        ref={gateRef}
        position={[1.75, 6.15, 0.2]}
        onClick={(event) => {
          event.stopPropagation();
          onSelect("target");
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
        }}
      >
        <mesh material={setup.gateMat}>
          <torusGeometry args={[0.15, 0.026, 10, 36]} />
        </mesh>
        <mesh rotation-z={Math.PI / 4} material={setup.gateMat}>
          <boxGeometry args={[0.44, 0.05, 0.05]} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.3, 8, 8]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>
    </group>
  );
}
