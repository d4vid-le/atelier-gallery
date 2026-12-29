"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  ARENAS,
  COMPONENTS,
  DAIS_RADIUS,
  DAIS_X,
  DAIS_Z,
  GLOBE_C,
  GROUND_Y,
  type ChapterId,
} from "./layout";
import { createRadialTexture, smoothstep, useDampedNumber } from "./helpers";

type BaseProps = {
  chapterId: ChapterId;
  onSelect: (chapter: ChapterId) => void;
};

const RIM_TICKS = 60;
const GLYPH_DIM = new THREE.Color("#5d6470");
const GLYPH_LIT = new THREE.Color("#f1ece0");

function ArenaGlyph({
  id,
  material,
}: {
  id: (typeof ARENAS)[number]["id"];
  material: THREE.Material;
}) {
  if (id === "pusht") {
    return (
      <group>
        <mesh position={[0, 0.14, 0]} material={material}>
          <boxGeometry args={[0.46, 0.11, 0.1]} />
        </mesh>
        <mesh position={[0, -0.05, 0]} material={material}>
          <boxGeometry args={[0.12, 0.3, 0.1]} />
        </mesh>
      </group>
    );
  }
  if (id === "cube") {
    return (
      <mesh rotation={[0.5, 0.65, 0.12]} material={material}>
        <boxGeometry args={[0.3, 0.3, 0.3]} />
      </mesh>
    );
  }
  if (id === "tworoom") {
    return (
      <group>
        <mesh position={[-0.16, 0, 0]} material={material}>
          <boxGeometry args={[0.2, 0.09, 0.26]} />
        </mesh>
        <mesh position={[0.16, 0, 0]} material={material}>
          <boxGeometry args={[0.2, 0.09, 0.26]} />
        </mesh>
        <mesh position={[-0.12, 0.1, 0.03]} material={material}>
          <sphereGeometry args={[0.055, 12, 12]} />
        </mesh>
      </group>
    );
  }
  return (
    <group>
      <mesh position={[-0.1, 0.04, 0]} rotation-z={0.95} material={material}>
        <cylinderGeometry args={[0.032, 0.032, 0.3, 8]} />
      </mesh>
      <mesh position={[0.09, 0.02, 0]} rotation-z={-0.75} material={material}>
        <cylinderGeometry args={[0.032, 0.032, 0.3, 8]} />
      </mesh>
      <mesh position={[0, -0.08, 0]} material={material}>
        <sphereGeometry args={[0.055, 12, 12]} />
      </mesh>
      <mesh position={[0.2, 0.12, 0]} rotation-x={Math.PI / 2} material={material}>
        <torusGeometry args={[0.085, 0.018, 8, 24]} />
      </mesh>
    </group>
  );
}

