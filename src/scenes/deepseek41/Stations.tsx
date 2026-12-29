"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  ACTIVE_EXPERT_OFFSETS,
  CROWN_RADIUS,
  EXPERTS,
  LAYERS,
  MODE_COLORS,
  RING_RADIUS,
  SHARED_RING_RADIUS,
  TOTAL_LAYERS,
  crownEmphasis,
  layerEmphasis,
  type ChapterId,
  type LayerMode,
} from "./layout";
import { smoothstep, useDampedNumber } from "./helpers";

type StationProps = {
  layer: number;
  chapterId: ChapterId;
  onSelect: (chapter: ChapterId) => void;
};

const MODE_BASE: Record<LayerMode, THREE.Color> = {
  swa: new THREE.Color(MODE_COLORS.swa.base),
  full: new THREE.Color(MODE_COLORS.full.base),
  reindex: new THREE.Color(MODE_COLORS.reindex.base),
  reuse: new THREE.Color(MODE_COLORS.reuse.base),
};
const MODE_DIM: Record<LayerMode, THREE.Color> = {
  swa: new THREE.Color(MODE_COLORS.swa.dim),
  full: new THREE.Color(MODE_COLORS.full.dim),
  reindex: new THREE.Color(MODE_COLORS.reindex.dim),
  reuse: new THREE.Color(MODE_COLORS.reuse.dim),
};
const MODE_SHELL_BASE: Record<LayerMode, THREE.Color> = {
  swa: new THREE.Color("#1b383a"),
  full: new THREE.Color("#1b3639"),
  reindex: new THREE.Color("#30253a"),
  reuse: new THREE.Color("#22263d"),
};
const MODE_SHELL_DIM = new THREE.Color("#111219");
const MODE_CORE: Record<LayerMode, THREE.Color> = {
  swa: new THREE.Color("#d6fbf7"),
  full: new THREE.Color("#d6fffb"),
  reindex: new THREE.Color("#ffe2db"),
  reuse: new THREE.Color("#b9c0e4"),
};
const CORE_DIM = new THREE.Color("#2b2d39");
const STRUT_BASE = new THREE.Color("#4c4e58");
const STRUT_DIM = new THREE.Color("#191a21");

const SPOKE_COUNT = 14;

