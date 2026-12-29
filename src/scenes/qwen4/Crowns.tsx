"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  ACTIVE_EXPERT_OFFSETS,
  COLORS,
  CROWN_RADIUS,
  EXPERTS,
  LAYER_COUNT,
  crownEmphasis,
  stationVector,
  type ChapterId,
  type QwenHoverHandler,
} from "./layout";

type CrownsProps = {
  chapterId: ChapterId;
  onSelect: (chapter: ChapterId) => void;
  onHover?: QwenHoverHandler;
};

const INACTIVE_DIM = new THREE.Color("#17110d");
const INACTIVE_LIT = new THREE.Color("#6d4a29");
const ACTIVE_DIM = new THREE.Color("#5e3d20");
const ACTIVE_BRIGHT = new THREE.Color("#ffc276");
const SHARED_DIM = new THREE.Color("#3e2c1d");
const SHARED_BRIGHT = new THREE.Color("#ffcc8a");

export function Crowns({ chapterId, onSelect, onHover }: CrownsProps) {
  const bladesRef = useRef<THREE.InstancedMesh>(null);
  const sharedRef = useRef<THREE.InstancedMesh>(null);
  const [hoveredLayer, setHoveredLayer] = useState<number | null>(null);

  const levels = useRef<number[]>(Array.from({ length: LAYER_COUNT }, () => 0.04));
  const lastLevels = useRef<number[]>(Array.from({ length: LAYER_COUNT }, () => -1));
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

    for (let layer = 0; layer < LAYER_COUNT; layer += 1) {
      const center = stationVector(layer);
      const layerOffset = layer * 0.041;
      for (let expert = 0; expert < EXPERTS; expert += 1) {
        const angle = (expert / EXPERTS) * Math.PI * 2 + layerOffset;
        const radius = CROWN_RADIUS + (expert % 2 === 0 ? 0 : 0.03);
        dummy.position.set(
          center.x + Math.cos(angle) * radius,
          center.y + ((expert % 3) - 1) * 0.012,
          center.z + Math.sin(angle) * radius,
        );
        dummy.rotation.set(0, -angle, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        blades.setMatrixAt(bladeIndex, dummy.matrix);
        blades.setColorAt(bladeIndex, INACTIVE_DIM);
        bladeIndex += 1;
      }

      dummy.position.copy(center);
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

    for (let layer = 0; layer < LAYER_COUNT; layer += 1) {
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

  const hoverLabel = (layer: number) => {
    const center = stationVector(layer);
    onHover?.({
      label: `Mixture of experts · layer ${layer + 1}`,
      color: COLORS.moe,
      position: [center.x, center.y + 0.2, center.z],
    });
  };

  return (
    <group>
      <instancedMesh
        ref={bladesRef}
        args={[undefined, undefined, LAYER_COUNT * EXPERTS]}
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
          document.body.style.cursor = "pointer";
          if (hoveredRef.current !== layer) {
            setHoveredLayer(layer);
            hoverLabel(layer);
          }
        }}
        onPointerOut={() => {
          setHoveredLayer(null);
          document.body.style.cursor = "";
          onHover?.(null);
        }}
      >
        <boxGeometry args={[0.0065, 0.096, 0.024]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      <instancedMesh
        ref={sharedRef}
        args={[undefined, undefined, LAYER_COUNT]}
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
        onPointerOver={(event) => {
          const layer = layerFromEvent(event.instanceId);
          if (layer === null) return;
          event.stopPropagation();
          hoverLabel(layer);
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
          onHover?.(null);
        }}
      >
        <torusGeometry args={[0.5, 0.008, 8, 56]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  );
}
