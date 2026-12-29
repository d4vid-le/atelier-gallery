"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  COLORS,
  COMPONENTS,
  ENCODER_BEAM_END,
  ENCODER_LAYERS,
  ENCODER_POS,
  ENCODER_RING_RADIUS,
  FRAME_POS,
  FRAME_SIZE,
  type ChapterId,
} from "./layout";
import {
  createPatchMosaicTexture,
  createRadialTexture,
  smoothstep,
  useDampedNumber,
} from "./helpers";

type EncoderProps = {
  chapterId: ChapterId;
  onSelect: (chapter: ChapterId) => void;
};

const CYAN = new THREE.Color(COLORS.attention);
const CYAN_DIM = new THREE.Color("#123236");
const FRAME_WEIGHTS = [0.42, 0.72, 1];

function curveIntoPositions(curves: THREE.Curve<THREE.Vector3>[], perCurve = 18): Float32Array {
  const positions: number[] = [];
  for (const curve of curves) {
    const points = curve.getPoints(perCurve);
    for (let i = 0; i < points.length - 1; i += 1) {
      positions.push(points[i].x, points[i].y, points[i].z);
      positions.push(points[i + 1].x, points[i + 1].y, points[i + 1].z);
    }
  }
  return new Float32Array(positions);
}

export function Encoder({ chapterId, onSelect }: EncoderProps) {
  const framesLevel = useDampedNumber(COMPONENTS[chapterId].frames, 4.2);
  const encoderLevel = useDampedNumber(COMPONENTS[chapterId].encoder, 4.2);
  const pulseRefs = useRef<Array<THREE.Mesh | null>>([]);
  const beamPulseRefs = useRef<Array<THREE.Mesh | null>>([]);
  const pulseVec = useMemo(() => new THREE.Vector3(), []);

  const setup = useMemo(() => {
    const textures = [7, 11, 19].map((seed) => createPatchMosaicTexture(seed));
    const frameMaterials = textures.map(
      (map) =>
        new THREE.MeshBasicMaterial({
          map,
          color: "#e4fffb",
          transparent: true,
          opacity: 0.4,
          toneMapped: false,
        }),
    );

    const ringMaterials = Array.from({ length: ENCODER_LAYERS }, () => {
      return new THREE.MeshStandardMaterial({
        color: "#1c3a3e",
        emissive: "#5fe3dc",
        emissiveIntensity: 0.4,
        roughness: 0.3,
        metalness: 0.6,
      });
    });
    const capMaterial = new THREE.MeshStandardMaterial({
      color: "#cfc9bb",
      emissive: "#7fe3dc",
      emissiveIntensity: 0.3,
      roughness: 0.3,
      metalness: 0.7,
    });
    const tubeMaterial = new THREE.MeshBasicMaterial({
      color: COLORS.attention,
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const frameBeamMaterial = new THREE.LineBasicMaterial({
      color: COLORS.attention,
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const mainBeamMaterial = new THREE.LineBasicMaterial({
      color: "#9ff0ea",
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const collarMaterial = new THREE.MeshStandardMaterial({
      color: "#cfc9bb",
      emissive: "#7fe3dc",
      emissiveIntensity: 0.4,
      roughness: 0.28,
      metalness: 0.68,
    });
    const pulseMaterial = new THREE.MeshBasicMaterial({
      color: "#d8fffb",
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const beamPulseMaterial = pulseMaterial.clone();
    const glowTexture = createRadialTexture(
      "rgba(200, 252, 248, 0.85)",
      "rgba(90, 205, 205, 0.2)",
      "rgba(0,0,0,0)",
    );
    const glowMaterial = new THREE.SpriteMaterial({
      map: glowTexture,
      color: "#7fe3dc",
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });

    // Frame → encoder beams.
    const frameCurves = FRAME_POS.map((pos, index) => {
      const start = new THREE.Vector3(pos.x + 0.56, pos.y + 0.04, pos.z + 0.06);
      const end = new THREE.Vector3(
        ENCODER_POS.x - ENCODER_RING_RADIUS - 0.02,
        ENCODER_POS.y + (index - 1) * 0.26,
        ENCODER_POS.z + 0.06,
      );
      const mid = start.clone().lerp(end, 0.5);
      mid.y += 0.18;
      mid.z += 0.16;
      return new THREE.QuadraticBezierCurve3(start, mid, end);
    });
    const frameBeamGeometry = new THREE.BufferGeometry();
    frameBeamGeometry.setAttribute(
      "position",
      new THREE.BufferAttribute(curveIntoPositions(frameCurves, 14), 3),
    );

    // Encoder → globe beam with the 1-layer MLP projection collar.
    const mainCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(ENCODER_POS.x + ENCODER_RING_RADIUS + 0.02, ENCODER_POS.y, ENCODER_POS.z),
      new THREE.Vector3(-2.62, 5.24, 0.16),
      ENCODER_BEAM_END.clone(),
    );
    const mainBeamGeometry = new THREE.BufferGeometry();
    mainBeamGeometry.setAttribute(
      "position",
      new THREE.BufferAttribute(curveIntoPositions([mainCurve], 28), 3),
    );
    const collarT = 0.46;
    const collarPos = mainCurve.getPoint(collarT);
    const collarQuat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(0, 0, 1),
      mainCurve.getTangent(collarT).normalize(),
    );

    return {
      textures,
      frameMaterials,
      ringMaterials,
      capMaterial,
      tubeMaterial,
      frameBeamMaterial,
      mainBeamMaterial,
      collarMaterial,
      pulseMaterial,
      beamPulseMaterial,
      glowTexture,
      glowMaterial,
      frameCurves,
      frameBeamGeometry,
      mainCurve,
      mainBeamGeometry,
      collarPos,
      collarQuat,
    };
  }, []);

  useEffect(() => {
    return () => {
      setup.textures.forEach((texture) => texture.dispose());
      setup.frameMaterials.forEach((material) => material.dispose());
      setup.ringMaterials.forEach((material) => material.dispose());
      setup.capMaterial.dispose();
      setup.tubeMaterial.dispose();
      setup.frameBeamMaterial.dispose();
      setup.mainBeamMaterial.dispose();
      setup.collarMaterial.dispose();
      setup.pulseMaterial.dispose();
      setup.beamPulseMaterial.dispose();
      setup.glowTexture.dispose();
      setup.glowMaterial.dispose();
      setup.frameBeamGeometry.dispose();
      setup.mainBeamGeometry.dispose();
    };
  }, [setup]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "";
    };
  }, []);

  useFrame((state) => {
    const time = state.clock.elapsedTime;
    const frames = framesLevel.current;
    const encoder = encoderLevel.current;
    const easedFrames = smoothstep(Math.min(1, Math.max(0, frames)));
    const easedEncoder = smoothstep(Math.min(1, Math.max(0, encoder)));

    setup.frameMaterials.forEach((material, index) => {
      const presence = FRAME_WEIGHTS[index] * easedFrames;
      material.opacity = 0.04 + presence * 0.93;
      material.color.setRGB(
        0.55 + 0.35 * presence,
        0.9 + 0.1 * presence,
        0.88 + 0.12 * presence,
      );
    });

    setup.ringMaterials.forEach((material, index) => {
      const wave = 0.5 + 0.5 * Math.sin(time * 1.4 - index * 0.5);
      material.emissiveIntensity = 0.05 + easedEncoder * (0.7 + wave * 0.5);
      material.color.lerpColors(CYAN_DIM, CYAN, easedEncoder * 0.55);
      material.emissive.lerpColors(CYAN_DIM, CYAN, easedEncoder);
    });
    setup.capMaterial.emissiveIntensity = 0.05 + easedEncoder * 0.75;
    setup.collarMaterial.emissiveIntensity = 0.05 + easedFrames * 0.3 + easedEncoder * 0.75;
    setup.tubeMaterial.opacity = 0.015 + easedEncoder * 0.13;
    setup.frameBeamMaterial.opacity = 0.015 + easedFrames * 0.45;
    setup.mainBeamMaterial.opacity = 0.015 + easedEncoder * 0.62;
    setup.pulseMaterial.opacity = 0.05 + easedFrames * 0.85;
    setup.beamPulseMaterial.opacity = 0.05 + easedEncoder * 0.85;
    setup.glowMaterial.opacity = 0.03 + easedEncoder * 0.28;

    // Pulses: one per frame beam, two on the projection beam.
    pulseRefs.current.forEach((mesh, index) => {
      if (!mesh) return;
      const visible = easedFrames > 0.04;
      mesh.visible = visible;
      if (!visible) return;
      const t = (time * 0.32 + index * 0.33) % 1;
      setup.frameCurves[index].getPoint(t, pulseVec);
      mesh.position.copy(pulseVec);
      mesh.scale.setScalar(0.55 + easedFrames * 0.6);
    });
    beamPulseRefs.current.forEach((mesh, index) => {
      if (!mesh) return;
      const visible = easedEncoder > 0.04;
      mesh.visible = visible;
      if (!visible) return;
      const t = (time * 0.28 + index * 0.5) % 1;
      setup.mainCurve.getPoint(t, pulseVec);
      mesh.position.copy(pulseVec);
      mesh.scale.setScalar(0.55 + easedEncoder * 0.65);
    });
  });

  return (
    <group>
      {/* Three cascaded observations: o_{t-2}, o_{t-1}, o_t */}
      {FRAME_POS.map((pos, index) => (
        <group
          key={index}
          position={pos}
          rotation-y={0.3}
          onClick={(event) => {
            event.stopPropagation();
            onSelect("encode");
          }}
          onPointerOver={(event) => {
            event.stopPropagation();
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            document.body.style.cursor = "";
          }}
        >
          <mesh position={[0, 0, -0.035]}>
            <boxGeometry args={[FRAME_SIZE + 0.1, FRAME_SIZE + 0.1, 0.05]} />
            <meshStandardMaterial color="#0a0f14" roughness={0.42} metalness={0.64} />
          </mesh>
          <mesh position={[0, 0, 0.003]}>
            <planeGeometry args={[FRAME_SIZE, FRAME_SIZE]} />
            <primitive object={setup.frameMaterials[index]} attach="material" />
          </mesh>
          <mesh>
            <boxGeometry args={[FRAME_SIZE + 0.34, FRAME_SIZE + 0.34, 0.26]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
          </mesh>
        </group>
      ))}

      {/* Frame → encoder beams */}
      <lineSegments geometry={setup.frameBeamGeometry} material={setup.frameBeamMaterial} />

      {[0, 1, 2].map((index) => (
        <mesh
          key={`fp-${index}`}
          ref={(mesh) => {
            pulseRefs.current[index] = mesh;
          }}
          material={setup.pulseMaterial}
        >
          <sphereGeometry args={[0.045, 10, 10]} />
        </mesh>
      ))}

      {/* Encoder mast: 12 ViT-Tiny layers */}
      <group
        position={ENCODER_POS}
        onClick={(event) => {
          event.stopPropagation();
          onSelect("encode");
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
        }}
      >
        <sprite position={[0, 0, -0.1]} scale={[3.4, 4.4, 1]} material={setup.glowMaterial} />

        {Array.from({ length: ENCODER_LAYERS }).map((_, index) => {
          const t = index / (ENCODER_LAYERS - 1);
          const y = -0.66 + t * 1.32;
          const radius = ENCODER_RING_RADIUS + Math.sin(t * Math.PI) * 0.035;
          return (
            <mesh key={index} position={[0, y, 0]} rotation-x={Math.PI / 2}>
              <torusGeometry args={[radius, 0.025, 10, 56]} />
              <primitive object={setup.ringMaterials[index]} attach="material" />
            </mesh>
          );
        })}

        <mesh material={setup.tubeMaterial}>
          <cylinderGeometry args={[0.115, 0.115, 1.56, 20, 1, true]} />
        </mesh>
        <mesh position={[0, 0.7, 0]} rotation-x={Math.PI / 2} material={setup.capMaterial}>
          <torusGeometry args={[ENCODER_RING_RADIUS + 0.02, 0.018, 8, 48]} />
        </mesh>
        <mesh position={[0, -0.7, 0]} rotation-x={Math.PI / 2} material={setup.capMaterial}>
          <torusGeometry args={[ENCODER_RING_RADIUS + 0.02, 0.018, 8, 48]} />
        </mesh>
        <mesh position={[0, 0.76, 0]}>
          <sphereGeometry args={[0.06, 16, 16]} />
          <meshBasicMaterial color="#d8fffb" toneMapped={false} />
        </mesh>

        <mesh>
          <boxGeometry args={[0.92, 1.72, 0.92]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>

      {/* Support pole under the mast */}
      <mesh position={[ENCODER_POS.x, 2.06, ENCODER_POS.z]}>
        <cylinderGeometry args={[0.034, 0.04, 4.12, 12]} />
        <meshStandardMaterial color="#0c0e14" roughness={0.42} metalness={0.7} />
      </mesh>
      <mesh position={[ENCODER_POS.x, 0.045, ENCODER_POS.z]}>
        <cylinderGeometry args={[0.26, 0.32, 0.09, 28]} />
        <meshStandardMaterial color="#10131b" roughness={0.45} metalness={0.62} />
      </mesh>

      {/* Projection beam into the latent globe */}
      <lineSegments geometry={setup.mainBeamGeometry} material={setup.mainBeamMaterial} />
      <mesh position={setup.collarPos} quaternion={setup.collarQuat} material={setup.collarMaterial}>
        <torusGeometry args={[0.16, 0.024, 10, 40]} />
      </mesh>
      {[0, 1].map((index) => (
        <mesh
          key={`mp-${index}`}
          ref={(mesh) => {
            beamPulseRefs.current[index] = mesh;
          }}
          material={setup.beamPulseMaterial}
        >
          <sphereGeometry args={[0.05, 10, 10]} />
        </mesh>
      ))}
    </group>
  );
}
