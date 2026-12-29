"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  COLORS,
  COMPONENTS,
  HEAD_HALO_Y,
  MOSAIC_POS,
  MTP_POS,
  SPINE_X,
  SPINE_Z,
  VISION_POS_FOR_BEAMS,
  VISION_STACK_POS,
  type ChapterId,
} from "./layout";
import {
  createRadialTexture,
  createVisionMosaicTexture,
  smoothstep,
  useDampedNumber,
} from "./helpers";

type SidecarProps = {
  chapterId: ChapterId;
  onSelect: (chapter: ChapterId) => void;
};

const CYAN = new THREE.Color(COLORS.vision);
const CYAN_DIM = new THREE.Color("#123537");

const VIS_SLICES = 24;

/* ——— 24-layer vision tower + mosaic + projector ————————————— */

export function VisionTower({ chapterId, onSelect }: SidecarProps) {
  const level = useDampedNumber(COMPONENTS[chapterId].vision, 4.2);
  const stackRef = useRef<THREE.Group>(null);
  const mosaicRef = useRef<THREE.Group>(null);
  const pulseRefs = useRef<Array<THREE.Mesh | null>>([]);

  const setup = useMemo(() => {
    const mosaicTexture = createVisionMosaicTexture();
    const haloTexture = createRadialTexture(
      "rgba(190, 250, 248, 0.66)",
      "rgba(80, 200, 205, 0.16)",
      "rgba(0,0,0,0)",
    );

    const topY = VISION_STACK_POS.y + 0.62;
    const curveMosaic = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(MOSAIC_POS.x + 0.38, MOSAIC_POS.y - 0.08, MOSAIC_POS.z + 0.02),
      new THREE.Vector3(MOSAIC_POS.x + 0.72, MOSAIC_POS.y + 0.26, MOSAIC_POS.z + 0.22),
      new THREE.Vector3(VISION_STACK_POS.x - 0.1, topY, VISION_STACK_POS.z + 0.1),
    );
    const curveIntoSpine = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(
        VISION_STACK_POS.x + 0.1,
        VISION_STACK_POS.y - 0.25,
        VISION_STACK_POS.z + 0.1,
      ),
      new THREE.Vector3(-1.05, 0.62, 0.82),
      VISION_POS_FOR_BEAMS.clone(),
    );

    const positions: number[] = [];
    for (const curve of [curveMosaic, curveIntoSpine]) {
      const points = curve.getPoints(26);
      for (let i = 0; i < points.length - 1; i += 1) {
        positions.push(points[i].x, points[i].y, points[i].z);
        positions.push(points[i + 1].x, points[i + 1].y, points[i + 1].z);
      }
    }
    const beamGeometry = new THREE.BufferGeometry();
    beamGeometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));

    const projectorRings = [0.3, 0.62].map((t) => {
      const position = curveIntoSpine.getPoint(t);
      const tangent = curveIntoSpine.getTangent(t).normalize();
      const quaternion = new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 0, 1),
        tangent,
      );
      return { position, quaternion };
    });

    const materials = {
      mosaic: new THREE.MeshBasicMaterial({
        map: mosaicTexture,
        color: "#d3fbf7",
        transparent: true,
        opacity: 0.8,
        toneMapped: false,
      }),
      slice: new THREE.MeshStandardMaterial({
        color: CYAN,
        emissive: "#5fe3dc",
        emissiveIntensity: 0.8,
        roughness: 0.28,
        metalness: 0.5,
        transparent: true,
        opacity: 0.92,
      }),
      glass: new THREE.MeshStandardMaterial({
        color: CYAN,
        emissive: "#7fe3dc",
        emissiveIntensity: 0.5,
        roughness: 0.12,
        metalness: 0.72,
        flatShading: true,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      }),
      beam: new THREE.LineBasicMaterial({
        color: COLORS.vision,
        transparent: true,
        opacity: 0.14,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
      pulse: new THREE.MeshBasicMaterial({
        color: "#d8fffb",
        transparent: true,
        opacity: 0.5,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
      halo: new THREE.SpriteMaterial({
        map: haloTexture,
        color: "#7fe3dc",
        transparent: true,
        opacity: 0.06,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
      projector: new THREE.MeshStandardMaterial({
        color: CYAN,
        emissive: "#5fe3dc",
        emissiveIntensity: 0.8,
        roughness: 0.3,
        metalness: 0.6,
      }),
    };

    return {
      mosaicTexture,
      haloTexture,
      beamGeometry,
      curves: [curveMosaic, curveIntoSpine],
      projectorRings,
      ringGeometry: new THREE.TorusGeometry(1, 0.065, 8, 32),
      materials,
    };
  }, []);

  useEffect(() => {
    return () => {
      setup.mosaicTexture.dispose();
      setup.haloTexture.dispose();
      setup.beamGeometry.dispose();
      setup.ringGeometry.dispose();
      Object.values(setup.materials).forEach((material) => material.dispose());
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
    const boost = Math.pow(eased, 4);
    const m = setup.materials;

    m.slice.color.lerpColors(CYAN_DIM, CYAN, eased);
    m.slice.emissiveIntensity = 0.12 + eased * 1.1 + boost * 0.42;
    m.glass.color.lerpColors(CYAN_DIM, CYAN, eased);
    m.glass.emissiveIntensity = 0.1 + eased * 0.85;
    m.glass.opacity = 0.2 + eased * 0.28;
    m.mosaic.opacity = 0.26 + value * 0.74;
    m.beam.opacity = 0.01 + value * 0.34;
    m.pulse.opacity = 0.03 + value * 0.68;
    m.halo.opacity = 0.008 + value * 0.12;
    m.projector.emissiveIntensity = 0.16 + eased * 0.95 + boost * 0.3;
    m.projector.color.lerpColors(CYAN_DIM, CYAN, eased);

    if (stackRef.current) {
      stackRef.current.rotation.y += delta * (0.08 + value * 0.3);
      stackRef.current.position.y =
        VISION_STACK_POS.y + Math.sin(time * 0.7 + 0.4) * 0.02 * (0.4 + value);
      stackRef.current.scale.setScalar(0.93 + Math.min(1, value) * 0.07);
    }
    if (mosaicRef.current) {
      mosaicRef.current.position.y = MOSAIC_POS.y + Math.sin(time * 0.6 + 1.4) * 0.022;
    }

    pulseRefs.current.forEach((mesh, index) => {
      if (!mesh) return;
      const curve = setup.curves[index < 2 ? 0 : 1];
      const t =
        (time * 0.26 + (index < 2 ? index * 0.45 : (index - 2) * 0.46 + 0.2)) % 1;
      curve.getPoint(t, mesh.position);
      mesh.scale.setScalar(0.55 + value * 0.6);
    });
  });

  return (
    <group
      onClick={(event) => {
        event.stopPropagation();
        onSelect("sidecars");
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "";
      }}
    >
      {/* Image mosaic */}
      <group ref={mosaicRef} position={MOSAIC_POS} rotation-y={0.2}>
        <mesh position={[0, 0, -0.035]}>
          <boxGeometry args={[1.0, 1.0, 0.05]} />
          <meshStandardMaterial color="#0b1418" roughness={0.4} metalness={0.62} />
        </mesh>
        <mesh position={[0, 0, 0.002]}>
          <planeGeometry args={[0.92, 0.92]} />
          <primitive object={setup.materials.mosaic} attach="material" />
        </mesh>
        <mesh position={[0, 0, -0.2]}>
          <boxGeometry args={[0.96, 0.96, 0.04]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
        <mesh>
          <boxGeometry args={[1.4, 1.4, 0.6]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>

      {/* 24-layer ViT stack */}
      <group ref={stackRef} position={VISION_STACK_POS}>
        <sprite position={[0, 0.1, -0.3]} scale={[2.5, 2.9, 1]} material={setup.materials.halo} />
        <mesh scale={[0.46, 2.55, 0.46]}>
          <octahedronGeometry args={[0.18, 0]} />
          <primitive object={setup.materials.glass} attach="material" />
        </mesh>
        {Array.from({ length: VIS_SLICES }).map((_, i) => {
          const t = i / (VIS_SLICES - 1);
          const radius = 0.3 - t * 0.1;
          return (
            <mesh
              key={i}
              position={[0, -0.62 + t * 1.24, 0]}
              rotation-x={Math.PI / 2}
              scale={[radius, radius, 0.7]}
              geometry={setup.ringGeometry}
            >
              <primitive object={setup.materials.slice} attach="material" />
            </mesh>
          );
        })}
        <mesh>
          <sphereGeometry args={[0.06, 16, 16]} />
          <meshBasicMaterial color={CYAN_BRIGHT} toneMapped={false} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.95, 1.7, 0.95]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>

      {/* Two projector rings on the beam into the spine */}
      {setup.projectorRings.map((ring, index) => (
        <mesh
          key={index}
          position={ring.position}
          quaternion={ring.quaternion}
          material={setup.materials.projector}
        >
          <torusGeometry args={[0.12 - index * 0.02, 0.013, 10, 36]} />
        </mesh>
      ))}

      <lineSegments geometry={setup.beamGeometry} material={setup.materials.beam} />

      {Array.from({ length: 4 }).map((_, index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            pulseRefs.current[index] = mesh;
          }}
          position={[MOSAIC_POS.x, MOSAIC_POS.y, MOSAIC_POS.z]}
          material={setup.materials.pulse}
        >
          <sphereGeometry args={[0.026, 10, 10]} />
        </mesh>
      ))}
    </group>
  );
}

const CYAN_BRIGHT = new THREE.Color("#d6fdf9");

/* ——— One-layer MTP head: heavy pink drafter at the crown ————— */

const MTP_BLADES = 256;
const MTP_GEMS: Array<[number, number, number]> = [
  [0.58, 0.2, 0.0],
  [0.78, 0.34, -0.03],
  [0.94, 0.45, -0.06],
];

const PINK_BASE = new THREE.Color(COLORS.speculation);
const GEM_DIM = new THREE.Color("#432432");
const GEM_BASE = new THREE.Color("#ffe0eb");

export function MtpHead({ chapterId, onSelect }: SidecarProps) {
  const level = useDampedNumber(COMPONENTS[chapterId].mtp, 4.2);
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Group>(null);
  const bladesRef = useRef<THREE.InstancedMesh>(null);
  const gemRefs = useRef<Array<THREE.Group | null>>([]);
  const pulseRefs = useRef<Array<THREE.Mesh | null>>([]);

  const setup = useMemo(() => {
    const haloTexture = createRadialTexture(
      "rgba(255, 190, 218, 0.7)",
      "rgba(214, 112, 150, 0.16)",
      "rgba(0,0,0,0)",
    );

    const topPoint = new THREE.Vector3(SPINE_X, HEAD_HALO_Y + 0.02, SPINE_Z);
    const curves = [-0.16, 0, 0.16].map((offset) => {
      const start = topPoint.clone().add(new THREE.Vector3(offset * 0.3, 0, 0));
      const end = MTP_POS.clone().add(new THREE.Vector3(-0.56, -0.08 + offset, 0.02));
      const mid = start.clone().lerp(end, 0.5);
      mid.y += 0.26;
      mid.z += 0.16;
      return new THREE.QuadraticBezierCurve3(start, mid, end);
    });

    const positions: number[] = [];
    curves.forEach((curve) => {
      const pts = curve.getPoints(22);
      for (let i = 0; i < pts.length - 1; i += 1) {
        positions.push(pts[i].x, pts[i].y, pts[i].z);
        positions.push(pts[i + 1].x, pts[i + 1].y, pts[i + 1].z);
      }
    });
    const lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));

    const materials = {
      pink: new THREE.MeshStandardMaterial({
        color: PINK_BASE,
        emissive: "#ff7fae",
        emissiveIntensity: 0.9,
        roughness: 0.26,
        metalness: 0.56,
        transparent: true,
        opacity: 0.92,
      }),
      wire: new THREE.MeshBasicMaterial({
        color: "#ffd0e1",
        transparent: true,
        opacity: 0.5,
        toneMapped: false,
      }),
      blade: new THREE.MeshBasicMaterial({
        color: "#ffb1cc",
        transparent: true,
        opacity: 0.4,
        toneMapped: false,
      }),
      gem: new THREE.MeshBasicMaterial({
        color: "#ffd3e3",
        transparent: true,
        opacity: 0.8,
        toneMapped: false,
      }),
      line: new THREE.LineBasicMaterial({
        color: COLORS.speculation,
        transparent: true,
        opacity: 0.2,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
      halo: new THREE.SpriteMaterial({
        map: haloTexture,
        color: "#ff9dbf",
        transparent: true,
        opacity: 0.06,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
      pulse: new THREE.MeshBasicMaterial({
        color: "#ffd3e3",
        transparent: true,
        opacity: 0.7,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    };

    return {
      haloTexture,
      curves,
      lineGeometry,
      gemGeometry: new THREE.OctahedronGeometry(1, 0),
      startPoint: topPoint,
      materials,
      gemColor: new THREE.Color(),
    };
  }, []);

  useEffect(() => {
    return () => {
      setup.haloTexture.dispose();
      setup.lineGeometry.dispose();
      setup.gemGeometry.dispose();
      Object.values(setup.materials).forEach((material) => material.dispose());
    };
  }, [setup]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "";
    };
  }, []);

  useLayoutEffect(() => {
    const blades = bladesRef.current;
    if (!blades) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < MTP_BLADES; i += 1) {
      const angle = (i / MTP_BLADES) * Math.PI * 2;
      const radius = 0.7 + (i % 2 === 0 ? 0 : 0.024);
      dummy.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
      dummy.rotation.set(0, -angle, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      blades.setMatrixAt(i, dummy.matrix);
    }
    blades.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    const value = level.current;
    const eased = smoothstep(value);
    const boost = Math.pow(eased, 4);
    const m = setup.materials;

    m.pink.emissiveIntensity = 0.1 + eased * 1.05 + boost * 0.45;
    m.wire.opacity = 0.08 + eased * 0.55;
    m.blade.opacity = 0.1 + eased * 0.62;
    m.gem.opacity = 0.15 + eased * 0.8;
    m.gem.color.lerpColors(GEM_DIM, GEM_BASE, eased);
    m.line.opacity = 0.05 + eased * 0.52;
    m.halo.opacity = 0.006 + value * 0.14;
    m.pulse.opacity = 0.04 + value * 0.72;

    if (groupRef.current) {
      groupRef.current.position.y = MTP_POS.y + Math.sin(time * 0.65) * 0.04 * (0.35 + value);
      groupRef.current.scale.setScalar(0.92 + Math.min(1, value) * 0.08);
    }
    if (ringRef.current) {
      ringRef.current.rotation.y += delta * (0.14 + value * 0.42);
    }

    gemRefs.current.forEach((gem, index) => {
      if (!gem) return;
      gem.position.y = MTP_GEMS[index][1] + Math.sin(time * 0.9 + index * 0.8) * 0.035;
      gem.rotation.y += delta * (0.28 + value * 0.55) * (index % 2 === 0 ? 1 : -1);
      gem.rotation.x += delta * 0.12;
      gem.scale.setScalar(0.06 - index * 0.008);
    });

    pulseRefs.current.forEach((mesh, index) => {
      if (!mesh) return;
      const curve = setup.curves[index % setup.curves.length];
      const t = (time * 0.26 + index * 0.34) % 1;
      curve.getPoint(t, mesh.position);
      mesh.scale.setScalar(0.55 + value * 0.58);
    });
  });

  return (
    <group>
      <lineSegments geometry={setup.lineGeometry} material={setup.materials.line} />

      {[0, 1, 2].map((index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            pulseRefs.current[index] = mesh;
          }}
          position={setup.startPoint}
          material={setup.materials.pulse}
        >
          <sphereGeometry args={[0.026, 10, 10]} />
        </mesh>
      ))}

      <group
        ref={groupRef}
        position={MTP_POS}
        onClick={(event) => {
          event.stopPropagation();
          onSelect("sidecars");
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
        }}
      >
        <sprite position={[0.12, 0.08, 0]} scale={[2.6, 2.6, 1]} material={setup.materials.halo} />

        {/* One physical layer, 256 stored experts — a heavy ghost crown */}
        <instancedMesh
          ref={bladesRef}
          args={[undefined, undefined, MTP_BLADES]}
          frustumCulled={false}
        >
          <boxGeometry args={[0.007, 0.07, 0.022]} />
          <primitive object={setup.materials.blade} attach="material" />
        </instancedMesh>

        <group ref={ringRef}>
          <mesh rotation-x={Math.PI / 2} material={setup.materials.pink}>
            <torusGeometry args={[0.44, 0.03, 14, 64]} />
          </mesh>
          <mesh rotation-x={Math.PI / 2} material={setup.materials.wire}>
            <torusGeometry args={[0.38, 0.01, 8, 48]} />
          </mesh>
          <mesh material={setup.materials.wire}>
            <torusGeometry args={[0.44, 0.009, 8, 48]} />
          </mesh>
          <mesh rotation-y={Math.PI / 2} material={setup.materials.wire}>
            <torusGeometry args={[0.44, 0.009, 8, 48]} />
          </mesh>
          <mesh>
            <octahedronGeometry args={[0.1, 0]} />
            <meshBasicMaterial color="#ffe0eb" toneMapped={false} />
          </mesh>
        </group>

        {/* Draft tokens trailing from the drafter */}
        {MTP_GEMS.map(([x, y, z], index) => (
          <group
            key={index}
            ref={(group) => {
              gemRefs.current[index] = group;
            }}
            position={[x, y, z]}
          >
            <mesh geometry={setup.gemGeometry} material={setup.materials.gem} />
          </group>
        ))}

        <mesh position={[0.25, 0.1, 0]}>
          <sphereGeometry args={[1.05, 12, 12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>
    </group>
  );
}