export function LayerStation({ layer, chapterId, onSelect }: StationProps) {
  const meta = useMemo(() => LAYERS[layer], [layer]);
  const mode = meta.mode;
  const color = MODE_COLORS[mode];
  const target = layerEmphasis(layer, chapterId);
  const [hovered, setHovered] = useState(false);
  const level = useDampedNumber(Math.min(1.12, target + (hovered ? 0.14 : 0)), 4.6);
  const groupRef = useRef<THREE.Group>(null);
  const spinRef = useRef<THREE.Group>(null);

  const isIris = mode === "full" || mode === "reindex";
  const isSwa = mode === "swa";
  const isReuse = mode === "reuse";

  const materials = useMemo(() => {
    const shell = new THREE.MeshStandardMaterial({
      color: "#15161f",
      emissive: color.glow,
      emissiveIntensity: 0.1,
      roughness: 0.26,
      metalness: 0.86,
    });
    const strip = new THREE.MeshStandardMaterial({
      color: color.base,
      emissive: color.glow,
      emissiveIntensity: 0.9,
      roughness: 0.28,
      metalness: 0.44,
    });
    const accent = new THREE.MeshStandardMaterial({
      color: color.base,
      emissive: color.glow,
      emissiveIntensity: 0.8,
      roughness: 0.26,
      metalness: 0.4,
    });
    const core = new THREE.MeshBasicMaterial({
      color: "#ffffff",
      toneMapped: false,
    });
    const glow = new THREE.MeshBasicMaterial({
      color: color.glow,
      transparent: true,
      opacity: 0.06,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const kvRing = new THREE.MeshBasicMaterial({
      color: "#7fe3dc",
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const strut = new THREE.MeshStandardMaterial({
      color: "#43454f",
      emissive: color.glow,
      emissiveIntensity: 0.08,
      roughness: 0.5,
      metalness: 0.62,
    });
    return { shell, strip, accent, core, glow, kvRing, strut };
  }, [color]);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((material) => material.dispose());
    };
  }, [materials]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "";
    };
  }, []);

  useFrame((_, delta) => {
    const value = level.current;
    const eased = smoothstep(Math.min(1, value));
    const boost = Math.pow(eased, 4);

    materials.shell.color.lerpColors(MODE_SHELL_DIM, MODE_SHELL_BASE[mode], eased);
    materials.shell.emissiveIntensity = 0.03 + eased * 0.24;

    materials.strip.color.lerpColors(MODE_DIM[mode], MODE_BASE[mode], eased);
    materials.strip.emissiveIntensity = 0.16 + eased * 0.95 + boost * 0.5;

    materials.accent.color.lerpColors(MODE_DIM[mode], MODE_BASE[mode], eased);
    materials.accent.emissiveIntensity = 0.12 + eased * 0.78 + boost * 0.25;

    materials.core.color.lerpColors(CORE_DIM, MODE_CORE[mode], eased);
    materials.glow.opacity = 0.004 + eased * 0.026 + boost * 0.05;

    materials.kvRing.opacity = 0.015 + eased * 0.34 + boost * 0.22;

    materials.strut.color.lerpColors(STRUT_DIM, STRUT_BASE, eased);
    materials.strut.emissiveIntensity = 0.03 + eased * 0.26;

    if (groupRef.current) {
      groupRef.current.scale.setScalar(0.9 + Math.min(1, value) * 0.1);
    }
    if (spinRef.current && isIris) {
      spinRef.current.rotation.y -= delta * (0.08 + value * 0.32);
    }
  });

  const handleSelect = (event: { stopPropagation: () => void }) => {
    event.stopPropagation();
    onSelect("csa2");
  };

  const isDecoder = meta.tower === "decoder";

  return (
    <group
      ref={groupRef}
      position={[meta.x, meta.y, meta.z]}
      onClick={handleSelect}
      onPointerOver={(event) => {
        event.stopPropagation();
        setHovered(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = "";
      }}
    >
      {/* Dark metal body */}
      <mesh rotation-x={Math.PI / 2}>
        <torusGeometry args={[RING_RADIUS, 0.05, 22, 76]} />
        <primitive object={materials.shell} attach="material" />
      </mesh>

      {/* Thin emissive mode strip */}
      <mesh rotation-x={Math.PI / 2}>
        <torusGeometry args={[RING_RADIUS + 0.012, 0.017, 12, 96]} />
        <primitive object={materials.strip} attach="material" />
      </mesh>

      {/* Soft halo */}
      <mesh rotation-x={Math.PI / 2}>
        <torusGeometry args={[RING_RADIUS + 0.022, 0.09, 12, 64]} />
        <primitive object={materials.glow} attach="material" />
      </mesh>

      {/* Shared KV conduit ring on every global-attention layer */}
      {!isSwa ? (
        <mesh rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.605, 0.0075, 8, 72]} />
          <primitive object={materials.kvRing} attach="material" />
        </mesh>
      ) : null}

      {/* SWA-only: local window comb */}
      {isSwa ? (
        <group rotation-y={meta.index * 0.35}>
          {Array.from({ length: SPOKE_COUNT }).map((_, k) => {
            const angle = (k / SPOKE_COUNT) * Math.PI * 2;
            return (
              <mesh
                key={k}
                position={[Math.cos(angle) * 0.3, 0, Math.sin(angle) * 0.3]}
                rotation-y={-angle}
              >
                <boxGeometry args={[0.17, 0.014, 0.018]} />
                <primitive object={materials.accent} attach="material" />
              </mesh>
            );
          })}
          <mesh>
            <sphereGeometry args={[0.05, 18, 18]} />
            <primitive object={materials.core} attach="material" />
          </mesh>
        </group>
      ) : null}

      {/* Full / Reindex: indexing iris */}
      {isIris ? (
        <>
          <group ref={spinRef}>
            {Array.from({ length: mode === "full" ? 10 : 8 }).map((_, k) => {
              const count = mode === "full" ? 10 : 8;
              return (
                <group key={k} rotation-y={(k / count) * Math.PI * 2}>
                  <mesh position={[0.285, 0.018, 0]} rotation-z={0.3}>
                    <boxGeometry args={[0.28, 0.014, 0.066]} />
                    <primitive object={materials.accent} attach="material" />
                  </mesh>
                </group>
              );
            })}
          </group>
          <mesh rotation-x={Math.PI / 2}>
            <torusGeometry args={[0.165, 0.012, 10, 56]} />
            <primitive object={materials.accent} attach="material" />
          </mesh>
          <mesh scale={[0.8, 1.32, 0.8]}>
            <octahedronGeometry args={[0.072, 0]} />
            <primitive object={materials.core} attach="material" />
          </mesh>
        </>
      ) : null}

      {/* Reuse: quiet cached lens */}
      {isReuse ? (
        <>
          <mesh rotation-x={Math.PI / 2}>
            <torusGeometry args={[0.25, 0.009, 8, 48]} />
            <primitive object={materials.accent} attach="material" />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.046, 16, 16]} />
            <primitive object={materials.core} attach="material" />
          </mesh>
          <mesh rotation-x={Math.PI / 2}>
            <torusGeometry args={[0.36, 0.008, 8, 48, Math.PI * 1.2]} />
            <primitive object={materials.accent} attach="material" />
          </mesh>
        </>
      ) : null}

      {isDecoder ? (
        <mesh position={[0, -0.115, 0]}>
          <cylinderGeometry args={[0.1, 0.13, 0.035, 18]} />
          <primitive object={materials.shell} attach="material" />
        </mesh>
      ) : null}

      {/* Invisible hit area */}
      <mesh rotation-x={Math.PI / 2}>
        <torusGeometry args={[RING_RADIUS, 0.2, 6, 28]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  );
}

