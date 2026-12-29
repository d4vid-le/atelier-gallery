"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  COLORS,
  COMPONENTS,
  CONTEXT_FRAME_POS,
  CTX_ENC_POS,
  ENC_LAYERS,
  ENC_RADIUS,
  FRAME_SIZE,
  type ChapterId,
} from "./layout";
import {
  createRadialTexture,
  smoothstep,
  useDampedNumber,
} from "./helpers";

type ContextSpringProps = {
  chapterId: ChapterId;
  onSelect: (chapter: ChapterId) => void;
};

const CYAN = new THREE.Color(COLORS.attention);
const CYAN_DIM = new THREE.Color("#123236");

export function ContextSpring({ chapterId, onSelect }: ContextSpringProps) {
  const level = useDampedNumber(COMPONENTS[chapterId].ctxEncoder, 4.2);
  const pulseRefs = useRef<Array<THREE.Mesh | null>>([]);
  const pulseVec = useMemo(() => new THREE.Vector3(), []);

  const setup = useMemo(() => {
    const ringMaterial = new THREE.MeshStandardMaterial({
      color: CYAN,
      emissive: "#5fe3dc",
      emissiveIntensity: 0.8,
      roughness: 0.28,
      metalness: 0.56,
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
    const beamMaterial = new THREE.LineBasicMaterial({
      color: COLORS.attention,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const pulseMaterial = new THREE.MeshBasicMaterial({
      color: "#d8fffb",
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const haloTexture = createRadialTexture(
      "rgba(200, 252, 248, 0.85)",
      "rgba(90, 205, 205, 0.2)",
      "rgba(0,0,0,0)",
    );
    const haloMaterial = new THREE.SpriteMaterial({
      map: haloTexture,
      color: "#7fe3dc",
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const trackMaterial = new THREE.MeshStandardMaterial({
      color: "#0c0e14",
      roughness: 0.42,
      metalness: 0.7,
    });

    // Context frame → spring curve.
    const beamCurve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(
        CONTEXT_FRAME_POS.x - FRAME_SIZE * 0.35,
        CONTEXT_FRAME_POS.y + FRAME_SIZE * 0.52,
        CONTEXT_FRAME_POS.z - 0.05,
      ),
      new THREE.Vector3(-2.35, 2.72, 0.62),
      new THREE.Vector3(CTX_ENC_POS.x, CTX_ENC_POS.y - 0.72, CTX_ENC_POS.z + 0.02),
    );
    const positions: number[] = [];
    const points = beamCurve.getPoints(18);
    for (let i = 0; i < points.length - 1; i += 1) {
      positions.push(points[i].x, points[i].y, points[i].z);
      positions.push(points[i + 1].x, points[i + 1].y, points[i + 1].z);
    }
    const beamGeometry = new THREE.BufferGeometry();
    beamGeometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));

    return {
      ringMaterial,
      capMaterial,
      tubeMaterial,
      beamMaterial,
      pulseMaterial,
      haloTexture,
      haloMaterial,
      trackMaterial,
      beamCurve,
      beamGeometry,
    };
  }, []);

  useEffect(() => {
    return () => {
      setup.ringMaterial.dispose();
      setup.capMaterial.dispose();
      setup.tubeMaterial.dispose();
      setup.beamMaterial.dispose();
      setup.pulseMaterial.dispose();
      setup.haloTexture.dispose();
      setup.haloMaterial.dispose();
      setup.trackMaterial.dispose();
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
    const eased = smoothstep(Math.min(1, Math.max(0, level.current)));

    setup.ringMaterial.color.lerpColors(CYAN_DIM, CYAN, eased);
    setup.ringMaterial.emissiveIntensity = 0.1 + eased * 1.05 + Math.pow(eased, 4) * 0.4;
    setup.capMaterial.emissiveIntensity = 0.05 + eased * 0.75;
    setup.tubeMaterial.opacity = 0.015 + eased * 0.12;
    setup.beamMaterial.opacity = 0.015 + eased * 0.6;
    setup.pulseMaterial.opacity = 0.04 + eased * 0.86;
    setup.haloMaterial.opacity = 0.02 + eased * 0.22;

    pulseRefs.current.forEach((mesh, index) => {
      if (!mesh) return;
      const visible = eased > 0.04;
      mesh.visible = visible;
      if (!visible) return;
      const t = (time * 0.34 + index * 0.5) % 1;
      setup.beamCurve.getPoint(t, pulseVec);
      mesh.position.copy(pulseVec);
      mesh.scale.setScalar(0.6 + eased * 0.55);
    });
  });

  return (
    <group>
      {/* Context frame → context encoder */}
      <lineSegments geometry={setup.beamGeometry} material={setup.beamMaterial} />
      {[0, 1].map((index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            pulseRefs.current[index] = mesh;
          }}
          material={setup.pulseMaterial}
        >
          <sphereGeometry args={[0.046, 10, 10]} />
        </mesh>
      ))}

      {/* The live context encoder spring */}
      <group
        position={CTX_ENC_POS}
        onClick={(event) => {
          event.stopPropagation();
          onSelect("views");
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
        }}
      >
        <sprite position={[0, 0, -0.12]} scale={[3.2, 4.2, 1]} material={setup.haloMaterial} />
        {Array.from({ length: ENC_LAYERS }).map((_, index) => {
          const t = index / (ENC_LAYERS - 1);
          const y = -0.66 + t * 1.32;
          const radius = ENC_RADIUS + Math.sin(t * Math.PI) * 0.03;
          return (
            <mesh key={index} position={[0, y, 0]} rotation-x={Math.PI / 2} material={setup.ringMaterial}>
              <torusGeometry args={[radius, 0.024, 10, 54]} />
            </mesh>
          );
        })}
        <mesh material={setup.tubeMaterial}>
          <cylinderGeometry args={[0.11, 0.11, 1.56, 18, 1, true]} />
        </mesh>
        <mesh position={[0, 0.7, 0]} rotation-x={Math.PI / 2} material={setup.capMaterial}>
          <torusGeometry args={[ENC_RADIUS + 0.02, 0.017, 8, 46]} />
        </mesh>
        <mesh position={[0, -0.7, 0]} rotation-x={Math.PI / 2} material={setup.capMaterial}>
          <torusGeometry args={[ENC_RADIUS + 0.02, 0.017, 8, 46]} />
        </mesh>
        <mesh position={[0, 0.76, 0]}>
          <sphereGeometry args={[0.058, 16, 16]} />
          <meshBasicMaterial color="#d8fffb" toneMapped={false} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.9, 1.7, 0.9]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>

      {/* Its own pole and foot */}
      <mesh position={[CTX_ENC_POS.x, 1.94, CTX_ENC_POS.z]} material={setup.trackMaterial}>
        <cylinderGeometry args={[0.034, 0.04, 3.88, 12]} />
      </mesh>
      <mesh position={[CTX_ENC_POS.x, 0.045, CTX_ENC_POS.z]} material={setup.trackMaterial}>
        <cylinderGeometry args={[0.26, 0.32, 0.09, 28]} />
      </mesh>
      <mesh position={[CTX_ENC_POS.x, 3.9, CTX_ENC_POS.z]} material={setup.trackMaterial}>
        <cylinderGeometry args={[0.15, 0.1, 0.08, 20]} />
      </mesh>
    </group>
  );
}
