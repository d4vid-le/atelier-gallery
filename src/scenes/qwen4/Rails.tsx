"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import * as THREE from "three";
import {
  COLORS,
  COMPONENT_EMPHASIS,
  DAIS_TOP,
  LAYER_COUNT,
  RAIL_RADIUS,
  TOP_HALO_Y,
  stationVector,
  type ChapterId,
  type QwenHoverHandler,
} from "./layout";
import { createRadialTexture, useDampedNumber } from "./helpers";

type RailsProps = {
  chapterId: ChapterId;
  onSelect: (chapter: ChapterId) => void;
  onHover?: QwenHoverHandler;
};

const RAIL_TOP = TOP_HALO_Y + 0.03;
const RAIL_BASE = new THREE.Color("#c7c0b3");
const RAIL_DIM = new THREE.Color("#1f1d1a");
const RAIL_POSITIONS: Array<[number, number]> = [
  [RAIL_RADIUS, RAIL_RADIUS],
  [RAIL_RADIUS, -RAIL_RADIUS],
  [-RAIL_RADIUS, RAIL_RADIUS],
  [-RAIL_RADIUS, -RAIL_RADIUS],
];
const PULSES = [
  { rail: 0, offset: 0.06 },
  { rail: 1, offset: 0.31 },
  { rail: 2, offset: 0.57 },
  { rail: 3, offset: 0.8 },
];

export function Rails({ chapterId, onSelect, onHover }: RailsProps) {
  const emphasis = COMPONENT_EMPHASIS[chapterId];
  const railLevel = useDampedNumber(emphasis.rails, 4.2);
  const signalLevel = useDampedNumber(emphasis.signal, 4.2);
  const pulseRefs = useRef<Array<THREE.Sprite | null>>([]);
  const signalRefs = useRef<Array<THREE.Mesh | null>>([]);
  const railMaterials = useRef<Array<THREE.MeshStandardMaterial | null>>([]);
  const finialMaterials = useRef<Array<THREE.MeshBasicMaterial | null>>([]);

  const glowTexture = useMemo(
    () =>
      createRadialTexture(
        "rgba(255,255,255,1)",
        "rgba(190,180,255,0.42)",
        "rgba(0,0,0,0)",
      ),
    [],
  );

  useEffect(() => {
    return () => {
      glowTexture.dispose();
    };
  }, [glowTexture]);

  const curve = useMemo(() => {
    const points = Array.from({ length: LAYER_COUNT }, (_, layer) => stationVector(layer));
    return new THREE.CatmullRomCurve3(points, false, "centripetal", 0.45);
  }, []);

  const helixPoints = useMemo(() => curve.getSpacedPoints(220), [curve]);

  const pulseMaterial = useMemo(
    () =>
      new THREE.SpriteMaterial({
        map: glowTexture,
        color: "#cdbfff",
        transparent: true,
        opacity: 0.3,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    [glowTexture],
  );

  const signalMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: "#ddd3ff",
        transparent: true,
        opacity: 0.4,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      pulseMaterial.dispose();
      signalMaterial.dispose();
    };
  }, [pulseMaterial, signalMaterial]);

  const railHeight = RAIL_TOP - DAIS_TOP;
  const railCenter = (RAIL_TOP + DAIS_TOP) / 2;

  useFrame((state) => {
    const time = state.clock.elapsedTime;
    const railValue = railLevel.current;
    const railEased = railValue * railValue * (3 - 2 * railValue);
    const signalValue = signalLevel.current;

    railMaterials.current.forEach((material) => {
      if (!material) return;
      material.color.lerpColors(RAIL_DIM, RAIL_BASE, railEased);
      material.emissiveIntensity = 0.035 + railEased * 0.42 + Math.pow(railEased, 4) * 0.25;
    });
    finialMaterials.current.forEach((material) => {
      if (!material) return;
      material.opacity = 0.14 + railValue * 0.68;
    });

    pulseMaterial.opacity = 0.06 + railValue * 0.58;

    PULSES.forEach((pulse, index) => {
      const sprite = pulseRefs.current[index];
      if (!sprite) return;
      const [x, z] = RAIL_POSITIONS[pulse.rail];
      const phase = (time * 0.042 + pulse.offset) % 1;
      sprite.position.set(x, DAIS_TOP + phase * railHeight, z);
      const size = 0.13 + railValue * 0.17;
      const edgeFade = Math.sin(phase * Math.PI);
      sprite.scale.setScalar(size * (0.5 + 0.5 * edgeFade));
    });

    signalMaterial.opacity = 0.03 + signalValue * 0.46;
    signalRefs.current.forEach((mesh, index) => {
      if (!mesh) return;
      const t = (time * 0.018 + index * 0.25) % 1;
      const point = curve.getPointAt(t);
      mesh.position.copy(point);
      const scale = 0.55 + signalValue * 0.5;
      mesh.scale.setScalar(scale);
    });
  });

  return (
    <group>
      {RAIL_POSITIONS.map(([x, z], index) => (
        <group key={index}>
          <mesh position={[x, railCenter, z]}>
            <cylinderGeometry args={[0.0145, 0.0145, railHeight, 8]} />
            <meshStandardMaterial
              ref={(material) => {
                railMaterials.current[index] = material;
              }}
              color="#c7c0b3"
              emissive="#cbbfff"
              emissiveIntensity={0.2}
              roughness={0.32}
              metalness={0.74}
            />
          </mesh>

          <mesh position={[x, RAIL_TOP, z]}>
            <sphereGeometry args={[0.036, 16, 16]} />
            <meshBasicMaterial
              ref={(material) => {
                finialMaterials.current[index] = material;
              }}
              color="#e6dfd1"
              transparent
              opacity={0.55}
              toneMapped={false}
            />
          </mesh>

          <mesh position={[x, DAIS_TOP + 0.055, z]}>
            <cylinderGeometry args={[0.044, 0.052, 0.1, 12]} />
            <meshStandardMaterial color="#26262c" roughness={0.34} metalness={0.8} />
          </mesh>

          <mesh
            position={[x, railCenter, z]}
            onClick={(event) => {
              event.stopPropagation();
              onSelect("residual");
            }}
            onPointerOver={(event) => {
              event.stopPropagation();
              document.body.style.cursor = "pointer";
              onHover?.({
                label: "Residual stream · 4 gated rails",
                color: COLORS.bone,
                position: [event.point.x, event.point.y, event.point.z],
              });
            }}
            onPointerOut={() => {
              document.body.style.cursor = "";
              onHover?.(null);
            }}
          >
            <cylinderGeometry args={[0.16, 0.16, railHeight, 6]} />
            <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
          </mesh>
        </group>
      ))}

      {PULSES.map((_, index) => (
        <sprite
          key={index}
          ref={(sprite) => {
            pulseRefs.current[index] = sprite;
          }}
          material={pulseMaterial}
        />
      ))}

      <Line
        points={helixPoints}
        color="#b7b0a4"
        lineWidth={0.7}
        transparent
        opacity={0.035 + emphasis.signal * 0.08}
        depthWrite={false}
      />

      {[0, 1, 2, 3].map((index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            signalRefs.current[index] = mesh;
          }}
          material={signalMaterial}
        >
          <sphereGeometry args={[0.036, 14, 14]} />
        </mesh>
      ))}
    </group>
  );
}
