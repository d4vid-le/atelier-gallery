"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { COMPONENTS, LAYERS, type ChapterId } from "./layout";
import {
  createEngramTexture,
  createRadialTexture,
  smoothstep,
  useDampedNumber,
} from "./helpers";

type EngramProps = {
  chapterId: ChapterId;
  onSelect: (chapter: ChapterId) => void;
};

type ModuleSpec = {
  id: string;
  layer: number;
  position: [number, number, number];
  rotationY: number;
  height: number;
  seed: number;
};

const MODULES: ModuleSpec[] = [
  {
    id: "engram-a",
    layer: 1,
    position: [-4.28, 1.02, 1.34],
    rotationY: 0.42,
    height: 1.42,
    seed: 20261201,
  },
  {
    id: "engram-b",
    layer: 14,
    position: [-4.5, 4.5, 0.98],
    rotationY: 0.42,
    height: 1.56,
    seed: 20261214,
  },
];

const SLAB_WIDTH = 0.4;
const SLAB_GAP = 0.075;
const SLAB_DEPTH = 0.17;
const ORDER_HEIGHTS = [0.84, 1, 1.14];
const SLAB_DIM = new THREE.Color("#0b1112");
const SLAB_BASE = new THREE.Color("#131d1e");
const FRAME_DIM = new THREE.Color("#0e1212");
const FRAME_BASE = new THREE.Color("#2c3a35");

type BeamSet = {
  moduleId: string;
  curves: THREE.QuadraticBezierCurve3[];
};

function buildModulesData() {
  const beamSets: BeamSet[] = [];
  const beamPositions: number[] = [];

  for (const spec of MODULES) {
    const layer = LAYERS[spec.layer];
    const target = new THREE.Vector3(layer.x - 0.26, layer.y, layer.z + 0.24);
    const rot = spec.rotationY;
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    const center = new THREE.Vector3(...spec.position);

    const localToWorld = (x: number, y: number, z: number) =>
      new THREE.Vector3(
        center.x + x * cos + z * sin,
        center.y + y,
        center.z - x * sin + z * cos,
      );

    const sourceLocal: Array<[number, number]> = [
      [-0.47, -0.1],
      [-0.47, 0.18],
      [0, -0.24],
      [0, 0.02],
      [0, 0.3],
      [0.47, -0.16],
      [0.47, 0.14],
      [0.47, 0.42],
    ];

    const curves = sourceLocal.map(([x, y], index) => {
      const start = localToWorld(x, y, SLAB_DEPTH / 2 + 0.03);
      const mid = start.clone().lerp(target, 0.52);
      mid.y += 0.2 + (index % 4) * 0.035;
      mid.z += 0.14;
      const curve = new THREE.QuadraticBezierCurve3(start, mid, target.clone());
      const points = curve.getPoints(26);
      for (let i = 0; i < points.length - 1; i += 1) {
        beamPositions.push(points[i].x, points[i].y, points[i].z);
        beamPositions.push(points[i + 1].x, points[i + 1].y, points[i + 1].z);
      }
      return curve;
    });

    beamSets.push({ moduleId: spec.id, curves });
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(beamPositions, 3),
  );

  return { beamSets, geometry };
}

