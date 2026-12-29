"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { ProbeRef } from "@/content/types";
import {
  ACTIVE_EXPERT_OFFSETS,
  COLORS,
  CROWN_RADIUS,
  DENSE_COLLAR_RADIUS,
  EXPERTS,
  LAYERS,
  MOE_LAYERS,
  MOE_LAYER_TO_SLOT,
  RING_RADIUS,
  SHARED_RING_RADIUS,
  SPINE_X,
  SPINE_Z,
  crownEmphasis,
  indexerEmphasis,
  layerEmphasis,
  loopDemo,
  tokenActiveLayer,
  tokenStep,
  waveTrail,
  type ChapterId,
} from "./layout";
import { smoothstep } from "./helpers";

type ProbeProp = { probeRef?: ProbeRef };

const LOOP_COLOR = new THREE.Color(COLORS.loop);
const LOOP_DIM = new THREE.Color("#23203c");
const CYAN_COLOR = new THREE.Color(COLORS.attention);
const CYAN_DIM = new THREE.Color("#143537");
const ROSE_COLOR = new THREE.Color(COLORS.indexer);
const ROSE_DIM = new THREE.Color("#3a1c19");
const DENSE_COLOR = new THREE.Color(COLORS.dense);
const DENSE_DIM = new THREE.Color("#2c2b29");
const SHELL_LOOP = new THREE.Color("#252145");
const SHELL_STD = new THREE.Color("#1a2c31");
const SHELL_DIM = new THREE.Color("#111219");
const CORE_BRIGHT = new THREE.Color("#ffe0d9");
const CORE_DIM = new THREE.Color("#2a2c37");

/* ——— One physical layer ——————————————————————————————————— */

type StationProps = ProbeProp & {
  layer: number;
  chapterId: ChapterId;
  onSelect: (chapter: ChapterId) => void;
};

