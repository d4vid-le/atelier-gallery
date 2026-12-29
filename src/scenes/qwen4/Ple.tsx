"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  COMPONENT_EMPHASIS,
  DAIS_TOP,
  PLE_CENTER,
  PLE_LAYER,
  PLE_ROTATION,
  PLE_SIZE,
  STATION_RADIUS,
  layerY,
  type ChapterId,
  type QwenHoverHandler,
} from "./layout";
import {
  createPleTexture,
  createRadialTexture,
  smoothstep,
  useDampedNumber,
} from "./helpers";

type PleProps = {
  chapterId: ChapterId;
  onSelect: (chapter: ChapterId) => void;
  onHover?: QwenHoverHandler;
};

const SLAB_BASE = new THREE.Color("#0e1614");
const SLAB_DIM = new THREE.Color("#070b0a");
const FRAME_BASE = new THREE.Color("#1c2a25");
const FRAME_DIM = new THREE.Color("#0e1412");
const BEAM_TARGET = new THREE.Vector3(-0.1, layerY(PLE_LAYER) + 0.03, STATION_RADIUS + 0.27);

export function PleLibrary({ chapterId, onSelect, onHover }: PleProps) {
  const emphasis = COMPONENT_EMPHASIS[chapterId].ple;
  const level = useDampedNumber(emphasis, 4.2);
  const groupRef = useRef<THREE.Group>(null);

  const textures = useMemo(
    () => ({
      face: createPleTexture(),
      halo: createRadialTexture(
        "rgba(158, 255, 216, 0.62)",
        "rgba(72, 196, 150, 0.14)",
        "rgba(0,0,0,0)",
      ),
    }),
    [],
  );

  const materials = useMemo(() => {
    const slab = new THREE.MeshStandardMaterial({
      color: "#0e1614",
      roughness: 0.38,
      metalness: 0.72,
      emissive: "#3fae85",
      emissiveIntensity: 0.01,
      envMapIntensity: 0.35,
    });
    const frame = new THREE.MeshStandardMaterial({
      color: "#1c2a25",
      roughness: 0.36,
      metalness: 0.74,
      emissive: "#3fae85",
      emissiveIntensity: 0.01,
      envMapIntensity: 0.35,
    });
    const plinth = new THREE.MeshStandardMaterial({
      color: "#0d0e12",
      roughness: 0.55,
      metalness: 0.4,
      envMapIntensity: 0.3,
    });
    const face = new THREE.MeshBasicMaterial({
      map: textures.face,
      color: "#c8f9e3",
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    const halo = new THREE.SpriteMaterial({
      map: textures.halo,
      color: "#7fe8c0",
      transparent: true,
      opacity: 0.025,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    return { slab, frame, plinth, face, halo };
  }, [textures]);

  useEffect(() => {
    return () => {
      textures.face.dispose();
      textures.halo.dispose();
      Object.values(materials).forEach((material) => material.dispose());
    };
  }, [materials, textures]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "";
    };
  }, []);

  useFrame(() => {
    const value = level.current;
    const eased = smoothstep(value);

    materials.slab.color.lerpColors(SLAB_DIM, SLAB_BASE, eased);
    materials.slab.emissiveIntensity = 0.004 + eased * 0.03;
    materials.frame.color.lerpColors(FRAME_DIM, FRAME_BASE, eased);
    materials.frame.emissiveIntensity = 0.004 + eased * 0.04;
    materials.face.opacity = 0.2 + value * 0.72;
    materials.halo.opacity = 0.004 + value * 0.04;

    if (groupRef.current) {
      const scale = 0.94 + Math.min(1, value) * 0.06;
      groupRef.current.scale.setScalar(scale);
    }
  });

  const { width, height, depth, slabs } = PLE_SIZE;
  const pitch = height / slabs;
  const slabHeight = pitch * 0.64;

  return (
    <group
      position={PLE_CENTER}
      rotation-y={PLE_ROTATION}
      onClick={(event) => {
        event.stopPropagation();
        onSelect("ple");
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        document.body.style.cursor = "pointer";
        onHover?.({
          label: "n-gram library · docked at layer 2",
          color: "#6de3ae",
          position: [PLE_CENTER.x, PLE_CENTER.y + PLE_SIZE.height / 2 + 0.14, PLE_CENTER.z],
        });
      }}
      onPointerOut={() => {
        document.body.style.cursor = "";
        onHover?.(null);
      }}
    >
      <group ref={groupRef}>
        <sprite
          position={[0.05, 0.05, -0.6]}
          scale={[2.8, 2.5, 1]}
          material={materials.halo}
        />

        {Array.from({ length: slabs }).map((_, index) => (
          <mesh
            key={index}
            position={[0, -height / 2 + pitch * (index + 0.5), 0]}
          >
            <boxGeometry args={[width - 0.06, slabHeight, depth]} />
            <primitive object={materials.slab} attach="material" />
          </mesh>
        ))}

        <mesh position={[0, 0, depth / 2 + 0.007]}>
          <planeGeometry args={[width - 0.1, height - 0.08]} />
          <primitive object={materials.face} attach="material" />
        </mesh>

        <mesh position={[-(width / 2 + 0.028), 0, 0]}>
          <boxGeometry args={[0.034, height + 0.07, depth + 0.05]} />
          <primitive object={materials.frame} attach="material" />
        </mesh>
        <mesh position={[width / 2 + 0.028, 0, 0]}>
          <boxGeometry args={[0.034, height + 0.07, depth + 0.05]} />
          <primitive object={materials.frame} attach="material" />
        </mesh>
        <mesh position={[0, height / 2 + 0.018, 0]}>
          <boxGeometry args={[width + 0.09, 0.036, depth + 0.06]} />
          <primitive object={materials.frame} attach="material" />
        </mesh>
        <mesh position={[0, -height / 2 - 0.018, 0]}>
          <boxGeometry args={[width + 0.09, 0.036, depth + 0.06]} />
          <primitive object={materials.frame} attach="material" />
        </mesh>

        <mesh position={[0, -height / 2 - 0.078, 0]}>
          <boxGeometry args={[width + 0.24, 0.09, depth + 0.18]} />
          <primitive object={materials.plinth} attach="material" />
        </mesh>

        <mesh>
          <boxGeometry args={[width + 0.35, height + 0.45, depth + 0.45]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

export function PleBeams({ chapterId }: { chapterId: ChapterId }) {
  const emphasis = COMPONENT_EMPHASIS[chapterId].ple;
  const level = useDampedNumber(emphasis, 4.2);
  const pulseRefs = useRef<Array<THREE.Mesh | null>>([]);

  const { curves, geometry, material, pulseMaterial } = useMemo(() => {
    const yAxis = new THREE.Vector3(0, 1, 0);
    const builtCurves: THREE.QuadraticBezierCurve3[] = [];
    const positions: number[] = [];
    const grid = 3;

    for (let row = 0; row < grid; row += 1) {
      for (let col = 0; col < grid; col += 1) {
        const gx = col / (grid - 1) - 0.5;
        const gy = row / (grid - 1) - 0.5;
        const start = new THREE.Vector3(
          gx * (PLE_SIZE.width - 0.44),
          gy * (PLE_SIZE.height - 0.42),
          PLE_SIZE.depth / 2 + 0.03,
        );
        start.applyAxisAngle(yAxis, PLE_ROTATION).add(PLE_CENTER);

        const target = BEAM_TARGET.clone();
        const mid = start.clone().lerp(target, 0.52);
        mid.y += 0.2 + (col / (grid - 1)) * 0.14;
        mid.x -= 0.08;
        const curve = new THREE.QuadraticBezierCurve3(start, mid, target);
        builtCurves.push(curve);

        const points = curve.getPoints(26);
        for (let i = 0; i < points.length - 1; i += 1) {
          positions.push(points[i].x, points[i].y, points[i].z);
          positions.push(points[i + 1].x, points[i + 1].y, points[i + 1].z);
        }
      }
    }

    const beamGeometry = new THREE.BufferGeometry();
    beamGeometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3),
    );

    const beamMaterial = new THREE.LineBasicMaterial({
      color: "#6de3ae",
      transparent: true,
      opacity: 0.1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });

    const pulse = new THREE.MeshBasicMaterial({
      color: "#c9ffe4",
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });

    return {
      curves: builtCurves,
      geometry: beamGeometry,
      material: beamMaterial,
      pulseMaterial: pulse,
    };
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
      pulseMaterial.dispose();
    };
  }, [geometry, material, pulseMaterial]);

  useFrame((state) => {
    const time = state.clock.elapsedTime;
    const value = level.current;
    material.opacity = 0.006 + value * 0.1;
    pulseMaterial.opacity = 0.015 + value * 0.4;

    pulseRefs.current.forEach((mesh, index) => {
      if (!mesh) return;
      const curve = curves[(index * 3 + 2) % curves.length];
      const t = (time * 0.3 + index * 0.29) % 1;
      mesh.position.copy(curve.getPoint(t));
      mesh.scale.setScalar(0.55 + value * 0.65);
    });
  });

  return (
    <group>
      <lineSegments geometry={geometry}>
        <primitive object={material} attach="material" />
      </lineSegments>
      {[0, 1, 2, 3].map((index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            pulseRefs.current[index] = mesh;
          }}
          material={pulseMaterial}
        >
          <sphereGeometry args={[0.032, 12, 12]} />
        </mesh>
      ))}
    </group>
  );
}

