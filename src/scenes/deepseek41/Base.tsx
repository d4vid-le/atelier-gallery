"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  COMPONENTS,
  DAIS_RADIUS,
  DAIS_TOP,
  DEC_Y0,
  DECODER_CENTER,
  DECODER_HALO_Y,
  ENC_Y0,
  ENCODER_CENTER,
  ENCODER_HALO_Y,
  GROUND_Y,
  LAYER_STEP,
  REINDEX_LAYERS,
  TOTAL_LAYERS,
  layerY,
  type ChapterId,
} from "./layout";
import { createRadialTexture, smoothstep, useDampedNumber } from "./helpers";

type BaseProps = {
  chapterId: ChapterId;
};

const POOL_TEXTURE = {
  inner: "rgba(84, 96, 196, 0.4)",
  middle: "rgba(38, 46, 104, 0.2)",
  outer: "rgba(0, 0, 0, 0)",
};

const TICK_DIM = new THREE.Color("#6b685f");
const TICK_BRIGHT = new THREE.Color("#c3bcae");
const POOL_BLOCK_DIM = new THREE.Color("#1c1720");
const POOL_BLOCK_BRIGHT = new THREE.Color("#ffd0c6");

const POOL_Y = DEC_Y0 + LAYER_STEP * 0.54;
const POOL_RADIUS = 1.34;
const POOL_BLOCK_COUNT = 24;
const BUS_ANGLE = -Math.PI / 3;

