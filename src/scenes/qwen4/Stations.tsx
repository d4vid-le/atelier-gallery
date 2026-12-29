"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  COLORS,
  RING_RADIUS,
  RAIL_RADIUS,
  layerAngle,
  layerKind,
  stationEmphasis,
  stationVector,
  type ChapterId,
  type QwenHoverHandler,
} from "./layout";
import { smoothstep, useDampedNumber } from "./helpers";

type StationProps = {
  layer: number;
  chapterId: ChapterId;
  onSelect: (chapter: ChapterId) => void;
  onHover?: QwenHoverHandler;
};

const GDN_BASE = new THREE.Color("#8574ff");
const GDN_DIM = new THREE.Color("#25203e");
const QSA_BASE = new THREE.Color("#4bd8d0");
const QSA_DIM = new THREE.Color("#173537");
const GDN_SHELL_BASE = new THREE.Color("#2b2749");
const GDN_SHELL_DIM = new THREE.Color("#13121e");
const QSA_SHELL_BASE = new THREE.Color("#163435");
const QSA_SHELL_DIM = new THREE.Color("#0e191a");
const GDN_CORE = new THREE.Color("#d4cbff");
const QSA_CORE = new THREE.Color("#b6f0eb");
const CORE_DIM = new THREE.Color("#2a2b36");
const STRUT_BASE = new THREE.Color("#4f4b45");
const STRUT_DIM = new THREE.Color("#1b1b20");

