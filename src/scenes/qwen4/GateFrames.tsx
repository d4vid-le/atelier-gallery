"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  LAYER_COUNT,
  RAIL_RADIUS,
  layerKind,
  layerY,
  stationEmphasis,
  type ChapterId,
} from "./layout";

type GateFramesProps = {
  chapterId: ChapterId;
};

const BARS_PER_LAYER = 4;
const BEADS_PER_LAYER = 4;

const GDN_DIM = new THREE.Color("#191824");
const GDN_LIT = new THREE.Color("#7768e6");
const QSA_DIM = new THREE.Color("#112021");
const QSA_LIT = new THREE.Color("#3fb9b2");
const BEAD_DIM = new THREE.Color("#252420");
const BEAD_LIT = new THREE.Color("#c9c2b4");

export function GateFrames({ chapterId }: GateFramesProps) {
  const barsRef = useRef<THREE.InstancedMesh>(null);
  const beadsRef = useRef<THREE.InstancedMesh>(null);
  const levels = useRef<number[]>(Array.from({ length: LAYER_COUNT }, () => 0.04));
  const lastLevels = useRef<number[]>(Array.from({ length: LAYER_COUNT }, () => -1));
  const colors = useMemo(
    () => ({ bar: new THREE.Color(), bead: new THREE.Color() }),
    [],
  );

  useLayoutEffect(() => {
    const bars = barsRef.current;
    const beads = beadsRef.current;
    if (!bars || !beads) return;

    const dummy = new THREE.Object3D();
    let barIndex = 0;
    let beadIndex = 0;
    const r = RAIL_RADIUS;

    for (let layer = 0; layer < LAYER_COUNT; layer += 1) {
      const y = layerY(layer);

      const barSpecs: Array<{ position: [number, number, number]; scale: [number, number, number] }> = [
        { position: [0, y, r], scale: [2 * r, 0.008, 0.008] },
        { position: [0, y, -r], scale: [2 * r, 0.008, 0.008] },
        { position: [r, y, 0], scale: [0.008, 0.008, 2 * r] },
        { position: [-r, y, 0], scale: [0.008, 0.008, 2 * r] },
      ];

      for (const spec of barSpecs) {
        dummy.position.set(...spec.position);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(...spec.scale);
        dummy.updateMatrix();
        bars.setMatrixAt(barIndex, dummy.matrix);
        bars.setColorAt(barIndex, GDN_DIM);
        barIndex += 1;
      }

      const corners: Array<[number, number]> = [
        [r, r],
        [r, -r],
        [-r, r],
        [-r, -r],
      ];
      for (const [cx, cz] of corners) {
        dummy.position.set(cx, y, cz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        beads.setMatrixAt(beadIndex, dummy.matrix);
        beads.setColorAt(beadIndex, BEAD_DIM);
        beadIndex += 1;
      }
    }

    bars.instanceMatrix.needsUpdate = true;
    beads.instanceMatrix.needsUpdate = true;
    if (bars.instanceColor) bars.instanceColor.needsUpdate = true;
    if (beads.instanceColor) beads.instanceColor.needsUpdate = true;
  }, []);

  useFrame((_, delta) => {
    const bars = barsRef.current;
    const beads = beadsRef.current;
    if (!bars || !beads) return;

    let barsChanged = false;
    let beadsChanged = false;

    for (let layer = 0; layer < LAYER_COUNT; layer += 1) {
      const target = stationEmphasis(layer, chapterId) * 0.92;
      const next = THREE.MathUtils.damp(levels.current[layer], target, 4.2, delta);
      levels.current[layer] = next;

      if (Math.abs(next - lastLevels.current[layer]) < 0.002) continue;
      lastLevels.current[layer] = next;

      const eased = next * next * (3 - 2 * next);
      const isGdn = layerKind(layer) === "gdn";
      colors.bar.lerpColors(isGdn ? GDN_DIM : QSA_DIM, isGdn ? GDN_LIT : QSA_LIT, eased);
      colors.bead.lerpColors(BEAD_DIM, BEAD_LIT, eased);

      const barBase = layer * BARS_PER_LAYER;
      for (let k = 0; k < BARS_PER_LAYER; k += 1) {
        bars.setColorAt(barBase + k, colors.bar);
      }
      barsChanged = true;

      const beadBase = layer * BEADS_PER_LAYER;
      for (let k = 0; k < BEADS_PER_LAYER; k += 1) {
        beads.setColorAt(beadBase + k, colors.bead);
      }
      beadsChanged = true;
    }

    if (barsChanged && bars.instanceColor) bars.instanceColor.needsUpdate = true;
    if (beadsChanged && beads.instanceColor) beads.instanceColor.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh
        ref={barsRef}
        args={[undefined, undefined, LAYER_COUNT * BARS_PER_LAYER]}
        frustumCulled={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      <instancedMesh
        ref={beadsRef}
        args={[undefined, undefined, LAYER_COUNT * BEADS_PER_LAYER]}
        frustumCulled={false}
      >
        <sphereGeometry args={[0.025, 10, 10]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  );
}