export function Base({ chapterId }: BaseProps) {
  const ticksRef = useRef<THREE.InstancedMesh>(null);
  const poolBlocksRef = useRef<THREE.InstancedMesh>(null);
  const poolGroupRef = useRef<THREE.Group>(null);
  const haloRef = useRef<THREE.MeshStandardMaterial>(null);

  const targetBuses = COMPONENTS[chapterId].buses;
  const targetPool = COMPONENTS[chapterId].pool;
  const busLevel = useDampedNumber(targetBuses, 4.2);
  const poolLevel = useDampedNumber(targetPool, 4.2);
  const lastPool = useRef(-1);

  const setup = useMemo(() => {
    const poolTexture = createRadialTexture(
      POOL_TEXTURE.inner,
      POOL_TEXTURE.middle,
      POOL_TEXTURE.outer,
    );

    const poolBlocks = {
      dim: new THREE.Color(),
      bright: new THREE.Color(),
    };

    const bluePositions: number[] = [];
    const rosePositions: number[] = [];
    const addBus = (
      target: number[],
      tower: "encoder" | "decoder",
      startY: number,
      endY: number,
    ) => {
      const center = tower === "encoder" ? ENCODER_CENTER : DECODER_CENTER;
      const x = center.x + Math.cos(BUS_ANGLE) * 0.73;
      const z = center.z + Math.sin(BUS_ANGLE) * 0.73;
      target.push(x, startY, z, x, endY, z);
    };

    // Encoder group buses: 3 groups of 6 (Full + 5 Reuse).
    [2, 8, 14].forEach((source) => {
      addBus(bluePositions, "encoder", layerY(source), layerY(source + 5) + 0.06);
    });
    // Decoder KV spine: layer 20 → 39.
    addBus(bluePositions, "decoder", layerY(20), layerY(39) + 0.08);
    // Decoder index buses: 4 Reindex groups (4 layers each).
    [24, 28, 32, 36].forEach((source) => {
      addBus(rosePositions, "decoder", layerY(source), layerY(source + 3) + 0.06);
    });

    const blueGeometry = new THREE.BufferGeometry();
    blueGeometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(bluePositions, 3),
    );
    const roseGeometry = new THREE.BufferGeometry();
    roseGeometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(rosePositions, 3),
    );

    // Index requests from candidate pool to the four Reindex layers.
    const requestPositions: number[] = [];
    const startAngle = -Math.PI / 3;
    const start = new THREE.Vector3(
      DECODER_CENTER.x + Math.cos(startAngle) * POOL_RADIUS,
      POOL_Y,
      DECODER_CENTER.z + Math.sin(startAngle) * POOL_RADIUS,
    );
    REINDEX_LAYERS.forEach((layer) => {
      const end = new THREE.Vector3(
        DECODER_CENTER.x + Math.cos(startAngle) * 0.64,
        layerY(layer),
        DECODER_CENTER.z + Math.sin(startAngle) * 0.64,
      );
      const mid = start.clone().lerp(end, 0.5);
      mid.x += 0.4;
      mid.z += 0.12;
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const pts = curve.getPoints(24);
      for (let i = 0; i < pts.length - 1; i += 1) {
        requestPositions.push(pts[i].x, pts[i].y, pts[i].z);
        requestPositions.push(pts[i + 1].x, pts[i + 1].y, pts[i + 1].z);
      }
    });
    const requestGeometry = new THREE.BufferGeometry();
    requestGeometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(requestPositions, 3),
    );

    return {
      poolTexture,
      poolBlocks,
      blueGeometry,
      roseGeometry,
      requestGeometry,
    };
  }, []);

  useEffect(() => {
    return () => {
      setup.poolTexture.dispose();
      setup.blueGeometry.dispose();
      setup.roseGeometry.dispose();
      setup.requestGeometry.dispose();
    };
  }, [setup]);

  const materials = useMemo(() => {
    const bus = new THREE.LineBasicMaterial({
      color: "#7fe3dc",
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const indexBus = new THREE.LineBasicMaterial({
      color: "#ff8b78",
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const request = new THREE.LineBasicMaterial({
      color: "#ffb2a5",
      transparent: true,
      opacity: 0.05,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const poolRing = new THREE.MeshBasicMaterial({
      color: "#ff9d8d",
      transparent: true,
      opacity: 0.05,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const poolRingBlue = new THREE.MeshBasicMaterial({
      color: "#7fe3dc",
      transparent: true,
      opacity: 0.05,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    return { bus, indexBus, request, poolRing, poolRingBlue };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((material) => material.dispose());
    };
  }, [materials]);

  useLayoutEffect(() => {
    const ticks = ticksRef.current;
    if (ticks) {
      const dummy = new THREE.Object3D();
      const color = new THREE.Color();
      for (let layer = 0; layer < TOTAL_LAYERS; layer += 1) {
        const angle = (layer / TOTAL_LAYERS) * Math.PI * 2;
        const isMajor = layer % 4 === 0 || layer === 20;
        const radius = DAIS_RADIUS - 0.34;
        dummy.position.set(
          Math.cos(angle) * radius,
          DAIS_TOP + 0.004,
          Math.sin(angle) * radius,
        );
        dummy.rotation.set(0, Math.PI / 2 - angle, 0);
        dummy.scale.set(0.013, 0.004, isMajor ? 0.23 : 0.12);
        dummy.updateMatrix();
        ticks.setMatrixAt(layer, dummy.matrix);
        color.copy(isMajor ? TICK_BRIGHT : TICK_DIM);
        ticks.setColorAt(layer, color);
      }
      ticks.instanceMatrix.needsUpdate = true;
      if (ticks.instanceColor) ticks.instanceColor.needsUpdate = true;
    }

    const blocks = poolBlocksRef.current;
    if (blocks) {
      const dummy = new THREE.Object3D();
      for (let k = 0; k < POOL_BLOCK_COUNT; k += 1) {
        const angle = (k / POOL_BLOCK_COUNT) * Math.PI * 2;
        dummy.position.set(
          DECODER_CENTER.x + Math.cos(angle) * POOL_RADIUS,
          POOL_Y,
          DECODER_CENTER.z + Math.sin(angle) * POOL_RADIUS,
        );
        dummy.rotation.set(0, Math.PI / 2 - angle, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        blocks.setMatrixAt(k, dummy.matrix);
        blocks.setColorAt(k, POOL_BLOCK_DIM);
      }
      blocks.instanceMatrix.needsUpdate = true;
      if (blocks.instanceColor) blocks.instanceColor.needsUpdate = true;
    }
  }, []);

  useFrame((_, delta) => {
    const buses = busLevel.current;
    const pool = poolLevel.current;
    const poolEased = smoothstep(pool);

    materials.bus.opacity = 0.05 + buses * 0.5;
    materials.indexBus.opacity = 0.05 + buses * 0.52;
    materials.request.opacity = 0.012 + poolEased * 0.42;
    materials.poolRing.opacity = 0.012 + poolEased * 0.34;
    materials.poolRingBlue.opacity = 0.012 + poolEased * 0.3;

    if (haloRef.current) {
      const target = chapterId === "overview" ? 0.34 : 0.16;
      haloRef.current.emissiveIntensity = THREE.MathUtils.damp(
        haloRef.current.emissiveIntensity,
        target,
        4,
        delta,
      );
    }

    if (poolGroupRef.current) {
      poolGroupRef.current.rotation.y += delta * (0.03 + pool * 0.16);
    }

    const blocks = poolBlocksRef.current;
    if (blocks && Math.abs(pool - lastPool.current) > 0.0015) {
      lastPool.current = pool;
      setup.poolBlocks.dim.lerpColors(POOL_BLOCK_DIM, POOL_BLOCK_BRIGHT, poolEased);
      for (let k = 0; k < POOL_BLOCK_COUNT; k += 1) {
        blocks.setColorAt(k, setup.poolBlocks.dim);
      }
      if (blocks.instanceColor) blocks.instanceColor.needsUpdate = true;
    }
  });

  return (
    <group>
      {/* Pool of light beneath the plinth */}
      <mesh rotation-x={-Math.PI / 2} position={[0, GROUND_Y, 0]}>
        <planeGeometry args={[26, 26]} />
        <meshBasicMaterial
          map={setup.poolTexture}
          transparent
          opacity={0.95}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* Plinth */}
      <mesh position={[0, DAIS_TOP - 0.095, 0]}>
        <cylinderGeometry args={[DAIS_RADIUS, DAIS_RADIUS + 0.07, 0.19, 128]} />
        <meshStandardMaterial
          color="#0b0c10"
          roughness={0.58}
          metalness={0.38}
          envMapIntensity={0.35}
        />
      </mesh>
      <mesh position={[0, DAIS_TOP - 0.012, 0]}>
        <cylinderGeometry args={[DAIS_RADIUS - 0.07, DAIS_RADIUS - 0.07, 0.024, 128]} />
        <meshStandardMaterial
          color="#101116"
          roughness={0.56}
          metalness={0.36}
          envMapIntensity={0.35}
        />
      </mesh>
      <mesh position={[0, DAIS_TOP - 0.03, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[DAIS_RADIUS + 0.004, 0.012, 10, 160]} />
        <meshStandardMaterial
          color="#8c8373"
          roughness={0.32}
          metalness={0.74}
          envMapIntensity={0.5}
          emissive="#d6c8a8"
          emissiveIntensity={0.1}
        />
      </mesh>
      <mesh position={[0, DAIS_TOP + 0.002, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[DAIS_RADIUS - 0.48, 0.006, 8, 160]} />
        <meshBasicMaterial color="#847e73" transparent opacity={0.34} toneMapped={false} />
      </mesh>

      <instancedMesh
        ref={ticksRef}
        args={[undefined, undefined, TOTAL_LAYERS]}
        frustumCulled={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial transparent opacity={0.78} toneMapped={false} />
      </instancedMesh>

      {/* Encoder input hub */}
      <group position={[ENCODER_CENTER.x, 0, ENCODER_CENTER.z]}>
        <mesh position={[0, DAIS_TOP + 0.006, 0]} rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.5, 0.008, 8, 64]} />
          <meshBasicMaterial color="#928b7d" transparent opacity={0.48} toneMapped={false} />
        </mesh>
        <mesh position={[0, DAIS_TOP + 0.085, 0]}>
          <sphereGeometry args={[0.062, 24, 24]} />
          <meshBasicMaterial color="#7fe3dc" toneMapped={false} />
        </mesh>
        <pointLight
          position={[0, DAIS_TOP + 0.2, 0]}
          color="#7fe3dc"
          intensity={1.8}
          distance={3}
          decay={2}
        />
      </group>

      {/* Tower collars & halos */}
      {[
        { center: ENCODER_CENTER, collar: ENC_Y0 - 0.25, halo: ENCODER_HALO_Y },
        { center: DECODER_CENTER, collar: DEC_Y0 - 0.25, halo: DECODER_HALO_Y },
      ].map((tower, index) => (
        <group key={index}>
          <mesh position={[tower.center.x, tower.collar, tower.center.z]} rotation-x={Math.PI / 2}>
            <torusGeometry args={[0.92, 0.014, 12, 96]} />
            <meshStandardMaterial
              color={index === 0 ? "#7b7568" : "#6b76a8"}
              roughness={0.34}
              metalness={0.72}
              emissive={index === 0 ? "#bfb6ff" : "#7fe3dc"}
              emissiveIntensity={0.14}
            />
          </mesh>
          <mesh position={[tower.center.x, tower.halo, tower.center.z]} rotation-x={Math.PI / 2} rotation-z={0.04}>
            <torusGeometry args={[0.92, 0.011, 10, 128]} />
            <meshStandardMaterial
              ref={index === 1 ? haloRef : undefined}
              color="#b9b2a4"
              emissive="#b7a9ff"
              emissiveIntensity={0.28}
              roughness={0.3}
              metalness={0.72}
            />
          </mesh>
          <mesh
            position={[tower.center.x, tower.halo + 0.15, tower.center.z]}
            rotation-x={Math.PI / 2}
            rotation-z={-0.05}
          >
            <torusGeometry args={[0.63, 0.006, 8, 96]} />
            <meshBasicMaterial color="#cbc4b6" transparent opacity={0.34} toneMapped={false} />
          </mesh>
          <mesh position={[tower.center.x, tower.halo + 0.075, tower.center.z]} scale={[1, 1.32, 1]}>
            <octahedronGeometry args={[0.052, 0]} />
            <meshBasicMaterial color="#e9e2d4" toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Cache buses: blue = Full/KV sources, rose = Reindex sources */}
      <lineSegments geometry={setup.blueGeometry}>
        <primitive object={materials.bus} attach="material" />
      </lineSegments>
      <lineSegments geometry={setup.roseGeometry}>
        <primitive object={materials.indexBus} attach="material" />
      </lineSegments>

      {/* Candidate pool halo around decoder layer 20 */}
      <group ref={poolGroupRef}>
        <instancedMesh
          ref={poolBlocksRef}
          args={[undefined, undefined, POOL_BLOCK_COUNT]}
          frustumCulled={false}
        >
          <boxGeometry args={[0.15, 0.034, 0.05]} />
          <meshBasicMaterial toneMapped={false} />
        </instancedMesh>
        <mesh position={[DECODER_CENTER.x, POOL_Y, DECODER_CENTER.z]} rotation-x={Math.PI / 2}>
          <torusGeometry args={[POOL_RADIUS, 0.006, 8, 96]} />
          <primitive object={materials.poolRing} attach="material" />
        </mesh>
        <mesh position={[DECODER_CENTER.x, POOL_Y + 0.06, DECODER_CENTER.z]} rotation-x={Math.PI / 2}>
          <torusGeometry args={[POOL_RADIUS + 0.12, 0.005, 8, 96]} />
          <primitive object={materials.poolRingBlue} attach="material" />
        </mesh>
      </group>

      <lineSegments geometry={setup.requestGeometry}>
        <primitive object={materials.request} attach="material" />
      </lineSegments>
    </group>
  );
}
