"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  COLORS,
  COMPONENT_EMPHASIS,
  DAIS_TOP,
  VISION_POS,
  type ChapterId,
  type QwenHoverHandler,
} from "./layout";
import {
  createPatchTexture,
  createRadialTexture,
  smoothstep,
  useDampedNumber,
} from "./helpers";

type VisionPrismProps = {
  chapterId: ChapterId;
  onSelect: (chapter: ChapterId) => void;
  onHover?: QwenHoverHandler;
};

const CORE_BRIGHT = new THREE.Color("#e4fffc");
const CORE_DIM = new THREE.Color("#1d3335");

export function VisionPrism({ chapterId, onSelect, onHover }: VisionPrismProps) {
  const emphasis = COMPONENT_EMPHASIS[chapterId].vision;
  const level = useDampedNumber(emphasis, 4.2);
  const groupRef = useRef<THREE.Group>(null);
  const prismRef = useRef<THREE.Group>(null);
  const patchesRef = useRef<THREE.Group>(null);
  const pulseRefs = useRef<Array<THREE.Mesh | null>>([]);

  const setup = useMemo(() => {
    const patchTexture = createPatchTexture();
    const glowTexture = createRadialTexture(
      "rgba(200, 255, 250, 0.92)",
      "rgba(90, 220, 215, 0.28)",
      "rgba(0,0,0,0)",
    );

    const prism = new THREE.MeshStandardMaterial({
      color: "#17464b",
      emissive: "#63ddd4",
      emissiveIntensity: 0.5,
      metalness: 0.78,
      roughness: 0.12,
      flatShading: true,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
    });
    const core = new THREE.MeshBasicMaterial({
      color: CORE_BRIGHT,
      toneMapped: false,
      transparent: true,
      opacity: 0.92,
    });
    const edge = new THREE.LineBasicMaterial({
      color: "#9af0e9",
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const patch = new THREE.MeshBasicMaterial({
      map: patchTexture,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });
    const patchEdge = new THREE.LineBasicMaterial({
      color: "#9eece6",
      transparent: true,
      opacity: 0.4,
      toneMapped: false,
    });
    const beam = new THREE.LineBasicMaterial({
      color: "#7fe3dc",
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const pulse = new THREE.MeshBasicMaterial({
      color: "#d4fffb",
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const softGlow = new THREE.SpriteMaterial({
      map: glowTexture,
      color: "#7fe3dc",
      transparent: true,
      opacity: 0.1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });

    const prismGeometry = new THREE.OctahedronGeometry(0.32, 0);
    const prismEdges = new THREE.EdgesGeometry(prismGeometry);
    const patchGeometry = new THREE.PlaneGeometry(0.76, 0.76);
    const patchEdges = new THREE.EdgesGeometry(patchGeometry);

    // All beam curves are built in local group space (the group sits at VISION_POS).
    const patchLocal = new THREE.Vector3(0.64, 0.96, 0.12);
    const prismTop = new THREE.Vector3(0.02, 0.66, 0);
    const prismBase = new THREE.Vector3(0.04, -0.14, 0.1);
    const hubLocal = new THREE.Vector3(
      0.38 - VISION_POS.x,
      DAIS_TOP + 0.06 - VISION_POS.y,
      0.38 - VISION_POS.z,
    );

    const curveA = new THREE.QuadraticBezierCurve3(
      patchLocal,
      new THREE.Vector3(0.68, 1.14, 0.2),
      prismTop,
    );
    const curveB = new THREE.QuadraticBezierCurve3(
      prismBase,
      new THREE.Vector3(-0.58, -0.22, -0.48),
      hubLocal,
    );

    const positions: number[] = [];
    for (const curve of [curveA, curveB]) {
      const points = curve.getPoints(28);
      for (let i = 0; i < points.length - 1; i += 1) {
        positions.push(points[i].x, points[i].y, points[i].z);
        positions.push(points[i + 1].x, points[i + 1].y, points[i + 1].z);
      }
    }
    const beamGeometry = new THREE.BufferGeometry();
    beamGeometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));

    return {
      patchTexture,
      glowTexture,
      prism,
      core,
      edge,
      patch,
      patchEdge,
      beam,
      pulse,
      softGlow,
      prismGeometry,
      prismEdges,
      patchGeometry,
      patchEdges,
      beamGeometry,
      curves: [curveA, curveB],
    };
  }, []);

  useEffect(() => {
    return () => {
      setup.patchTexture.dispose();
      setup.glowTexture.dispose();
      setup.prism.dispose();
      setup.core.dispose();
      setup.edge.dispose();
      setup.patch.dispose();
      setup.patchEdge.dispose();
      setup.beam.dispose();
      setup.pulse.dispose();
      setup.softGlow.dispose();
      setup.prismGeometry.dispose();
      setup.prismEdges.dispose();
      setup.patchGeometry.dispose();
      setup.patchEdges.dispose();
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
    const eased = smoothstep(value);

    if (groupRef.current) {
      const scale = 0.92 + Math.min(1, value) * 0.08;
      groupRef.current.scale.setScalar(scale);
    }
    if (prismRef.current) {
      prismRef.current.rotation.y += delta * (0.1 + value * 0.5);
      prismRef.current.position.y = Math.sin(time * 0.8) * 0.025 * (0.4 + value);
    }
    if (patchesRef.current) {
      patchesRef.current.position.y = 0.96 + Math.sin(time * 0.7 + 1.2) * 0.035;
    }

    setup.prism.emissiveIntensity = 0.14 + eased * 1.35;
    setup.prism.opacity = 0.36 + eased * 0.34;
    setup.edge.opacity = 0.16 + eased * 0.62;
    setup.core.color.lerpColors(CORE_DIM, CORE_BRIGHT, eased);
    setup.patch.opacity = 0.26 + value * 0.68;
    setup.patchEdge.opacity = 0.14 + value * 0.46;
    setup.beam.opacity = 0.015 + value * 0.4;
    setup.pulse.opacity = 0.04 + value * 0.72;
    setup.softGlow.opacity = 0.006 + value * 0.16;

    pulseRefs.current.forEach((mesh, index) => {
      if (!mesh) return;
      const curve = setup.curves[index % setup.curves.length];
      const t = (time * 0.32 + index * 0.43) % 1;
      mesh.position.copy(curve.getPoint(t));
      mesh.scale.setScalar(0.55 + value * 0.65);
    });
  });

  return (
    <group
      position={VISION_POS}
      onClick={(event) => {
        event.stopPropagation();
        onSelect("periphery");
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        document.body.style.cursor = "pointer";
        onHover?.({
          label: "Vision encoder · 16×16 patches",
          color: COLORS.qsa,
          position: [VISION_POS.x, VISION_POS.y + 1.3, VISION_POS.z + 0.1],
        });
      }}
      onPointerOut={() => {
        document.body.style.cursor = "";
        onHover?.(null);
      }}
    >
      <group ref={groupRef}>
        <sprite position={[0, 0.32, 0]} scale={[2.5, 2.5, 1]} material={setup.softGlow} />

        <group ref={prismRef}>
          <mesh
            geometry={setup.prismGeometry}
            scale={[0.86, 2.02, 0.86]}
            material={setup.prism}
          />
          <lineSegments
            geometry={setup.prismEdges}
            scale={[0.87, 2.04, 0.87]}
            material={setup.edge}
          />
          <mesh
            geometry={setup.prismGeometry}
            scale={[0.36, 0.9, 0.36]}
            material={setup.core}
          />
        </group>

        <group ref={patchesRef} position={[0.64, 0.96, 0.12]} rotation-y={-0.28}>
          <mesh geometry={setup.patchGeometry} material={setup.patch} />
          <lineSegments geometry={setup.patchEdges} material={setup.patchEdge} />
          <mesh>
            <boxGeometry args={[0.95, 0.95, 0.16]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
          </mesh>
        </group>

        <lineSegments geometry={setup.beamGeometry} material={setup.beam} />
        {[0, 1].map((index) => (
          <mesh
            key={index}
            ref={(mesh) => {
              pulseRefs.current[index] = mesh;
            }}
            material={setup.pulse}
          >
            <sphereGeometry args={[0.03, 12, 12]} />
          </mesh>
        ))}

        <mesh position={[0.3, 0.35, 0.05]}>
          <boxGeometry args={[2.1, 2.1, 1.3]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>
    </group>
  );
}
