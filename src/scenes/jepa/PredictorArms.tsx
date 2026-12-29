"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { ProbeRef } from "@/content/types";
import {
  COLORS,
  COMPONENTS,
  CTX_TOP,
  JOINT_POS,
  PRED_POS,
  PRED_RADII,
  PRED_TANGENT,
  jointPosition,
  jepaSpreadFromLambda,
  tugForChapter,
  type ChapterId,
} from "./layout";
import { createRadialTexture, smoothstep, useDampedNumber } from "./helpers";

type PredictorArmsProps = {
  chapterId: ChapterId;
  probeRef?: ProbeRef;
  onSelect: (chapter: ChapterId) => void;
};

const X_AXIS = new THREE.Vector3(1, 0, 0);
const BEAM_SEGS = 22;
const HEADS = 16;
const VIOLET = new THREE.Color(COLORS.loop);
const VIOLET_DIM = new THREE.Color("#221c43");
const CRYSTAL_BASE = new THREE.Color("#fff5df");
const CRYSTAL_DIM = new THREE.Color("#33262d");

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

export function PredictorArms({ chapterId, probeRef, onSelect }: PredictorArmsProps) {
  const predLevel = useDampedNumber(COMPONENTS[chapterId].predictor, 4.2);
  const jointLevel = useDampedNumber(COMPONENTS[chapterId].joint, 4.2);
  const jointAssemblyRef = useRef<THREE.Group>(null);
  const jointSpinRef = useRef<THREE.Group>(null);
  const pulseRefs = useRef<Array<THREE.Mesh | null>>([]);
  const startRef = useRef(new THREE.Vector3());
  const endRef = useRef(new THREE.Vector3());
  const ctrlRef = useRef(new THREE.Vector3());
  const tempRef = useRef(new THREE.Vector3());
  const jointRef = useRef(new THREE.Vector3());
  const dirRef = useRef(new THREE.Vector3());

  const setup = useMemo(() => {
    const ringMaterials = PRED_RADII.map(
      (_, index) =>
        new THREE.MeshStandardMaterial({
          color: VIOLET,
          emissive: "#7a68ff",
          emissiveIntensity: 0.7,
          roughness: 0.28,
          metalness: 0.56,
          transparent: true,
          opacity: 0.92 - index * 0.035,
        }),
    );
    const headMaterial = new THREE.MeshBasicMaterial({
      color: "#e6dfff",
      transparent: true,
      opacity: 0.75,
      toneMapped: false,
    });
    const beamMaterial = new THREE.LineBasicMaterial({
      color: "#b9adff",
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const pulseMaterial = new THREE.MeshBasicMaterial({
      color: "#efeaff",
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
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
    const rimMaterial = new THREE.MeshBasicMaterial({
      color: COLORS.indexer,
      transparent: true,
      opacity: 0.8,
      toneMapped: false,
    });
    const rimSoftMaterial = new THREE.MeshBasicMaterial({
      color: "#ffcfc4",
      transparent: true,
      opacity: 0.5,
      toneMapped: false,
    });
    const haloTexture = createRadialTexture(
      "rgba(255, 226, 230, 0.85)",
      "rgba(255, 140, 150, 0.28)",
      "rgba(170, 150, 255, 0.08)",
    );
    const haloMaterial = new THREE.SpriteMaterial({
      map: haloTexture,
      color: "#ffb4b8",
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const predHaloTexture = createRadialTexture(
      "rgba(220, 212, 255, 0.75)",
      "rgba(130, 110, 255, 0.22)",
      "rgba(0,0,0,0)",
    );
    const predHaloMaterial = new THREE.SpriteMaterial({
      map: predHaloTexture,
      color: "#a79bff",
      transparent: true,
      opacity: 0.18,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const shaftMaterial = new THREE.MeshBasicMaterial({
      color: "#ffb4a8",
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const beamGeometry = new THREE.BufferGeometry();
    beamGeometry.setAttribute(
      "position",
      new THREE.BufferAttribute(new Float32Array(BEAM_SEGS * 2 * 3), 3),
    );
    const predQuat = new THREE.Quaternion().setFromUnitVectors(
      X_AXIS,
      PRED_TANGENT.clone().normalize(),
    );

    return {
      ringMaterials,
      headMaterial,
      beamMaterial,
      pulseMaterial,
      crystalMaterial,
      rimMaterial,
      rimSoftMaterial,
      haloTexture,
      haloMaterial,
      predHaloTexture,
      predHaloMaterial,
      shaftMaterial,
      beamGeometry,
      predQuat,
    };
  }, []);

  useEffect(() => {
    return () => {
      setup.ringMaterials.forEach((material) => material.dispose());
      setup.headMaterial.dispose();
      setup.beamMaterial.dispose();
      setup.pulseMaterial.dispose();
      setup.crystalMaterial.dispose();
      setup.rimMaterial.dispose();
      setup.rimSoftMaterial.dispose();
      setup.haloTexture.dispose();
      setup.haloMaterial.dispose();
      setup.predHaloTexture.dispose();
      setup.predHaloMaterial.dispose();
      setup.shaftMaterial.dispose();
      setup.beamGeometry.dispose();
    };
  }, [setup]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "";
    };
  }, []);

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    const predEased = smoothstep(Math.min(1, Math.max(0, predLevel.current)));
    const jointEased = smoothstep(Math.min(1, Math.max(0, jointLevel.current)));

    const lambdaT = probeRef?.current.lambdaT ?? 0.5;
    const spreadNow = chapterId === "balance" ? jepaSpreadFromLambda(lambdaT) : 1;
    const tug = tugForChapter(chapterId, time, chapterId === "balance" ? spreadNow : undefined);
    const driftNorm = Math.min(1, Math.max(0, tug.drift));

    setup.ringMaterials.forEach((material, index) => {
      const shimmer = 0.5 + 0.5 * Math.sin(time * 1.7 - index * 0.6);
      material.emissiveIntensity = 0.05 + predEased * (0.66 + shimmer * 0.5);
      material.color.lerpColors(VIOLET_DIM, VIOLET, predEased);
    });
    setup.headMaterial.opacity = 0.06 + predEased * 0.86;
    setup.beamMaterial.opacity = 0.02 + predEased * 0.74;
    setup.pulseMaterial.opacity = 0.04 + predEased * 0.86;
    setup.predHaloMaterial.opacity = 0.02 + predEased * 0.18;
    setup.crystalMaterial.color.lerpColors(CRYSTAL_DIM, CRYSTAL_BASE, jointEased);
    setup.crystalMaterial.emissiveIntensity = 0.08 + jointEased * 0.88;
    setup.rimMaterial.opacity = 0.06 + jointEased * 0.84;
    setup.rimSoftMaterial.opacity = 0.04 + jointEased * 0.52;
    setup.haloMaterial.opacity = 0.015 + jointEased * 0.2 + tug.flare * 0.08;
    setup.shaftMaterial.opacity = 0.025 + jointEased * 0.22;

    // Dynamic prediction beam: context encoder top → diamond's left rim.
    const start = startRef.current.copy(CTX_TOP);
    const joint = jointPosition(tug.drift, jointRef.current);
    const dir = dirRef.current.copy(start).sub(joint).normalize();
    const end = endRef.current.copy(joint).addScaledVector(dir, 0.44);
    const ctrl = ctrlRef.current.copy(start).add(end).multiplyScalar(0.5);
    ctrl.x += 0.05;
    ctrl.y += 0.25 * (1 - 0.55 * driftNorm);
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

    if (jointAssemblyRef.current) {
      jointAssemblyRef.current.position.copy(joint);
    }
    if (jointSpinRef.current) {
      jointSpinRef.current.rotation.y += delta * (0.18 + jointEased * 0.42);
      jointSpinRef.current.position.y = Math.sin(time * 0.9) * 0.04 * (0.3 + jointEased);
    }

    pulseRefs.current.forEach((mesh, index) => {
      if (!mesh) return;
      const visible = predEased > 0.04;
      mesh.visible = visible;
      if (!visible) return;
      const t = (time * 0.32 + index * 0.5) % 1;
      quadPoint(start, ctrl, end, t, mesh.position);
      mesh.scale.setScalar((0.6 + predEased * 0.55) * (0.65 + 0.35 * Math.sin(t * Math.PI)));
    });
  });

  return (
    <group>
      {/* Predictor gimbal riding the end of the context branch */}
      <group
        position={PRED_POS}
        quaternion={setup.predQuat}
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
        <sprite position={[-0.1, 0, -0.15]} scale={[3.0, 3.0, 1]} material={setup.predHaloMaterial} />
        {PRED_RADII.map((radius, index) => {
          const x = (index - 2.5) * 0.13;
          return (
            <group key={index} position={[x, 0, 0]}>
              <mesh rotation-y={Math.PI / 2} material={setup.ringMaterials[index]}>
                <torusGeometry args={[radius, index === 0 ? 0.03 : 0.024, 12, 64]} />
              </mesh>
              {index === 0
                ? Array.from({ length: HEADS }).map((_, head) => {
                    const angle = (head / HEADS) * Math.PI * 2;
                    return (
                      <mesh
                        key={head}
                        position={[0, Math.sin(angle) * radius, Math.cos(angle) * radius]}
                        material={setup.headMaterial}
                      >
                        <sphereGeometry args={[0.034, 8, 8]} />
                      </mesh>
                    );
                  })
                : null}
            </group>
          );
        })}
        <mesh>
          <sphereGeometry args={[0.78, 10, 10]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>

      {/* Prediction beam → the joint */}
      <lineSegments geometry={setup.beamGeometry} material={setup.beamMaterial} />
      {[0, 1].map((index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            pulseRefs.current[index] = mesh;
          }}
          material={setup.pulseMaterial}
        >
          <sphereGeometry args={[0.048, 10, 10]} />
        </mesh>
      ))}

      {/* Loss joint: the diamond where prediction meets target, floating in the lens */}
      <group ref={jointAssemblyRef} position={JOINT_POS}>
        <group
          ref={jointSpinRef}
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
          <sprite scale={[2.5, 2.5, 1]} material={setup.haloMaterial} />
          <mesh scale={[0.36, 0.62, 0.36]} material={setup.crystalMaterial}>
            <octahedronGeometry args={[1, 0]} />
          </mesh>
          <mesh rotation-x={Math.PI / 2} material={setup.rimMaterial}>
            <torusGeometry args={[0.48, 0.013, 8, 48]} />
          </mesh>
          <mesh rotation-y={Math.PI / 2} rotation-z={0.5} material={setup.rimMaterial}>
            <torusGeometry args={[0.62, 0.008, 8, 56]} />
          </mesh>
          <mesh rotation-x={Math.PI / 2} material={setup.rimSoftMaterial}>
            <torusGeometry args={[0.78, 0.006, 8, 64]} />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.74, 10, 10]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
          </mesh>
        </group>
      </group>

      {/* Plumb line from the floor to under the lens */}
      <mesh position={[JOINT_POS.x, 2.5, JOINT_POS.z]} material={setup.shaftMaterial}>
        <cylinderGeometry args={[0.018, 0.036, 4.9, 10, 1, true]} />
      </mesh>
      <mesh position={[JOINT_POS.x, 0.014, JOINT_POS.z]} rotation-x={Math.PI / 2} material={setup.rimMaterial}>
        <torusGeometry args={[1.6, 0.012, 8, 72]} />
      </mesh>
      <mesh position={[JOINT_POS.x, 0.012, JOINT_POS.z]} rotation-x={Math.PI / 2} material={setup.rimSoftMaterial}>
        <torusGeometry args={[2.05, 0.007, 8, 80]} />
      </mesh>
    </group>
  );
}
