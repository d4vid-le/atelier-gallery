"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  COLORS,
  COMPONENTS,
  LATENT_POS,
  PLAN_ORIGIN,
  PREDICTOR_LAYERS,
  PREDICTOR_RADII,
  PREDICTOR_STEP,
  PREDICTOR_X0,
  PREDICTOR_Y,
  PREDICTOR_Z,
  type ChapterId,
} from "./layout";
import { createRadialTexture, smoothstep, useDampedNumber } from "./helpers";

type PredictorProps = {
  chapterId: ChapterId;
  onSelect: (chapter: ChapterId) => void;
};

const PREDICTOR_HEAD_X = PREDICTOR_X0 + PREDICTOR_STEP * 2.5;
const HEADS = 16;

export function Predictor({ chapterId, onSelect }: PredictorProps) {
  const level = useDampedNumber(COMPONENTS[chapterId].predictor, 4.2);
  const pulseRefs = useRef<Array<THREE.Mesh | null>>([]);
  const latentRef = useRef<THREE.Group>(null);
  const gateSpinRef = useRef<THREE.Group>(null);
  const pulseVec = useMemo(() => new THREE.Vector3(), []);

  const setup = useMemo(() => {
    const ringBase = new THREE.Color(COLORS.loop);
    const ringDim = new THREE.Color("#221c43");
    const ringMaterials = PREDICTOR_RADII.map(
      (_, index) =>
        new THREE.MeshStandardMaterial({
          color: ringBase,
          emissive: "#7a68ff",
          emissiveIntensity: 0.6,
          roughness: 0.28,
          metalness: 0.56,
          transparent: true,
          opacity: 0.92 - index * 0.04,
        }),
    );
    const headMaterial = new THREE.MeshBasicMaterial({
      color: "#e6dfff",
      transparent: true,
      opacity: 0.7,
      toneMapped: false,
    });
    const actionMaterial = new THREE.MeshStandardMaterial({
      color: "#d9d4c8",
      emissive: "#8c7bff",
      emissiveIntensity: 0.3,
      roughness: 0.32,
      metalness: 0.55,
    });
    const actionLineMaterial = new THREE.LineBasicMaterial({
      color: "#e3dccd",
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const beamMaterial = new THREE.LineBasicMaterial({
      color: "#b9adff",
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const pulseMaterial = new THREE.MeshBasicMaterial({
      color: "#efeaff",
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const latentMaterial = new THREE.MeshBasicMaterial({
      color: "#fff7e6",
      transparent: true,
      opacity: 0.9,
      toneMapped: false,
    });
    const latentRingMaterial = new THREE.MeshBasicMaterial({
      color: "#cfc8ff",
      transparent: true,
      opacity: 0.85,
      toneMapped: false,
    });
    const haloTexture = createRadialTexture(
      "rgba(255,255,255,0.9)",
      "rgba(170,150,255,0.36)",
      "rgba(0,0,0,0)",
    );
    const haloMaterial = new THREE.SpriteMaterial({
      map: haloTexture,
      color: "#a79bff",
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const latentHaloMaterial = haloMaterial.clone();
    latentHaloMaterial.color.set("#ffe9c9");

    // Action bus under the rings (one AdaLN tap per layer).
    const busY = PREDICTOR_RADII.map(
      (radius, index) => PREDICTOR_Y - radius - 0.17 + (index === 0 ? 0.02 : 0),
    );
    const busPositions: number[] = [];
    for (let i = 0; i < PREDICTOR_LAYERS - 1; i += 1) {
      const x0 = PREDICTOR_X0 + i * PREDICTOR_STEP;
      const x1 = PREDICTOR_X0 + (i + 1) * PREDICTOR_STEP;
      busPositions.push(x0, busY[i], PREDICTOR_Z, x1, busY[i + 1], PREDICTOR_Z);
    }
    const busGeometry = new THREE.BufferGeometry();
    busGeometry.setAttribute("position", new THREE.Float32BufferAttribute(busPositions, 3));

    // Latent z_t → predictor beam.
    const beamCurve = new THREE.QuadraticBezierCurve3(
      LATENT_POS.clone(),
      new THREE.Vector3(2.2, 4.97, 0.24),
      new THREE.Vector3(PLAN_ORIGIN.x - 0.16, 4.97, 0.15),
    );
    const beamPositions: number[] = [];
    const beamPoints = beamCurve.getPoints(20);
    for (let i = 0; i < beamPoints.length - 1; i += 1) {
      beamPositions.push(beamPoints[i].x, beamPoints[i].y, beamPoints[i].z);
      beamPositions.push(beamPoints[i + 1].x, beamPoints[i + 1].y, beamPoints[i + 1].z);
    }
    const beamGeometry = new THREE.BufferGeometry();
    beamGeometry.setAttribute("position", new THREE.Float32BufferAttribute(beamPositions, 3));

    return {
      ringBase,
      ringDim,
      ringMaterials,
      headMaterial,
      actionMaterial,
      actionLineMaterial,
      beamMaterial,
      pulseMaterial,
      latentMaterial,
      latentRingMaterial,
      haloTexture,
      haloMaterial,
      latentHaloMaterial,
      busGeometry,
      busY,
      beamCurve,
      beamGeometry,
    };
  }, []);

  useEffect(() => {
    return () => {
      setup.ringMaterials.forEach((material) => material.dispose());
      setup.headMaterial.dispose();
      setup.actionMaterial.dispose();
      setup.actionLineMaterial.dispose();
      setup.beamMaterial.dispose();
      setup.pulseMaterial.dispose();
      setup.latentMaterial.dispose();
      setup.latentRingMaterial.dispose();
      setup.haloTexture.dispose();
      setup.haloMaterial.dispose();
      setup.latentHaloMaterial.dispose();
      setup.busGeometry.dispose();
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
    const value = level.current;
    const eased = smoothstep(Math.min(1, Math.max(0, value)));

    setup.ringMaterials.forEach((material, index) => {
      const shimmer = 0.5 + 0.5 * Math.sin(time * 1.7 - index * 0.6);
      material.emissiveIntensity = 0.05 + eased * (0.62 + shimmer * 0.5);
      material.color.lerpColors(setup.ringDim, setup.ringBase, eased);
    });
    setup.headMaterial.opacity = 0.06 + eased * 0.88;
    setup.actionMaterial.emissiveIntensity = 0.04 + eased * 1.0;
    setup.actionLineMaterial.opacity = 0.05 + eased * 0.6;
    setup.beamMaterial.opacity = 0.02 + eased * 0.72;
    setup.pulseMaterial.opacity = 0.04 + eased * 0.86;
    setup.haloMaterial.opacity = 0.02 + eased * 0.2;
    setup.latentHaloMaterial.opacity = 0.04 + eased * 0.62;
    setup.latentMaterial.opacity = 0.08 + eased * 0.9;
    setup.latentRingMaterial.opacity = 0.06 + eased * 0.82;

    if (gateSpinRef.current) {
      gateSpinRef.current.rotation.x += delta * (0.08 + eased * 0.2);
    }
    if (latentRef.current) {
      const pulse = 1 + Math.sin(time * 2.6) * 0.05;
      latentRef.current.scale.setScalar((0.86 + eased * 0.16) * pulse);
    }

    pulseRefs.current.forEach((mesh, index) => {
      if (!mesh) return;
      const visible = eased > 0.04;
      mesh.visible = visible;
      if (!visible) return;
      const t = (time * 0.42 + index * 0.5) % 1;
      setup.beamCurve.getPoint(t, pulseVec);
      mesh.position.copy(pulseVec);
      mesh.scale.setScalar(0.6 + eased * 0.55);
    });
  });

  return (
    <group>
      {/* Predictor gimbal: six violet layers with sixteen heads on the first ring */}
      <group
        position={[0, 0, 0]}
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
        <sprite
          position={[PREDICTOR_HEAD_X, PREDICTOR_Y, PREDICTOR_Z - 0.1]}
          scale={[3.4, 3.4, 1]}
          material={setup.haloMaterial}
        />

        <group ref={gateSpinRef} position={[PREDICTOR_HEAD_X, PREDICTOR_Y, PREDICTOR_Z]}>
          {PREDICTOR_RADII.map((radius, index) => {
            const x = (index - 2.5) * PREDICTOR_STEP;
            const isFirst = index === 0;
            return (
              <group key={index} position={[x, 0, 0]}>
                <mesh rotation-y={Math.PI / 2} material={setup.ringMaterials[index]}>
                  <torusGeometry args={[radius, isFirst ? 0.03 : 0.024, 12, 72]} />
                </mesh>
                {isFirst
                  ? Array.from({ length: HEADS }).map((_, head) => {
                      const angle = (head / HEADS) * Math.PI * 2;
                      return (
                        <mesh
                          key={head}
                          position={[0, Math.sin(angle) * radius, Math.cos(angle) * radius]}
                          material={setup.headMaterial}
                        >
                          <sphereGeometry args={[0.036, 8, 8]} />
                        </mesh>
                      );
                    })
                  : null}
              </group>
            );
          })}
        </group>

        {/* AdaLN action taps: one bone cube under each layer, joined by a bus */}
        <lineSegments geometry={setup.busGeometry} material={setup.actionLineMaterial} />
        {setup.busY.map((y, index) => (
          <mesh
            key={index}
            position={[PREDICTOR_X0 + index * PREDICTOR_STEP, y, PREDICTOR_Z]}
            material={setup.actionMaterial}
          >
            <boxGeometry args={[0.085, 0.085, 0.085]} />
          </mesh>
        ))}

        {/* Invisible hit volume around the gimbal */}
        <mesh position={[PREDICTOR_HEAD_X, PREDICTOR_Y, PREDICTOR_Z]}>
          <sphereGeometry args={[1.05, 10, 10]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>

      {/* Predictor support pole */}
      <mesh position={[PREDICTOR_HEAD_X, 1.94, PREDICTOR_Z]}>
        <cylinderGeometry args={[0.034, 0.04, 3.88, 12]} />
        <meshStandardMaterial color="#0c0e14" roughness={0.42} metalness={0.7} />
      </mesh>
      <mesh position={[PREDICTOR_HEAD_X, 0.045, PREDICTOR_Z]}>
        <cylinderGeometry args={[0.26, 0.32, 0.09, 28]} />
        <meshStandardMaterial color="#10131b" roughness={0.45} metalness={0.62} />
      </mesh>
      <mesh position={[PREDICTOR_HEAD_X, 3.93, PREDICTOR_Z]}>
        <cylinderGeometry args={[0.16, 0.1, 0.08, 20]} />
        <meshStandardMaterial color="#141724" roughness={0.45} metalness={0.62} />
      </mesh>

      {/* Current latent z_t on the globe's surface */}
      <group
        ref={latentRef}
        position={LATENT_POS}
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
        <sprite scale={[1.15, 1.15, 1]} material={setup.latentHaloMaterial} />
        <mesh material={setup.latentMaterial}>
          <sphereGeometry args={[0.105, 20, 20]} />
        </mesh>
        <mesh rotation-x={Math.PI / 2} material={setup.latentRingMaterial}>
          <torusGeometry args={[0.21, 0.012, 8, 36]} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.36, 10, 10]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>

      {/* Prediction beam z_t → predictor */}
      <lineSegments geometry={setup.beamGeometry} material={setup.beamMaterial} />
      {[0, 1].map((index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            pulseRefs.current[index] = mesh;
          }}
          material={setup.pulseMaterial}
        >
          <sphereGeometry args={[0.042, 10, 10]} />
        </mesh>
      ))}
    </group>
  );
}