export function Station({ layer, chapterId, onSelect, onHover }: StationProps) {
  const kind = layerKind(layer);
  const isGdn = kind === "gdn";
  const position = useMemo(() => stationVector(layer), [layer]);
  const target = stationEmphasis(layer, chapterId);
  const [hovered, setHovered] = useState(false);
  const level = useDampedNumber(Math.min(1.12, target + (hovered ? 0.14 : 0)), 4.6);
  const groupRef = useRef<THREE.Group>(null);
  const spinRef = useRef<THREE.Group>(null);

  const materials = useMemo(() => {
    const shell = new THREE.MeshStandardMaterial({
      color: isGdn ? "#2b2749" : "#163435",
      emissive: isGdn ? "#3a2f9e" : "#1d7d78",
      emissiveIntensity: 0.16,
      roughness: 0.24,
      metalness: 0.86,
    });
    const ring = new THREE.MeshStandardMaterial({
      color: isGdn ? "#8574ff" : "#4bd8d0",
      emissive: isGdn ? "#7764ff" : "#45d4cc",
      emissiveIntensity: 0.9,
      roughness: 0.28,
      metalness: 0.46,
    });
    const accent = new THREE.MeshStandardMaterial({
      color: isGdn ? "#8574ff" : "#58cfc8",
      emissive: isGdn ? "#8b7aff" : "#6fe3db",
      emissiveIntensity: 0.7,
      roughness: 0.26,
      metalness: 0.4,
    });
    const core = new THREE.MeshBasicMaterial({
      color: isGdn ? "#d9d0ff" : "#ccf8f4",
      toneMapped: false,
    });
    const glow = new THREE.MeshBasicMaterial({
      color: isGdn ? "#6555ff" : "#3fcfc7",
      transparent: true,
      opacity: 0.05,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const strut = new THREE.MeshStandardMaterial({
      color: "#4b4741",
      emissive: isGdn ? "#6c5fe0" : "#47b9b2",
      emissiveIntensity: 0.1,
      roughness: 0.54,
      metalness: 0.58,
    });
    return { shell, ring, accent, core, glow, strut };
  }, [isGdn]);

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

  const struts = useMemo(() => {
    // Endpoints are in station-local space: the group already sits at `position`,
    // so the two nearest rail corners share its height (local y = 0).
    const cos = Math.cos(layerAngle(layer));
    const sin = Math.sin(layerAngle(layer));
    const corners: [number, number][] =
      Math.abs(cos) >= Math.abs(sin)
        ? [
            [Math.sign(cos) * RAIL_RADIUS, RAIL_RADIUS],
            [Math.sign(cos) * RAIL_RADIUS, -RAIL_RADIUS],
          ]
        : [
            [RAIL_RADIUS, Math.sign(sin) * RAIL_RADIUS],
            [-RAIL_RADIUS, Math.sign(sin) * RAIL_RADIUS],
          ];

    const up = new THREE.Vector3(0, 1, 0);
    return corners.map(([cx, cz]) => {
      const start = new THREE.Vector3(cx - position.x, 0, cz - position.z);
      const towardCenter = start.clone().negate().normalize();
      const end = towardCenter.clone().multiplyScalar(-0.34);
      const segment = end.clone().sub(start);
      const length = segment.length();
      const mid = start.clone().addScaledVector(segment, 0.5);
      const quaternion = new THREE.Quaternion().setFromUnitVectors(
        up,
        segment.clone().normalize(),
      );
      return {
        position: mid,
        quaternion: [quaternion.x, quaternion.y, quaternion.z, quaternion.w] as [
          number,
          number,
          number,
          number,
        ],
        length,
      };
    });
  }, [layer, position]);

  useFrame((_, delta) => {
    const value = level.current;
    const eased = smoothstep(Math.min(1, value));

    materials.shell.color.lerpColors(
      isGdn ? GDN_SHELL_DIM : QSA_SHELL_DIM,
      isGdn ? GDN_SHELL_BASE : QSA_SHELL_BASE,
      eased,
    );
    materials.shell.emissiveIntensity = 0.04 + eased * 0.22;

    materials.ring.color.lerpColors(isGdn ? GDN_DIM : QSA_DIM, isGdn ? GDN_BASE : QSA_BASE, eased);
    materials.ring.emissiveIntensity = isGdn
      ? 0.22 + eased * 0.88 + Math.pow(eased, 4) * 0.2
      : 0.18 + eased * 0.6 + Math.pow(eased, 4) * 0.1;

    materials.accent.color.lerpColors(isGdn ? GDN_DIM : QSA_DIM, isGdn ? GDN_BASE : QSA_BASE, eased);
    // The QSA blades carry fine geometry; keep their emissive lower so the iris stays legible.
    materials.accent.emissiveIntensity = isGdn ? 0.12 + eased * 0.66 : 0.1 + eased * 0.42;

    materials.core.color.lerpColors(CORE_DIM, isGdn ? GDN_CORE : QSA_CORE, eased);
    materials.glow.opacity = isGdn
      ? 0.003 + eased * 0.016 + Math.pow(eased, 4) * 0.022
      : 0.003 + eased * 0.009 + Math.pow(eased, 4) * 0.012;

    materials.strut.color.lerpColors(STRUT_DIM, STRUT_BASE, eased);
    materials.strut.emissiveIntensity = 0.03 + eased * 0.3;

    if (groupRef.current) {
      const scale = 0.9 + 0.1 * Math.min(1, value);
      groupRef.current.scale.setScalar(scale);
    }

    if (spinRef.current) {
      if (isGdn) {
        spinRef.current.rotation.y += delta * (0.2 + value * 0.62);
      } else {
        spinRef.current.rotation.y -= delta * (0.1 + value * 0.28);
      }
    }
  });

  const handleSelect = (event: { stopPropagation: () => void }) => {
    event.stopPropagation();
    onSelect(isGdn ? "gdn" : "qsa");
  };

  return (
    <group
      ref={groupRef}
      position={[position.x, position.y, position.z]}
      onClick={handleSelect}
      onPointerOver={(event) => {
        event.stopPropagation();
        setHovered(true);
        document.body.style.cursor = "pointer";
        onHover?.({
          label: `${isGdn ? "Gated DeltaNet" : "Qwen Sparse Attention"} · layer ${layer + 1}`,
          color: isGdn ? COLORS.gdn : COLORS.qsa,
          position: [position.x, position.y + 0.34, position.z],
        });
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = "";
        onHover?.(null);
      }}
    >
      {struts.map((strut, index) => (
        <mesh key={index} position={strut.position} quaternion={strut.quaternion}>
          <cylinderGeometry args={[0.0075, 0.0075, strut.length, 6]} />
          <primitive object={materials.strut} attach="material" />
        </mesh>
      ))}

      <mesh rotation-x={Math.PI / 2}>
        <torusGeometry args={[RING_RADIUS, 0.056, 24, 84]} />
        <primitive object={materials.shell} attach="material" />
      </mesh>
      <mesh rotation-x={Math.PI / 2}>
        <torusGeometry args={[RING_RADIUS + 0.012, 0.017, 12, 96]} />
        <primitive object={materials.ring} attach="material" />
      </mesh>
      <mesh rotation-x={Math.PI / 2}>
        <torusGeometry args={[RING_RADIUS + 0.024, 0.096, 12, 64]} />
        <primitive object={materials.glow} attach="material" />
      </mesh>

      {isGdn ? (
        <>


          <group ref={spinRef}>
            <group rotation-y={0.45}>
              <mesh rotation-x={Math.PI / 2}>
                <torusGeometry args={[0.245, 0.014, 10, 80, Math.PI * 1.45]} />
                <primitive object={materials.accent} attach="material" />
              </mesh>
            </group>
            <group rotation-y={Math.PI * 1.1}>
              <mesh rotation-x={Math.PI / 2}>
                <torusGeometry args={[0.185, 0.012, 10, 64, Math.PI * 1.15]} />
                <primitive object={materials.accent} attach="material" />
              </mesh>
            </group>
            <mesh rotation-x={Math.PI / 2} rotation-z={0.35}>
              <torusGeometry args={[0.125, 0.009, 8, 48, Math.PI * 0.9]} />
              <primitive object={materials.core} attach="material" />
            </mesh>
          </group>

          <mesh>
            <sphereGeometry args={[0.044, 20, 20]} />
            <primitive object={materials.core} attach="material" />
          </mesh>
        </>
      ) : (
        <>
          <group ref={spinRef}>
            {Array.from({ length: 12 }).map((_, index) => (
              <group key={index} rotation-y={(index / 12) * Math.PI * 2}>
                <mesh position={[0.238, 0.02, 0]} rotation-z={0.34}>
                  <boxGeometry args={[0.26, 0.013, 0.072]} />
                  <primitive object={materials.accent} attach="material" />
                </mesh>
              </group>
            ))}
          </group>

          <mesh rotation-x={Math.PI / 2}>
            <torusGeometry args={[0.145, 0.012, 10, 60]} />
            <primitive object={materials.accent} attach="material" />
          </mesh>
          <mesh scale={[0.82, 1.38, 0.82]}>
            <octahedronGeometry args={[0.076, 0]} />
            <primitive object={materials.core} attach="material" />
          </mesh>
        </>
      )}

      {/* Generous invisible hit area for the ring */}
      <mesh rotation-x={Math.PI / 2}>
        <torusGeometry args={[RING_RADIUS, 0.2, 6, 28]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  );
}