export function Base({ chapterId, onSelect }: BaseProps) {
  const ticksRef = useRef<THREE.InstancedMesh>(null);
  const glyphRefs = useRef<Array<THREE.Group | null>>([]);
  const arenasLevel = useDampedNumber(COMPONENTS[chapterId].arenas, 4.2);

  const setup = useMemo(() => {
    const poolTexture = createRadialTexture(
      "rgba(86, 108, 190, 0.34)",
      "rgba(44, 36, 86, 0.2)",
      "rgba(0,0,0,0)",
    );
    const wellTexture = createRadialTexture(
      "rgba(220, 240, 250, 0.5)",
      "rgba(127, 227, 220, 0.16)",
      "rgba(0,0,0,0)",
    );
    const puck = new THREE.MeshStandardMaterial({
      color: "#0d1017",
      roughness: 0.5,
      metalness: 0.5,
    });
    const ring = new THREE.MeshStandardMaterial({
      color: "#d7d2c6",
      emissive: "#7fe3dc",
      emissiveIntensity: 0.3,
      roughness: 0.3,
      metalness: 0.6,
    });
    const glyph = new THREE.MeshStandardMaterial({
      color: "#d9d4c8",
      emissive: "#56cfc9",
      emissiveIntensity: 0.3,
      roughness: 0.32,
      metalness: 0.55,
    });
    return { poolTexture, wellTexture, puck, ring, glyph };
  }, []);

  useEffect(() => {
    return () => {
      setup.poolTexture.dispose();
      setup.wellTexture.dispose();
      setup.puck.dispose();
      setup.ring.dispose();
      setup.glyph.dispose();
    };
  }, [setup]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "";
    };
  }, []);

  useLayoutEffect(() => {
    const ticks = ticksRef.current;
    if (!ticks) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < RIM_TICKS; i += 1) {
      const angle = (i / RIM_TICKS) * Math.PI * 2;
      const radius = DAIS_RADIUS - 0.34;
      const major = i % 5 === 0;
      dummy.position.set(
        DAIS_X + Math.cos(angle) * radius,
        0.006,
        DAIS_Z + Math.sin(angle) * radius,
      );
      dummy.rotation.set(0, Math.PI / 2 - angle, 0);
      dummy.scale.set(0.012, 0.004, major ? 0.24 : 0.11);
      dummy.updateMatrix();
      ticks.setMatrixAt(i, dummy.matrix);
    }
    ticks.instanceMatrix.needsUpdate = true;
  }, []);

  useFrame((state) => {
    const time = state.clock.elapsedTime;
    const value = arenasLevel.current;
    const eased = smoothstep(Math.min(1, value));
    setup.ring.emissiveIntensity = 0.12 + eased * 1.15;
    setup.glyph.emissiveIntensity = 0.08 + eased * 1.25;
    setup.glyph.color.lerpColors(GLYPH_DIM, GLYPH_LIT, eased);
    glyphRefs.current.forEach((group, index) => {
      if (!group) return;
      group.rotation.y = time * (0.16 + eased * 0.5) * (index % 2 === 0 ? 1 : -1);
      group.position.y = 0.66 + Math.sin(time * 0.8 + index * 1.3) * 0.035 * (0.3 + eased);
      group.scale.setScalar(0.9 + eased * 0.16);
    });
  });

  return (
    <group>
      {/* Pool of light beneath the observatory */}
      <mesh rotation-x={-Math.PI / 2} position={[DAIS_X, GROUND_Y, DAIS_Z]}>
        <planeGeometry args={[36, 36]} />
        <meshBasicMaterial
          map={setup.poolTexture}
          transparent
          opacity={0.95}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Observatory floor */}
      <mesh position={[DAIS_X, -0.1, DAIS_Z]}>
        <cylinderGeometry args={[DAIS_RADIUS, DAIS_RADIUS + 0.08, 0.2, 128]} />
        <meshStandardMaterial
          color="#0b0c11"
          roughness={0.56}
          metalness={0.38}
          envMapIntensity={0.35}
        />
      </mesh>
      <mesh position={[DAIS_X, -0.012, DAIS_Z]}>
        <cylinderGeometry args={[DAIS_RADIUS - 0.14, DAIS_RADIUS - 0.14, 0.028, 128]} />
        <meshStandardMaterial
          color="#101218"
          roughness={0.52}
          metalness={0.36}
          envMapIntensity={0.35}
        />
      </mesh>
      <mesh position={[DAIS_X, 0.004, DAIS_Z]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[DAIS_RADIUS - 0.02, 0.014, 10, 180]} />
        <meshStandardMaterial
          color="#8c8373"
          roughness={0.32}
          metalness={0.74}
          envMapIntensity={0.5}
          emissive="#d6c8a8"
          emissiveIntensity={0.1}
        />
      </mesh>
      <mesh position={[DAIS_X, 0.006, DAIS_Z]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[DAIS_RADIUS - 0.62, 0.006, 8, 160]} />
        <meshBasicMaterial color="#7f7c83" transparent opacity={0.32} toneMapped={false} />
      </mesh>

      {/* 60 rim ticks */}
      <instancedMesh ref={ticksRef} args={[undefined, undefined, RIM_TICKS]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="#9d978b" transparent opacity={0.82} toneMapped={false} />
      </instancedMesh>

      {/* Well beneath the latent globe */}
      <mesh rotation-x={-Math.PI / 2} position={[GLOBE_C.x, 0.008, GLOBE_C.z]}>
        <planeGeometry args={[5.6, 5.6]} />
        <meshBasicMaterial
          map={setup.wellTexture}
          transparent
          opacity={0.55}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[GLOBE_C.x, 0.012, GLOBE_C.z]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[1.95, 0.009, 8, 96]} />
        <meshBasicMaterial color="#bfe9e4" transparent opacity={0.32} toneMapped={false} />
      </mesh>
      <mesh position={[GLOBE_C.x, 0.012, GLOBE_C.z]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[2.48, 0.006, 8, 96]} />
        <meshBasicMaterial color="#a9a29a" transparent opacity={0.22} toneMapped={false} />
      </mesh>

      {/* Four arena pucks */}
      {ARENAS.map((arena, index) => (
        <group
          key={arena.id}
          position={[arena.pos[0], 0, arena.pos[2]]}
          onClick={(event) => {
            event.stopPropagation();
            onSelect("arenas");
          }}
          onPointerOver={(event) => {
            event.stopPropagation();
            document.body.style.cursor = "pointer";
          }}
          onPointerOut={() => {
            document.body.style.cursor = "";
          }}
        >
          <mesh position={[0, 0.07, 0]} material={setup.puck}>
            <cylinderGeometry args={[0.46, 0.52, 0.14, 48]} />
          </mesh>
          <mesh position={[0, 0.15, 0]} rotation-x={Math.PI / 2} material={setup.ring}>
            <torusGeometry args={[0.4, 0.014, 10, 56]} />
          </mesh>
          <mesh position={[0, 0.15, 0]} rotation-x={Math.PI / 2} material={setup.ring}>
            <torusGeometry args={[0.24, 0.008, 8, 40]} />
          </mesh>
          <group
            ref={(group) => {
              glyphRefs.current[index] = group;
            }}
            position={[0, 0.66, 0]}
          >
            <ArenaGlyph id={arena.id} material={setup.glyph} />
          </group>
          <mesh position={[0, 0.38, 0]}>
            <sphereGeometry args={[0.62, 10, 10]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
