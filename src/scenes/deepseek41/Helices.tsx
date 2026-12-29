"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  CAGE_RADIUS,
  COMPONENTS,
  HELIX_TWIST,
  LAYERS,
  TOTAL_LAYERS,
  towerCenter,
  towerBaseY,
  towerTopY,
  type ChapterId,
  type Tower,
} from "./layout";
import { createRadialTexture, smoothstep } from "./helpers";

type HelicesProps = {
  chapterId: ChapterId;
  onSelect: (chapter: ChapterId) => void;
};

const TOWERS: Tower[] = ["encoder", "decoder"];
const PHASES = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2];
const HELIX_DIM = new THREE.Color("#161721");
const HELIX_BONE = new THREE.Color("#cbc4b8");
const HELIX_DECODER = new THREE.Color("#9fa1b4");
const BEAD_DIM = new THREE.Color("#1d1c22");
const BEAD_BONE = new THREE.Color("#efe8da");
const BEAD_DECODER = new THREE.Color("#c2c0ce");
const BAR_DIM = new THREE.Color("#17171f");
const BAR_BONE = new THREE.Color("#8b8579");
const BAR_DECODER = new THREE.Color("#6b6b7c");

type HelixDef = {
  tower: Tower;
  phase: number;
  index: number;
};

const HELIX_DEFS: HelixDef[] = TOWERS.flatMap((tower) =>
  PHASES.map((phase, index) => ({ tower, phase, index: TOWERS.indexOf(tower) * 4 + index })),
);

function helixAt(tower: Tower, phase: number, t: number, target = new THREE.Vector3()) {
  const center = towerCenter(tower);
  const yMin = towerBaseY(tower) - 0.14;
  const yMax = towerTopY(tower) + 0.28;
  const theta = phase + HELIX_TWIST * t;
  return target.set(
    center.x + Math.cos(theta) * CAGE_RADIUS,
    yMin + (yMax - yMin) * t,
    center.z + Math.sin(theta) * CAGE_RADIUS,
  );
}