export function Engram({ chapterId, onSelect }: EngramProps) {
  const emphasis = COMPONENTS[chapterId].engram;
  const level = useDampedNumber(emphasis, 4.2);
  const moduleRefs = useRef<Array<THREE.Group | null>>([]);
  const pulseRefs = useRef<Array<THREE.Mesh | null>>([]);

  const setup = useMemo(() => {
    const slab = new THREE.MeshStandardMaterial({
      color: "#131d1e",
      roughness: 0.42,
      metalness: 0.62,
      emissive: "#2e8064",
      emissiveIntensity: 0.02,
      envMapIntensity: 0.28,
    });
    const frame = new THREE.MeshStandardMaterial({
      color: "#2c3a35",
      roughness: 0.4,
      metalness: 0.68,
      emissive: "#266a55",
      emissiveIntensity: 0.02,
      envMapIntensity: 0.25,
    });
    const plinth = new THREE.MeshStandardMaterial({
      color: "#0c0e12",
      roughness: 0.56,
      metalness: 0.38,
      envMapIntensity: 0.3,
    });

    const faceMaps = MODULES.flatMap((spec) =>
      [0, 1, 2].map((index) => createEngramTexture(spec.seed + index * 37)),
    );
    const faces = faceMaps.map(
      (map) =>
        new THREE.MeshBasicMaterial({
          map,
          color: "#d4fbe7",
          transparent: true,
          opacity: 0.5,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
          toneMapped: false,
        }),
    );

    const haloMap = createRadialTexture(
      "rgba(109, 227, 174, 0.6)",
      "rgba(50, 150, 116, 0.14)",
      "rgba(0,0,0,0)",
    );
    const halo = new THREE.SpriteMaterial({
      map: haloMap,
      color: "#80efc0",
      transparent: true,
      opacity: 0.04,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });

    const beamMaterial = new THREE.LineBasicMaterial({
      color: "#6de3ae",
      transparent: true,
      opacity: 0.1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const pulseMaterial = new THREE.MeshBasicMaterial({
      color: "#c9ffea",
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });

    const beams = buildModulesData();

    return {
      slab,
      frame,
      plinth,
      faces,
      faceMaps,
      haloMap,
      halo,
      beamMaterial,
      pulseMaterial,
      beams,
    };
  }, []);

  useEffect(() => {
    return () => {
      setup.slab.dispose();
      setup.frame.dispose();
      setup.plinth.dispose();
      setup.faces.forEach((material) => material.dispose());
      setup.faceMaps.forEach((map) => map.dispose());
      setup.haloMap.dispose();
      setup.halo.dispose();
      setup.beamMaterial.dispose();
      setup.pulseMaterial.dispose();
      setup.beams.geometry.dispose();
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

    setup.slab.color.lerpColors(SLAB_DIM, SLAB_BASE, eased);
    setup.slab.emissiveIntensity = 0.008 + eased * 0.07;
    setup.frame.color.lerpColors(FRAME_DIM, FRAME_BASE, eased);
    setup.frame.emissiveIntensity = 0.008 + eased * 0.11;
    setup.faces.forEach((material) => {
      material.opacity = 0.14 + value * 0.62;
    });
    setup.halo.opacity = 0.003 + value * 0.03;
    setup.beamMaterial.opacity = 0.008 + value * 0.28;
    setup.pulseMaterial.opacity = 0.03 + value * 0.62;

    moduleRefs.current.forEach((group) => {
      if (!group) return;
      const scale = 0.95 + Math.min(1, value) * 0.05;
      group.scale.setScalar(scale);
    });

    pulseRefs.current.forEach((mesh, index) => {
      if (!mesh) return;
      const moduleIndex = Math.floor(index / 3);
      const beamSet = setup.beams.beamSets[moduleIndex % setup.beams.beamSets.length];
      const curve = beamSet.curves[(index * 3 + 2) % beamSet.curves.length];
      const t = (time * 0.28 + index * 0.31) % 1;
      mesh.position.copy(curve.getPoint(t));
      mesh.scale.setScalar(0.55 + value * 0.62);
    });
  });

  return (
    <group>
      {MODULES.map((spec, moduleIndex) => {
        const bottom = -spec.height / 2;
        const width =
          3 * SLAB_WIDTH + 2 * SLAB_GAP;
        return (
          <group
            key={spec.id}
            position={spec.position}
            rotation-y={spec.rotationY}
            onClick={(event) => {
              event.stopPropagation();
              onSelect("engram");
            }}
            onPointerOver={(event) => {
              event.stopPropagation();
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              document.body.style.cursor = "";
            }}
          >
            <group
              ref={(group) => {
                moduleRefs.current[moduleIndex] = group;
              }}
            >
              <sprite
                position={[0, 0.1, -0.42]}
                scale={[3.4, 3.6, 1]}
                material={setup.halo}
              />

              {[-1, 0, 1].map((slot) => {
                const height = spec.height * ORDER_HEIGHTS[slot + 1];
                const x = slot * (SLAB_WIDTH + SLAB_GAP);
                const slabIndex = moduleIndex * 3 + (slot + 1);
                return (
                  <group key={slot}>
                    <mesh position={[x, bottom + height / 2, 0]}>
                      <boxGeometry args={[SLAB_WIDTH, height, SLAB_DEPTH]} />
                      <primitive object={setup.slab} attach="material" />
                    </mesh>
                    <mesh position={[x, bottom + height / 2, SLAB_DEPTH / 2 + 0.006]}>
                      <planeGeometry args={[SLAB_WIDTH - 0.05, height - 0.08]} />
                      <primitive
                        object={setup.faces[slabIndex]}
                        attach="material"
                      />
                    </mesh>
                    {/* Slim frame */}
                    <mesh position={[x - SLAB_WIDTH / 2 - 0.016, bottom + height / 2, 0]}>
                      <boxGeometry args={[0.026, height + 0.06, SLAB_DEPTH + 0.04]} />
                      <primitive object={setup.frame} attach="material" />
                    </mesh>
                    <mesh position={[x + SLAB_WIDTH / 2 + 0.016, bottom + height / 2, 0]}>
                      <boxGeometry args={[0.026, height + 0.06, SLAB_DEPTH + 0.04]} />
                      <primitive object={setup.frame} attach="material" />
                    </mesh>
                    <mesh position={[x, bottom + height + 0.018, 0]}>
                      <boxGeometry args={[SLAB_WIDTH + 0.06, 0.032, SLAB_DEPTH + 0.05]} />
                      <primitive object={setup.frame} attach="material" />
                    </mesh>
                  </group>
                );
              })}

              {/* Plinth */}
              <mesh position={[0, bottom - 0.06, 0]}>
                <boxGeometry args={[width + 0.22, 0.075, SLAB_DEPTH + 0.18]} />
                <primitive object={setup.plinth} attach="material" />
              </mesh>

              <mesh position={[0, 0.08, 0]}>
                <boxGeometry args={[width + 0.26, spec.height + 0.45, SLAB_DEPTH + 0.4]} />
                <meshBasicMaterial
                  transparent
                  opacity={0}
                  depthWrite={false}
                  colorWrite={false}
                />
              </mesh>
            </group>
          </group>
        );
      })}

      <lineSegments geometry={setup.beams.geometry}>
        <primitive object={setup.beamMaterial} attach="material" />
      </lineSegments>

      {Array.from({ length: 6 }).map((_, index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            pulseRefs.current[index] = mesh;
          }}
          material={setup.pulseMaterial}
        >
          <sphereGeometry args={[0.03, 12, 12]} />
        </mesh>
      ))}
    </group>
  );
}