// A quiet inlaid conduit on the plinth surface that ties the n-gram slab to the foot of
// layer 2's station, so the lookup table reads as wired into the tower rather than adrift.
export function PleConduit({ chapterId }: { chapterId: ChapterId }) {
  const emphasis = COMPONENT_EMPHASIS[chapterId].ple;
  const level = useDampedNumber(emphasis, 4.2);
  const pulseRefs = useRef<Array<THREE.Mesh | null>>([]);

  const { curve, geometry, material, nodeMaterial, pulseMaterial } = useMemo(() => {
    const y = DAIS_TOP + 0.006;
    const path = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(PLE_CENTER.x + 0.06, y, PLE_CENTER.z - 0.1),
        new THREE.Vector3(-1.06, y, 2.3),
        new THREE.Vector3(-0.62, y, 2.16),
        new THREE.Vector3(-0.16, y, 1.9),
      ],
      false,
      "centripetal",
      0.5,
    );
    return {
      curve: path,
      geometry: new THREE.TubeGeometry(path, 44, 0.012, 6, false),
      material: new THREE.MeshBasicMaterial({
        color: "#59d6a0",
        transparent: true,
        opacity: 0.3,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
      nodeMaterial: new THREE.MeshBasicMaterial({
        color: "#b9ffe0",
        transparent: true,
        opacity: 0.7,
        toneMapped: false,
      }),
      pulseMaterial: new THREE.MeshBasicMaterial({
        color: "#d6ffec",
        transparent: true,
        opacity: 0.5,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    };
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
      nodeMaterial.dispose();
      pulseMaterial.dispose();
    };
  }, [geometry, material, nodeMaterial, pulseMaterial]);

  useFrame((state) => {
    const time = state.clock.elapsedTime;
    const value = level.current;
    const eased = smoothstep(value);
    material.opacity = 0.12 + eased * 0.46;
    nodeMaterial.opacity = 0.3 + eased * 0.55;
    pulseMaterial.opacity = 0.12 + value * 0.62;
    pulseRefs.current.forEach((mesh, index) => {
      if (!mesh) return;
      const t = (time * 0.16 + index * 0.5) % 1;
      mesh.position.copy(curve.getPointAt(t));
      mesh.position.y += 0.022;
    });
  });

  return (
    <group>
      <mesh geometry={geometry} material={material} />
      <mesh position={[PLE_CENTER.x + 0.06, DAIS_TOP + 0.018, PLE_CENTER.z - 0.1]} material={nodeMaterial}>
        <sphereGeometry args={[0.042, 14, 14]} />
      </mesh>
      <mesh position={[-0.16, DAIS_TOP + 0.018, 1.9]} material={nodeMaterial}>
        <sphereGeometry args={[0.046, 14, 14]} />
      </mesh>
      {[0, 1].map((index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            pulseRefs.current[index] = mesh;
          }}
          material={pulseMaterial}
        >
          <sphereGeometry args={[0.03, 12, 12]} />
        </mesh>
      ))}
    </group>
  );
}
