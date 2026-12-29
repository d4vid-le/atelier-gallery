"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { ProbeRef } from "@/content/types";
import {
  COLORS,
  COMPONENTS,
  GOAL_POS,
  PLAN_BEAM,
  PLAN_BEAM_C1,
  PLAN_BEAM_C2,
  PLAN_ORIGIN,
  PLAN_THREADS,
  TUG_PULL_DISTANCE,
  sigregSpread,
  tugForChapter,
  type ChapterId,
} from "./layout";
import {
  createRadialTexture,
  seededRandom,
  smoothstep,
  useDampedNumber,
} from "./helpers";

type PlanningProps = {
  chapterId: ChapterId;
  probeRef?: ProbeRef;
  onSelect: (chapter: ChapterId) => void;
};

const FAN_SEGMENTS = 16;
const ORB_TS = [0.2, 0.4, 0.6, 0.8];
const PINK = new THREE.Color(COLORS.speculation);
const PINK_DIM = new THREE.Color("#3a1c2b");
const CRYSTAL_BASE = new THREE.Color("#fff5df");
const CRYSTAL_DIM = new THREE.Color("#33262d");

export function Planning({ chapterId, probeRef, onSelect }: PlanningProps) {
  const planLevel = useDampedNumber(COMPONENTS[chapterId].plan, 4.2);
  const goalLevel = useDampedNumber(COMPONENTS[chapterId].goal, 4.2);
  const pulseRefs = useRef<Array<THREE.Mesh | null>>([]);
  const orbRefs = useRef<Array<THREE.Mesh | null>>([]);
  const goalRef = useRef<THREE.Group>(null);
  const goalAssemblyRef = useRef<THREE.Group>(null);
  const convergenceRef = useRef(0.6);
  const lastConvergenceRef = useRef(-1);
  const pulseVec = useMemo(() => new THREE.Vector3(), []);

  const setup = useMemo(() => {
    const random = seededRandom(4242);
    const threads = Array.from({ length: PLAN_THREADS }, () => ({
      oy1: random() * 2 - 1,
      oy2: random() * 2 - 1,
      oz: random() * 2 - 1,
    }));

    const fanGeometry = new THREE.BufferGeometry();
    const fanPositions = new Float32Array(PLAN_THREADS * FAN_SEGMENTS * 2 * 3);
    fanGeometry.setAttribute("position", new THREE.BufferAttribute(fanPositions, 3));
    const fanMaterial = new THREE.LineBasicMaterial({
      color: COLORS.speculation,
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });

    const beamGeometry = new THREE.TubeGeometry(PLAN_BEAM, 64, 0.026, 8, false);
    const beamGlowGeometry = new THREE.TubeGeometry(PLAN_BEAM, 48, 0.075, 8, false);
    const beamMaterial = new THREE.MeshStandardMaterial({
      color: PINK,
      emissive: "#ff7fae",
      emissiveIntensity: 1.0,
      roughness: 0.26,
      metalness: 0.5,
    });
    const beamGlowMaterial = new THREE.MeshBasicMaterial({
      color: "#ff7fae",
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const pulseMaterial = new THREE.MeshBasicMaterial({
      color: "#ffe3ee",
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const orbMaterial = new THREE.MeshBasicMaterial({
      color: "#ffd3e3",
      transparent: true,
      opacity: 0.9,
      toneMapped: false,
    });
    const crystalMaterial = new THREE.MeshStandardMaterial({
      color: CRYSTAL_BASE,
      emissive: "#ffc2d8",
      emissiveIntensity: 0.8,
      roughness: 0.2,
      metalness: 0.38,
      flatShading: true,
    });
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: COLORS.speculation,
      transparent: true,
      opacity: 0.8,
      toneMapped: false,
    });
    const shaftMaterial = new THREE.MeshBasicMaterial({
      color: COLORS.speculation,
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const haloTexture = createRadialTexture(
      "rgba(255, 225, 238, 0.9)",
      "rgba(255, 140, 182, 0.3)",
      "rgba(0,0,0,0)",
    );
    const haloMaterial = new THREE.SpriteMaterial({
      map: haloTexture,
      color: "#ff9dbf",
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });

    const cubic = new THREE.CubicBezierCurve3(
      PLAN_ORIGIN.clone(),
      PLAN_BEAM_C1.clone(),
      PLAN_BEAM_C2.clone(),
      GOAL_POS.clone(),
    );
    const temp = new THREE.Vector3();
    const orbPositions = ORB_TS.map((t) => PLAN_BEAM.getPointAt(t));

    const updateFan = (p: number) => {
      const w = 1 - p;
      const attr = fanGeometry.getAttribute("position") as THREE.BufferAttribute;
      let cursor = 0;
      for (let i = 0; i < PLAN_THREADS; i += 1) {
        const { oy1, oy2, oz } = threads[i];
        cubic.v0.copy(PLAN_ORIGIN);
        cubic.v1.set(
          PLAN_BEAM_C1.x - 0.22 * oz * w,
          PLAN_BEAM_C1.y + 0.58 * oy2 * w,
          PLAN_BEAM_C1.z + 0.56 * oz * w,
        );
        cubic.v2.set(
          PLAN_BEAM_C2.x + 0.16 * oz * w,
          PLAN_BEAM_C2.y + 0.42 * oy1 * w,
          PLAN_BEAM_C2.z + 0.5 * oz * w,
        );
        cubic.v3.set(
          GOAL_POS.x + 0.25 * oz * w,
          GOAL_POS.y + 1.0 * oy1 * w,
          GOAL_POS.z + 0.9 * oz * w,
        );
        for (let s = 0; s < FAN_SEGMENTS; s += 1) {
          cubic.getPoint(s / FAN_SEGMENTS, temp);
          attr.setXYZ(cursor, temp.x, temp.y, temp.z);
          cursor += 1;
          cubic.getPoint((s + 1) / FAN_SEGMENTS, temp);
          attr.setXYZ(cursor, temp.x, temp.y, temp.z);
          cursor += 1;
        }
      }
      attr.needsUpdate = true;
    };

    updateFan(0.6);

    return {
      fanGeometry,
      fanMaterial,
      updateFan,
      beamGeometry,
      beamGlowGeometry,
      beamMaterial,
      beamGlowMaterial,
      pulseMaterial,
      orbMaterial,
      crystalMaterial,
      ringMaterial,
      shaftMaterial,
      haloTexture,
      haloMaterial,
      orbPositions,
    };
  }, []);

  useEffect(() => {
    return () => {
      setup.fanGeometry.dispose();
      setup.fanMaterial.dispose();
      setup.beamGeometry.dispose();
      setup.beamGlowGeometry.dispose();
      setup.beamMaterial.dispose();
      setup.beamGlowMaterial.dispose();
      setup.pulseMaterial.dispose();
      setup.orbMaterial.dispose();
      setup.crystalMaterial.dispose();
      setup.ringMaterial.dispose();
      setup.shaftMaterial.dispose();
      setup.haloTexture.dispose();
      setup.haloMaterial.dispose();
    };
  }, [setup]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "";
    };
  }, []);

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    const planValue = planLevel.current;
    const goalValue = goalLevel.current;
    const easedPlan = smoothstep(Math.min(1, Math.max(0, planValue)));
    const easedGoal = smoothstep(Math.min(1, Math.max(0, goalValue)));

    const cemT = probeRef ? probeRef.current.cemT : 1;
    const targetConvergence = chapterId === "plan" ? cemT : 0.16 + cemT * 0.42;
    convergenceRef.current = THREE.MathUtils.damp(
      convergenceRef.current,
      targetConvergence,
      4.5,
      delta,
    );
    const convergence = convergenceRef.current;
    if (Math.abs(convergence - lastConvergenceRef.current) > 0.0012) {
      lastConvergenceRef.current = convergence;
      setup.updateFan(convergence);
    }

    const spreadNow = probeRef ? sigregSpread(probeRef.current.sigregT) : 1;
    const tug = tugForChapter(chapterId, time, chapterId === "sigreg" ? spreadNow : undefined);
    const driftNorm = Math.min(1, Math.max(0, tug.drift));
    const dimBeam = 1 - 0.72 * driftNorm;

    setup.fanMaterial.opacity = (0.015 + easedPlan * 0.52) * dimBeam;
    setup.beamMaterial.color.lerpColors(PINK_DIM, PINK, easedPlan);
    setup.beamMaterial.emissiveIntensity = (0.06 + easedPlan * 1.3) * dimBeam;
    setup.beamGlowMaterial.opacity = (0.01 + easedPlan * 0.13) * dimBeam;
    setup.pulseMaterial.opacity = (0.04 + easedPlan * 0.9) * dimBeam;
    setup.orbMaterial.opacity = (0.04 + easedPlan * 0.9) * dimBeam;

    setup.crystalMaterial.color.lerpColors(CRYSTAL_DIM, CRYSTAL_BASE, easedGoal);
    setup.crystalMaterial.emissiveIntensity = 0.08 + easedGoal * 0.82;
    setup.ringMaterial.opacity = 0.08 + easedGoal * 0.82;
    setup.shaftMaterial.opacity = 0.025 + easedGoal * 0.42;
    setup.haloMaterial.opacity = 0.015 + easedGoal * 0.17;

    if (goalAssemblyRef.current) {
      goalAssemblyRef.current.position.x = -tug.drift * TUG_PULL_DISTANCE;
    }
    if (goalRef.current) {
      goalRef.current.position.y = GOAL_POS.y + Math.sin(time * 0.9) * 0.04 * (0.3 + easedGoal);
      goalRef.current.rotation.y += delta * (0.16 + easedGoal * 0.4);
    }
    orbRefs.current.forEach((orb, index) => {
      if (!orb) return;
      const pulse = 1 + Math.sin(time * 3 + index * 1.4) * 0.12;
      orb.scale.setScalar((0.7 + easedPlan * 0.5) * pulse);
    });
    pulseRefs.current.forEach((mesh, index) => {
      if (!mesh) return;
      const visible = easedPlan > 0.04;
      mesh.visible = visible;
      if (!visible) return;
      const t = (time * 0.24 + index * 0.5) % 1;
      PLAN_BEAM.getPointAt(t, pulseVec);
      mesh.position.copy(pulseVec);
      const edge = Math.sin(t * Math.PI);
      mesh.scale.setScalar((0.7 + easedPlan * 0.6) * (0.6 + 0.4 * edge));
    });
  });

  return (
    <group>
      {/* Candidate plans sampled by CEM (36 representative threads) */}
      <lineSegments geometry={setup.fanGeometry} material={setup.fanMaterial} />

      {/* Chosen plan: z_g-directed beam from the predictor exit */}
      <mesh
        geometry={setup.beamGeometry}
        material={setup.beamMaterial}
        onClick={(event) => {
          event.stopPropagation();
          onSelect("plan");
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
        }}
      />
      <mesh geometry={setup.beamGlowGeometry} material={setup.beamGlowMaterial} />

      {[0, 1].map((index) => (
        <mesh
          key={`pulse-${index}`}
          ref={(mesh) => {
            pulseRefs.current[index] = mesh;
          }}
          material={setup.pulseMaterial}
        >
          <sphereGeometry args={[0.062, 12, 12]} />
        </mesh>
      ))}

      {/* Imagined latents along the horizon: ẑ₁ … ẑ₄, with the goal as ẑ₅ */}
      {setup.orbPositions.map((pos, index) => (
        <mesh
          key={`orb-${index}`}
          ref={(mesh) => {
            orbRefs.current[index] = mesh;
          }}
          position={pos}
          material={setup.orbMaterial}
        >
          <sphereGeometry args={[0.07 - index * 0.006, 14, 14]} />
        </mesh>
      ))}

      {/* Goal assembly: loss joint crystal, light shaft and cradle — slides during the collapse tug */}
      <group ref={goalAssemblyRef}>
        <group
          ref={goalRef}
          position={GOAL_POS}
          onClick={(event) => {
            event.stopPropagation();
            onSelect("plan");
          }}
          onPointerOver={(event) => {
            event.stopPropagation();
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            document.body.style.cursor = "";
          }}
        >
          <sprite scale={[2.5, 2.5, 1]} material={setup.haloMaterial} />
          <mesh scale={[0.36, 0.62, 0.36]} material={setup.crystalMaterial}>
            <octahedronGeometry args={[1, 0]} />
          </mesh>
          <mesh rotation-x={Math.PI / 2} material={setup.ringMaterial}>
            <torusGeometry args={[0.48, 0.013, 8, 48]} />
          </mesh>
          <mesh rotation-y={Math.PI / 2} rotation-z={0.5} material={setup.ringMaterial}>
            <torusGeometry args={[0.62, 0.008, 8, 56]} />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.72, 10, 10]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
          </mesh>
        </group>

        {/* Light shaft and cradle rings under the joint */}
        <mesh position={[GOAL_POS.x, 2.2, GOAL_POS.z]} material={setup.shaftMaterial}>
          <cylinderGeometry args={[0.022, 0.045, 4.36, 10, 1, true]} />
        </mesh>
        <mesh position={[GOAL_POS.x, 0.014, GOAL_POS.z]} rotation-x={Math.PI / 2} material={setup.ringMaterial}>
          <torusGeometry args={[0.56, 0.012, 8, 56]} />
        </mesh>
        <mesh position={[GOAL_POS.x, 0.012, GOAL_POS.z]} rotation-x={Math.PI / 2} material={setup.ringMaterial}>
          <torusGeometry args={[0.34, 0.008, 8, 40]} />
        </mesh>
      </group>
    </group>
  );
}