export function Helices({ chapterId, onSelect }: HelicesProps) {
  const targetEncoder = COMPONENTS[chapterId].helixEncoder;
  const targetDecoder = COMPONENTS[chapterId].helixDecoder;

  const pulseRefs = useRef<Array<THREE.Sprite | null>>([]);
  const barsRef = useRef<THREE.InstancedMesh>(null);
  const beadsRef = useRef<THREE.InstancedMesh>(null);
  const layerLevels = useRef<number[]>(Array.from({ length: TOTAL_LAYERS }, () => 0.05));
  const lastLayerLevels = useRef<number[]>(Array.from({ length: TOTAL_LAYERS }, () => -1));

  const setup = useMemo(() => {
    const glowTexture = createRadialTexture(
      "rgba(255,255,255,1)",
      "rgba(206,198,255,0.45)",
      "rgba(0,0,0,0)",
    );

    const encoderMat = new THREE.MeshStandardMaterial({
      color: "#d8d1c4",
      emissive: "#c9beff",
      emissiveIntensity: 0.3,
      roughness: 0.3,
      metalness: 0.68,
    });
    const decoderMat = new THREE.MeshStandardMaterial({
      color: "#aeb0c2",
      emissive: "#8f94d9",
      emissiveIntensity: 0.3,
      roughness: 0.3,
      metalness: 0.68,
    });
    const materials: Record<Tower, THREE.MeshStandardMaterial> = {
      encoder: encoderMat,
      decoder: decoderMat,
    };

    const geometries: THREE.TubeGeometry[] = [];
    for (const tower of TOWERS) {
      for (const phase of PHASES) {
        const points: THREE.Vector3[] = [];
        for (let i = 0; i <= 120; i += 1) {
          points.push(helixAt(tower, phase, i / 120, new THREE.Vector3()));
        }
        const curve = new THREE.CatmullRomCurve3(points, false, "centripetal", 0.5);
        const geometry = new THREE.TubeGeometry(curve, 220, 0.0105, 6, false);
        geometries.push(geometry);
      }
    }

    const pulseEncoder = new THREE.SpriteMaterial({
      map: glowTexture,
      color: "#e5dcff",
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const pulseDecoder = new THREE.SpriteMaterial({
      map: glowTexture,
      color: "#c8c5ff",
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const pulseMaterials: Record<Tower, THREE.SpriteMaterial> = {
      encoder: pulseEncoder,
      decoder: pulseDecoder,
    };

    return {
      glowTexture,
      materials,
      geometries,
      pulseMaterials,
      colors: {
        bar: new THREE.Color(),
        bead: new THREE.Color(),
      },
      barGeometry: new THREE.BoxGeometry(1, 1, 1),
      beadGeometry: new THREE.SphereGeometry(0.03, 10, 10),
    };
  }, []);

  useEffect(() => {
    return () => {
      setup.glowTexture.dispose();
      setup.geometries.forEach((geometry) => geometry.dispose());
      setup.barGeometry.dispose();
      setup.beadGeometry.dispose();
      Object.values(setup.materials).forEach((material) => material.dispose());
      Object.values(setup.pulseMaterials).forEach((material) => material.dispose());
    };
  }, [setup]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "";
    };
  }, []);

  useLayoutEffect(() => {
    const bars = barsRef.current;
    const beads = beadsRef.current;
    if (!bars || !beads) return;

    const dummy = new THREE.Object3D();
    const xAxis = new THREE.Vector3(1, 0, 0);
    const corners: THREE.Vector3[] = [];
    let barIndex = 0;
    let beadIndex = 0;

    for (let layer = 0; layer < TOTAL_LAYERS; layer += 1) {
      const meta = LAYERS[layer];
      const tower = meta.tower;
      const center = towerCenter(tower);
      const yMin = towerBaseY(tower) - 0.14;
      const yMax = towerTopY(tower) + 0.28;
      const t = (meta.y - yMin) / (yMax - yMin);
      const claspAngle = HELIX_TWIST * t;

      corners.length = 0;
      for (let k = 0; k < 4; k += 1) {
        const angle = claspAngle + (k * Math.PI) / 2;
        corners.push(
          new THREE.Vector3(
            center.x + Math.cos(angle) * CAGE_RADIUS,
            meta.y,
            center.z + Math.sin(angle) * CAGE_RADIUS,
          ),
        );
      }

      for (let k = 0; k < 4; k += 1) {
        const a = corners[k];
        const b = corners[(k + 1) % 4];
        const mid = a.clone().add(b).multiplyScalar(0.5);
        const dir = b.clone().sub(a);
        const length = dir.length();
        dir.normalize();
        const quat = new THREE.Quaternion().setFromUnitVectors(xAxis, dir);

        dummy.position.copy(mid);
        dummy.quaternion.copy(quat);
        dummy.scale.set(length, 0.01, 0.01);
        dummy.updateMatrix();
        bars.setMatrixAt(barIndex, dummy.matrix);
        bars.setColorAt(barIndex, BAR_DIM);
        barIndex += 1;

        dummy.position.copy(a);
        dummy.quaternion.identity();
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

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;

    (["encoder", "decoder"] as Tower[]).forEach((tower) => {
      const value = tower === "encoder" ? targetEncoder : targetDecoder;
      const eased = smoothstep(value);
      const boost = Math.pow(eased, 4);
      const material = setup.materials[tower];
      material.color.lerpColors(HELIX_DIM, tower === "encoder" ? HELIX_BONE : HELIX_DECODER, eased);
      material.emissiveIntensity = 0.03 + eased * 0.36 + boost * 0.32;

      const pulseMat = setup.pulseMaterials[tower];
      pulseMat.opacity = 0.03 + value * 0.44;
    });

    // Pulses travel up the helices.
    HELIX_DEFS.forEach((def, index) => {
      const sprite = pulseRefs.current[index];
      if (!sprite) return;
      const value = def.tower === "encoder" ? targetEncoder : targetDecoder;
      const t = (time * 0.065 + def.index * 0.11) % 1;
      helixAt(def.tower, def.phase, t, sprite.position);
      const size = 0.12 + value * 0.16;
      const edgeFade = Math.sin(t * Math.PI);
      sprite.scale.setScalar(size * (0.55 + 0.45 * edgeFade));
    });

    // Clasp instances follow the per-layer mHC emphasis.
    const bars = barsRef.current;
    const beads = beadsRef.current;
    if (!bars || !beads) return;

    let barsChanged = false;
    let beadsChanged = false;
    const { bar, bead } = setup.colors;

    for (let layer = 0; layer < TOTAL_LAYERS; layer += 1) {
      const meta = LAYERS[layer];
      const base = meta.tower === "encoder" ? targetEncoder : targetDecoder;
      let target = base;
      if (
        chapterId === "mhc" &&
        meta.tower === "encoder" &&
        Math.abs(layer - 9) <= 2
      ) {
        target = Math.min(1.1, base + 0.18);
      }
      if (chapterId === "overview") target = 0.42;

      const next = THREE.MathUtils.damp(layerLevels.current[layer], target, 4.2, delta);
      layerLevels.current[layer] = next;
      if (Math.abs(next - lastLayerLevels.current[layer]) < 0.002) continue;
      lastLayerLevels.current[layer] = next;

      const eased = smoothstep(next);
      const isEncoder = meta.tower === "encoder";
      bar.lerpColors(BAR_DIM, isEncoder ? BAR_BONE : BAR_DECODER, eased);
      bead.lerpColors(BEAD_DIM, isEncoder ? BEAD_BONE : BEAD_DECODER, eased);

      for (let k = 0; k < 4; k += 1) {
        bars.setColorAt(layer * 4 + k, bar);
        beads.setColorAt(layer * 4 + k, bead);
      }
      barsChanged = true;
      beadsChanged = true;
    }

    if (barsChanged && bars.instanceColor) bars.instanceColor.needsUpdate = true;
    if (beadsChanged && beads.instanceColor) beads.instanceColor.needsUpdate = true;
  });

  return (
    <group>
      {TOWERS.flatMap((tower, towerIndex) =>
        PHASES.map((phase, helixIndex) => {
          const globalIndex = towerIndex * 4 + helixIndex;
          const geometry = setup.geometries[globalIndex];
          return (
            <mesh
              key={`${tower}-${helixIndex}`}
              geometry={geometry}
              material={setup.materials[tower]}
              onClick={(event) => {
                event.stopPropagation();
                onSelect("mhc");
              }}
              onPointerOver={(event) => {
                event.stopPropagation();
                document.body.style.cursor = "pointer";
              }}
              onPointerOut={() => {
                document.body.style.cursor = "";
              }}
            />
          );
        }),
      )}

      {HELIX_DEFS.map((def) => (
        <sprite
          key={def.index}
          ref={(sprite) => {
            pulseRefs.current[def.index] = sprite;
          }}
          material={setup.pulseMaterials[def.tower]}
        />
      ))}

      <instancedMesh
        ref={barsRef}
        args={[undefined, undefined, TOTAL_LAYERS * 4]}
        frustumCulled={false}
        onClick={(event) => {
          if (event.instanceId === undefined) return;
          event.stopPropagation();
          onSelect("mhc");
        }}
        onPointerMove={() => {
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
        }}
      >
        <primitive object={setup.barGeometry} attach="geometry" />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>

      <instancedMesh
        ref={beadsRef}
        args={[undefined, undefined, TOTAL_LAYERS * 4]}
        frustumCulled={false}
        onClick={(event) => {
          if (event.instanceId === undefined) return;
          event.stopPropagation();
          onSelect("mhc");
        }}
      >
        <primitive object={setup.beadGeometry} attach="geometry" />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  );
}