export function LayerStation({ layer, chapterId, onSelect, probeRef }: StationProps) {
  const meta = useMemo(() => LAYERS[layer], [layer]);
  const isLoop = meta.section === "loop";
  const isDense = meta.kind === "dense";
  const [hovered, setHovered] = useState(false);
  const hoveredRef = useRef(false);
  const level = useRef(0.4);
  const indexerLevel = useRef(0.26);
  const groupRef = useRef<THREE.Group>(null);
  const eyeRef = useRef<THREE.Group>(null);

  useEffect(() => {
    hoveredRef.current = hovered;
  }, [hovered]);

  const materials = useMemo(() => {
    const shell = new THREE.MeshStandardMaterial({
      color: isLoop ? "#252145" : "#1a2c31",
      emissive: isLoop ? "#6a5bff" : "#3dbfb9",
      emissiveIntensity: 0.25,
      roughness: 0.26,
      metalness: 0.86,
    });
    const outer = new THREE.MeshStandardMaterial({
      color: isLoop ? "#a79bff" : "#7fe3dc",
      emissive: isLoop ? "#8c7bff" : "#5fe3dc",
      emissiveIntensity: 1.0,
      roughness: 0.28,
      metalness: 0.46,
    });
    const inner = new THREE.MeshStandardMaterial({
      color: "#7fe3dc",
      emissive: "#5fe3dc",
      emissiveIntensity: 1.0,
      roughness: 0.28,
      metalness: 0.42,
    });
    const eye = new THREE.MeshBasicMaterial({
      color: "#ffe0d9",
      toneMapped: false,
    });
    const ink = new THREE.MeshStandardMaterial({
      color: "#ff8b78",
      emissive: "#ff7d69",
      emissiveIntensity: 0.9,
      roughness: 0.26,
      metalness: 0.42,
    });
    const dense = new THREE.MeshStandardMaterial({
      color: "#8f8b82",
      emissive: "#b9b6ad",
      emissiveIntensity: 0.2,
      roughness: 0.36,
      metalness: 0.74,
    });
    const glow = new THREE.MeshBasicMaterial({
      color: isLoop ? "#7f6dff" : "#56ddd6",
      transparent: true,
      opacity: 0.04,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    return { shell, outer, inner, eye, ink, dense, glow };
  }, [isLoop]);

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

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    const active =
      chapterId === "token" && probeRef ? tokenActiveLayer(probeRef.current.tokenT) : null;
    const target = Math.min(
      1.12,
      layerEmphasis(layer, chapterId, active) + (hoveredRef.current && chapterId !== "token" ? 0.12 : 0),
    );
    const next = THREE.MathUtils.damp(level.current, target, 5.2, delta);
    level.current = next;

    const value = next;
    const eased = smoothstep(Math.min(1, value));
    const boost = Math.pow(eased, 4);

    // Loop-chapter demo: pass 1 and pass 2 climb the same coils as two waves.
    let waveAdd = 0;
    if (chapterId === "loop" && isLoop) {
      const demo = loopDemo(time);
      const u = (layer - 26) / 28;
      waveAdd = waveTrail(demo.pass1, u) * 1.4 + waveTrail(demo.pass2, u) * 0.8;
    }

    materials.shell.color.lerpColors(
      SHELL_DIM,
      isLoop ? SHELL_LOOP : SHELL_STD,
      eased,
    );
    materials.shell.emissiveIntensity = 0.03 + eased * 0.25;

    materials.outer.color.lerpColors(
      isLoop ? LOOP_DIM : CYAN_DIM,
      isLoop ? LOOP_COLOR : CYAN_COLOR,
      eased,
    );
    materials.outer.emissiveIntensity = 0.14 + eased * 1.0 + boost * 0.55 + waveAdd;
    materials.inner.emissiveIntensity = 0.12 + eased * 0.9 + boost * 0.45 + waveAdd * 0.6;

    // Rose indexer hardware exists only on the 21 owning layers.
    let indexerTarget = meta.ownsIndexer ? indexerEmphasis(layer, chapterId) : 0;
    if (meta.ownsIndexer) {
      if (chapterId === "loop" && isLoop) {
        const demo = loopDemo(time);
        const u = (layer - 26) / 28;
        // Pass 1 runs the indexer; pass 2 reuses pass-1 top-k, so no wave on pass 2.
        indexerTarget = Math.min(1.15, indexerTarget + waveTrail(demo.pass1, u) * 0.85);
      } else if (chapterId === "token" && probeRef) {
        const step = tokenStep(probeRef.current.tokenT);
        if (active === layer && step.phase !== "loop2") {
          indexerTarget = 1;
        }
      } else if (hoveredRef.current) {
        indexerTarget = Math.min(1, indexerTarget + 0.2);
      }
    }
    indexerLevel.current = THREE.MathUtils.damp(indexerLevel.current, indexerTarget, 5, delta);
    const idx = indexerLevel.current;
    const idxEased = smoothstep(Math.min(1, Math.max(0, idx)));
    const idxBoost = Math.pow(idxEased, 4);

    materials.ink.color.lerpColors(ROSE_DIM, ROSE_COLOR, idxEased);
    materials.ink.emissiveIntensity = 0.08 + idxEased * 1.1 + idxBoost * 0.55;
    materials.eye.color.lerpColors(CORE_DIM, CORE_BRIGHT, idxEased);
    materials.glow.opacity = 0.003 + eased * 0.03 + boost * 0.05;
    materials.dense.color.lerpColors(DENSE_DIM, DENSE_COLOR, eased);
    materials.dense.emissiveIntensity = 0.04 + eased * 0.5;

    if (groupRef.current) {
      groupRef.current.scale.setScalar(0.9 + Math.min(1, value) * 0.1);
    }
    if (eyeRef.current) {
      eyeRef.current.rotation.y += delta * (0.15 + idx * 0.7);
    }
  });

  const handleSelect = (event: { stopPropagation: () => void }) => {
    event.stopPropagation();
    onSelect(meta.section === "loop" ? "loop" : "indexers");
  };

  return (
    <group
      ref={groupRef}
      position={[SPINE_X, meta.y, SPINE_Z]}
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
      <mesh rotation-x={Math.PI / 2}>
        <torusGeometry args={[RING_RADIUS, 0.045, 18, 64]} />
        <primitive object={materials.shell} attach="material" />
      </mesh>
      <mesh rotation-x={Math.PI / 2}>
        <torusGeometry args={[RING_RADIUS + 0.012, 0.014, 10, 72]} />
        <primitive object={materials.outer} attach="material" />
      </mesh>
      {isLoop ? (
        <mesh rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.345, 0.01, 10, 64]} />
          <primitive object={materials.inner} attach="material" />
        </mesh>
      ) : null}
      <mesh rotation-x={Math.PI / 2}>
        <torusGeometry args={[RING_RADIUS + 0.02, 0.075, 10, 48]} />
        <primitive object={materials.glow} attach="material" />
      </mesh>

      {isDense ? (
        <mesh rotation-x={Math.PI / 2}>
          <torusGeometry args={[DENSE_COLLAR_RADIUS, 0.024, 14, 56]} />
          <primitive object={materials.dense} attach="material" />
        </mesh>
      ) : null}

      {meta.ownsIndexer ? (
        <group ref={eyeRef}>
          <mesh>
            <octahedronGeometry args={[0.052, 0]} />
            <primitive object={materials.eye} attach="material" />
          </mesh>
          <mesh rotation-x={Math.PI / 2}>
            <torusGeometry args={[0.15, 0.011, 8, 36]} />
            <primitive object={materials.ink} attach="material" />
          </mesh>
          {[0, 1, 2, 3].map((k) => (
            <mesh
              key={k}
              rotation-y={(k / 4) * Math.PI * 2 + Math.PI / 4}
              rotation-z={0.32}
              position={[0, 0.012, 0]}
            >
              <boxGeometry args={[0.17, 0.01, 0.022]} />
              <primitive object={materials.ink} attach="material" />
            </mesh>
          ))}
        </group>
      ) : null}

      <mesh rotation-x={Math.PI / 2}>
        <torusGeometry args={[RING_RADIUS, 0.17, 6, 24]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  );
}