/* ——— Instanced expert crowns ——————————————————————————————— */

const INACTIVE_DIM = new THREE.Color("#15100c");
const INACTIVE_LIT = new THREE.Color("#604327");
const ACTIVE_DIM = new THREE.Color("#5e3d20");
const ACTIVE_BRIGHT = new THREE.Color("#ffc276");
const SHARED_DIM = new THREE.Color("#3e2c1d");
const SHARED_BRIGHT = new THREE.Color("#ffcc8a");

type CrownsProps = {
  chapterId: ChapterId;
  onSelect: (chapter: ChapterId) => void;
};

export function Crowns({ chapterId, onSelect }: CrownsProps) {
  const bladesRef = useRef<THREE.InstancedMesh>(null);
  const sharedRef = useRef<THREE.InstancedMesh>(null);
  const [hoveredLayer, setHoveredLayer] = useState<number | null>(null);

  const levels = useRef<number[]>(Array.from({ length: TOTAL_LAYERS }, () => 0.04));
  const lastLevels = useRef<number[]>(Array.from({ length: TOTAL_LAYERS }, () => -1));
  const hoveredRef = useRef<number | null>(null);
  const activeSets = useMemo(
    () => ACTIVE_EXPERT_OFFSETS.map((layerActive) => new Set(layerActive)),
    [],
  );
  const colors = useMemo(
    () => ({
      inactive: new THREE.Color(),
      active: new THREE.Color(),
      shared: new THREE.Color(),
    }),
    [],
  );

  useLayoutEffect(() => {
    const blades = bladesRef.current;
    const shared = sharedRef.current;
    if (!blades || !shared) return;

    const dummy = new THREE.Object3D();
    let bladeIndex = 0;

    for (let layer = 0; layer < TOTAL_LAYERS; layer += 1) {
      const meta = LAYERS[layer];
      const layerOffset = layer * 0.037;
      for (let expert = 0; expert < EXPERTS; expert += 1) {
        const angle = (expert / EXPERTS) * Math.PI * 2 + layerOffset;
        const radius = CROWN_RADIUS + (expert % 2 === 0 ? 0 : 0.026);
        dummy.position.set(
          meta.x + Math.cos(angle) * radius,
          meta.y + ((expert % 3) - 1) * 0.01,
          meta.z + Math.sin(angle) * radius,
        );
        dummy.rotation.set(0, -angle, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        blades.setMatrixAt(bladeIndex, dummy.matrix);
        blades.setColorAt(bladeIndex, INACTIVE_DIM);
        bladeIndex += 1;
      }

      dummy.position.set(meta.x, meta.y, meta.z);
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      shared.setMatrixAt(layer, dummy.matrix);
      shared.setColorAt(layer, SHARED_DIM);
    }

    blades.instanceMatrix.needsUpdate = true;
    shared.instanceMatrix.needsUpdate = true;
    if (blades.instanceColor) blades.instanceColor.needsUpdate = true;
    if (shared.instanceColor) shared.instanceColor.needsUpdate = true;
  }, []);

  useEffect(() => {
    hoveredRef.current = hoveredLayer;
  }, [hoveredLayer]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "";
    };
  }, []);

  useFrame((_, delta) => {
    const blades = bladesRef.current;
    const shared = sharedRef.current;
    if (!blades || !shared) return;

    let bladesChanged = false;
    let sharedChanged = false;

    for (let layer = 0; layer < TOTAL_LAYERS; layer += 1) {
      const extra = hoveredRef.current === layer ? 0.14 : 0;
      const target = Math.min(1.1, crownEmphasis(layer, chapterId) + extra);
      const next = THREE.MathUtils.damp(levels.current[layer], target, 4.2, delta);
      levels.current[layer] = next;

      if (Math.abs(next - lastLevels.current[layer]) < 0.0015) continue;
      lastLevels.current[layer] = next;

      const eased = next * next * (3 - 2 * next);
      colors.inactive.lerpColors(INACTIVE_DIM, INACTIVE_LIT, eased);
      colors.active.lerpColors(ACTIVE_DIM, ACTIVE_BRIGHT, eased);
      colors.shared.lerpColors(SHARED_DIM, SHARED_BRIGHT, eased);

      const active = activeSets[layer];
      const base = layer * EXPERTS;
      for (let expert = 0; expert < EXPERTS; expert += 1) {
        blades.setColorAt(base + expert, active.has(expert) ? colors.active : colors.inactive);
      }
      bladesChanged = true;

      shared.setColorAt(layer, colors.shared);
      sharedChanged = true;
    }

    if (bladesChanged && blades.instanceColor) blades.instanceColor.needsUpdate = true;
    if (sharedChanged && shared.instanceColor) shared.instanceColor.needsUpdate = true;
  });

  const layerFromEvent = (instanceId: number | undefined) => {
    if (instanceId === undefined) return null;
    return Math.floor(instanceId / EXPERTS);
  };

  return (
    <group>
      <instancedMesh
        ref={bladesRef}
        args={[undefined, undefined, TOTAL_LAYERS * EXPERTS]}
        frustumCulled={false}
        onClick={(event) => {
          const layer = layerFromEvent(event.instanceId);
          if (layer === null) return;
          event.stopPropagation();
          onSelect("moe");
        }}
        onPointerMove={(event) => {
          const layer = layerFromEvent(event.instanceId);
          if (layer === null) return;
          event.stopPropagation();
          if (hoveredRef.current !== layer) setHoveredLayer(layer);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHoveredLayer(null);
          document.body.style.cursor = "";
        }}
      >
        <boxGeometry args={[0.0068, 0.072, 0.022]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      <instancedMesh
        ref={sharedRef}
        args={[undefined, undefined, TOTAL_LAYERS]}
        frustumCulled={false}
        onClick={(event) => {
          const layer = layerFromEvent(event.instanceId);
          if (layer === null) return;
          event.stopPropagation();
          onSelect("moe");
        }}
        onPointerMove={() => {
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
        }}
      >
        <torusGeometry args={[SHARED_RING_RADIUS, 0.0075, 8, 64]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  );
}