/* ——— Expert crowns (layers 4–78) ——————————————————————————— */

const INACTIVE_DIM = new THREE.Color("#15100c");
const INACTIVE_LIT = new THREE.Color("#5c4025");
const ACTIVE_DIM = new THREE.Color("#5e3d20");
const ACTIVE_BRIGHT = new THREE.Color("#ffc276");
const SHARED_DIM = new THREE.Color("#3e2c1d");
const SHARED_BRIGHT = new THREE.Color("#ffcc8a");

type CrownsProps = ProbeProp & {
  chapterId: ChapterId;
  onSelect: (chapter: ChapterId) => void;
};

export function Crowns({ chapterId, onSelect, probeRef }: CrownsProps) {
  const bladesRef = useRef<THREE.InstancedMesh>(null);
  const sharedRef = useRef<THREE.InstancedMesh>(null);
  const [hoveredSlot, setHoveredSlot] = useState<number | null>(null);
  const hoveredRef = useRef<number | null>(null);
  const slotCount = MOE_LAYERS.length;

  const levels = useRef<number[]>(Array.from({ length: slotCount }, () => 0.04));
  const lastLevels = useRef<number[]>(Array.from({ length: slotCount }, () => -1));
  const activeSets = useMemo(
    () => ACTIVE_EXPERT_OFFSETS.map((arr) => new Set(arr)),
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

    MOE_LAYERS.forEach((meta, slot) => {
      const layerOffset = meta.index * 0.043;
      for (let expert = 0; expert < EXPERTS; expert += 1) {
        const angle = (expert / EXPERTS) * Math.PI * 2 + layerOffset;
        const radius = CROWN_RADIUS + (expert % 2 === 0 ? 0 : 0.022);
        dummy.position.set(
          SPINE_X + Math.cos(angle) * radius,
          meta.y + ((expert % 3) - 1) * 0.006,
          SPINE_Z + Math.sin(angle) * radius,
        );
        dummy.rotation.set(0, -angle, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        blades.setMatrixAt(bladeIndex, dummy.matrix);
        blades.setColorAt(bladeIndex, INACTIVE_DIM);
        bladeIndex += 1;
      }

      dummy.position.set(SPINE_X, meta.y, SPINE_Z);
      dummy.rotation.set(Math.PI / 2, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      shared.setMatrixAt(slot, dummy.matrix);
      shared.setColorAt(slot, SHARED_DIM);
    });

    blades.instanceMatrix.needsUpdate = true;
    shared.instanceMatrix.needsUpdate = true;
    if (blades.instanceColor) blades.instanceColor.needsUpdate = true;
    if (shared.instanceColor) shared.instanceColor.needsUpdate = true;
  }, []);

  useEffect(() => {
    hoveredRef.current = hoveredSlot;
  }, [hoveredSlot]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "";
    };
  }, []);

  useFrame((_, delta) => {
    const blades = bladesRef.current;
    const shared = sharedRef.current;
    if (!blades || !shared) return;

    const active =
      chapterId === "token" && probeRef ? tokenActiveLayer(probeRef.current.tokenT) : null;
    let bladesChanged = false;
    let sharedChanged = false;

    for (let slot = 0; slot < slotCount; slot += 1) {
      const layerIndex = MOE_LAYERS[slot].index;
      const extra =
        hoveredRef.current === slot && chapterId !== "token" ? 0.14 : 0;
      const target = Math.min(1.12, crownEmphasis(layerIndex, chapterId, active) + extra);
      const next = THREE.MathUtils.damp(levels.current[slot], target, 5.0, delta);
      levels.current[slot] = next;

      if (Math.abs(next - lastLevels.current[slot]) < 0.0015) continue;
      lastLevels.current[slot] = next;

      const eased = next * next * (3 - 2 * next);
      colors.inactive.lerpColors(INACTIVE_DIM, INACTIVE_LIT, eased);
      colors.active.lerpColors(ACTIVE_DIM, ACTIVE_BRIGHT, eased);
      colors.shared.lerpColors(SHARED_DIM, SHARED_BRIGHT, eased);

      const set = activeSets[slot];
      const base = slot * EXPERTS;
      for (let expert = 0; expert < EXPERTS; expert += 1) {
        blades.setColorAt(base + expert, set.has(expert) ? colors.active : colors.inactive);
      }
      bladesChanged = true;
      shared.setColorAt(slot, colors.shared);
      sharedChanged = true;
    }

    if (bladesChanged && blades.instanceColor) blades.instanceColor.needsUpdate = true;
    if (sharedChanged && shared.instanceColor) shared.instanceColor.needsUpdate = true;
  });

  const layerFromEvent = (instanceId: number | undefined) => {
    if (instanceId === undefined) return null;
    const slot = Math.floor(instanceId / EXPERTS);
    if (slot < 0 || slot >= slotCount) return null;
    return { slot, layer: MOE_LAYERS[slot].index };
  };

  return (
    <group>
      <instancedMesh
        ref={bladesRef}
        args={[undefined, undefined, slotCount * EXPERTS]}
        frustumCulled={false}
        onClick={(event) => {
          if (layerFromEvent(event.instanceId) === null) return;
          event.stopPropagation();
          onSelect("experts");
        }}
        onPointerMove={(event) => {
          const info = layerFromEvent(event.instanceId);
          if (!info) return;
          event.stopPropagation();
          if (hoveredRef.current !== info.slot) setHoveredSlot(info.slot);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHoveredSlot(null);
          document.body.style.cursor = "";
        }}
      >
        <boxGeometry args={[0.0062, 0.06, 0.02]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      <instancedMesh
        ref={sharedRef}
        args={[undefined, undefined, slotCount]}
        frustumCulled={false}
        onClick={(event) => {
          if (event.instanceId === undefined) return;
          event.stopPropagation();
          onSelect("experts");
        }}
        onPointerMove={() => {
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
        }}
      >
        <torusGeometry args={[SHARED_RING_RADIUS, 0.0065, 8, 56]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

/* Kept for future debugging: layer index → slot mapping is exported from layout. */
export { MOE_LAYER_TO_SLOT };
