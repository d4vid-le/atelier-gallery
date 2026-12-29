"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { ProbeRef } from "@/content/types";
import {
  CLOUD_POINTS,
  CLOUD_SIGMA,
  COLORS,
  COMPONENTS,
  GIMBAL_RADIUS,
  HIST_BARS,
  HIST_SPAN,
  ORB_C,
  ORB_RADIUS,
  SLICE_COUNT,
  SLICE_RADIUS,
  sliceDirection,
  jepaSpreadFromLambda,
  tugForChapter,
  type ChapterId,
} from "./layout";
import {
  createRadialTexture,
  gaussianPoints,
  seededRandom,
  smoothstep,
  useDampedNumber,
} from "./helpers";

type OrbProps = {
  chapterId: ChapterId;
  probeRef?: ProbeRef;
  onSelect: (chapter: ChapterId) => void;
};

const X_AXIS = new THREE.Vector3(1, 0, 0);
const GIMBAL_A: [number, number, number] = [1.32, 0.0, 0.18];
const GIMBAL_B: [number, number, number] = [0.44, 0.32, 0.72];

export function Orb({ chapterId, probeRef, onSelect }: OrbProps) {
  const cloudRef = useRef<THREE.InstancedMesh>(null);
  const barsRef = useRef<THREE.InstancedMesh>(null);
  const cloudGroupRef = useRef<THREE.Group>(null);
  const slicesGroupRef = useRef<THREE.Group>(null);
  const gaugeRef = useRef<THREE.Group>(null);
  const spreadRef = useRef(1);
  const lastSpreadRef = useRef(-1);
  const barsLastRef = useRef(-1);
  const dirQuatRef = useRef<THREE.Quaternion | null>(null);
  const cloudLevel = useDampedNumber(COMPONENTS[chapterId].cloud, 4.2);
  const sliceLevel = useDampedNumber(COMPONENTS[chapterId].slices, 4.2);

  const setup = useMemo(() => {
    const gaussians = gaussianPoints(CLOUD_POINTS, 2511);
    const random = seededRandom(88);
    const palette = [
      new THREE.Color("#fff8ea"),
      new THREE.Color("#e8e1d2"),
      new THREE.Color("#c9c2b2"),
      new THREE.Color("#a9e9e4"),
      new THREE.Color("#b9b0ff"),
      new THREE.Color("#ffc7d9"),
    ];
    const dotColors = gaussians.map(() => {
      const roll = random();
      if (roll < 0.16) return palette[3];
      if (roll < 0.26) return palette[4];
      if (roll < 0.34) return palette[5];
      return palette[Math.floor(random() * 3)];
    });

    // Twelve sampled projection planes (rose), each a great-circle slice of the orb.
    const sliceTilts: Array<[number, number, number]> = Array.from({ length: SLICE_COUNT }, () => [
      random() * Math.PI,
      random() * Math.PI,
      random() * Math.PI,
    ]);

    const cloudMaterial = new THREE.MeshBasicMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.9,
      toneMapped: false,
    });
    const shellMaterial = new THREE.MeshBasicMaterial({
      color: "#e2f2f0",
      transparent: true,
      opacity: 0.03,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    const gimbalMaterial = new THREE.MeshStandardMaterial({
      color: "#2c3144",
      emissive: "#3d466e",
      emissiveIntensity: 0.2,
      roughness: 0.34,
      metalness: 0.82,
    });
    const sliceMaterial = new THREE.MeshBasicMaterial({
      color: COLORS.indexer,
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const activeSliceMaterial = new THREE.MeshBasicMaterial({
      color: "#ff9a84",
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const barMaterial = new THREE.MeshBasicMaterial({
      color: "#ffa08a",
      transparent: true,
      opacity: 0.9,
      toneMapped: false,
    });
    const axisMaterial = new THREE.MeshBasicMaterial({
      color: COLORS.indexer,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const haloTexture = createRadialTexture(
      "rgba(255,255,255,0.85)",
      "rgba(255,170,150,0.26)",
      "rgba(0,0,0,0)",
    );
    const haloMaterial = new THREE.SpriteMaterial({
      map: haloTexture,
      color: "#ffb4a2",
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });

    return {
      gaussians,
      dotColors,
      sliceTilts,
      cloudMaterial,
      shellMaterial,
      gimbalMaterial,
      sliceMaterial,
      activeSliceMaterial,
      barMaterial,
      axisMaterial,
      haloTexture,
      haloMaterial,
    };
  }, []);

  useEffect(() => {
    return () => {
      setup.cloudMaterial.dispose();
      setup.shellMaterial.dispose();
      setup.gimbalMaterial.dispose();
      setup.sliceMaterial.dispose();
      setup.activeSliceMaterial.dispose();
      setup.barMaterial.dispose();
      setup.axisMaterial.dispose();
      setup.haloTexture.dispose();
      setup.haloMaterial.dispose();
    };
  }, [setup]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "";
    };
  }, []);

  useLayoutEffect(() => {
    const cloud = cloudRef.current;
    if (!cloud) return;
    for (let i = 0; i < CLOUD_POINTS; i += 1) {
      cloud.setColorAt(i, setup.dotColors[i]);
    }
    if (cloud.instanceColor) cloud.instanceColor.needsUpdate = true;
  }, [setup]);

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    const cloudValue = cloudLevel.current;
    const sliceValue = sliceLevel.current;
    const easedCloud = smoothstep(Math.min(1, Math.max(0, cloudValue)));
    const easedSlice = smoothstep(Math.min(1, Math.max(0, sliceValue)));

    const lambdaT = probeRef?.current.lambdaT ?? 0.5;
    const spreadNow = chapterId === "balance" ? jepaSpreadFromLambda(lambdaT) : 1;
    const tug = tugForChapter(chapterId, time, chapterId === "balance" ? spreadNow : undefined);
    const targetSpread = spreadNow * (1 - 0.7 * Math.max(0, tug.drift));
    spreadRef.current = THREE.MathUtils.damp(spreadRef.current, targetSpread, 6, delta);
    const spread = spreadRef.current;
    const sigma = Math.max(0.032, CLOUD_SIGMA * spread);

    const cloud = cloudRef.current;
    if (cloud && (Math.abs(spread - lastSpreadRef.current) > 0.0008 || lastSpreadRef.current < 0)) {
      lastSpreadRef.current = spread;
      const dummy = new THREE.Object3D();
      const dotScale = 0.6 + 0.4 * Math.min(1, spread);
      for (let i = 0; i < CLOUD_POINTS; i += 1) {
        dummy.position.copy(setup.gaussians[i]).multiplyScalar(sigma);
        dummy.scale.setScalar(dotScale);
        dummy.updateMatrix();
        cloud.setMatrixAt(i, dummy.matrix);
      }
      cloud.instanceMatrix.needsUpdate = true;
    }

    const bars = barsRef.current;
    if (bars && Math.abs(spread - barsLastRef.current) > 0.0008) {
      barsLastRef.current = spread;
      const dummy = new THREE.Object3D();
      const sigmaH = 0.05 + 0.6 * spread;
      for (let i = 0; i < HIST_BARS; i += 1) {
        const x = -HIST_SPAN + (i / (HIST_BARS - 1)) * HIST_SPAN * 2;
        const height = Math.max(0.035, 0.95 * Math.exp(-0.5 * (x / sigmaH) ** 2));
        dummy.position.set(x, height / 2 + 0.014, 0);
        dummy.scale.set(1, height, 1);
        dummy.updateMatrix();
        bars.setMatrixAt(i, dummy.matrix);
      }
      bars.instanceMatrix.needsUpdate = true;
    }

    // Active slice gauge follows the probe's random direction (smoothed).
    const sliceT = probeRef?.current.sliceT ?? 0.3;
    const dir = sliceDirection(sliceT);
    const targetQuat = new THREE.Quaternion().setFromUnitVectors(X_AXIS, dir);
    if (!dirQuatRef.current) dirQuatRef.current = targetQuat.clone();
    dirQuatRef.current.slerp(targetQuat, 1 - Math.exp(-7 * delta));
    if (gaugeRef.current) gaugeRef.current.quaternion.copy(dirQuatRef.current);

    setup.cloudMaterial.opacity = 0.2 + easedCloud * 0.78;
    setup.shellMaterial.opacity = 0.012 + easedCloud * 0.026 + easedSlice * 0.018;
    setup.gimbalMaterial.emissiveIntensity = 0.08 + easedCloud * 0.36;
    setup.sliceMaterial.opacity = 0.01 + easedSlice * 0.36;
    setup.activeSliceMaterial.opacity = 0.04 + easedSlice * 0.86;
    setup.barMaterial.opacity = 0.03 + easedSlice * 0.93;
    setup.axisMaterial.opacity = 0.02 + easedSlice * 0.5;
    setup.haloMaterial.opacity = 0.02 + easedCloud * 0.12;

    if (cloudGroupRef.current) {
      cloudGroupRef.current.rotation.y = time * 0.03;
      cloudGroupRef.current.rotation.x = Math.sin(time * 0.1) * 0.07;
    }
    if (slicesGroupRef.current) {
      slicesGroupRef.current.rotation.y = time * 0.022 * (0.35 + easedSlice);
    }
  });

  const select = (event: { stopPropagation: () => void }) => {
    event.stopPropagation();
    onSelect("sigreg");
  };
  const hoverOn = (event: { stopPropagation: () => void }) => {
    event.stopPropagation();
    document.body.style.cursor = "pointer";
  };
  const hoverOff = () => {
    document.body.style.cursor = "";
  };

  return (
    <group>
      <sprite position={ORB_C} scale={[6.2, 6.2, 1]} material={setup.haloMaterial} />

      {/* Isotropic Gaussian cloud of embeddings */}
      <group
        ref={cloudGroupRef}
        position={ORB_C}
        onClick={select}
        onPointerOver={hoverOn}
        onPointerOut={hoverOff}
      >
        <instancedMesh ref={cloudRef} args={[undefined, undefined, CLOUD_POINTS]} frustumCulled={false}>
          <sphereGeometry args={[0.024, 8, 8]} />
          <primitive object={setup.cloudMaterial} attach="material" />
        </instancedMesh>
      </group>

      {/* Glass shell */}
      <mesh
        position={ORB_C}
        material={setup.shellMaterial}
        onClick={select}
        onPointerOver={hoverOn}
        onPointerOut={hoverOff}
      >
        <sphereGeometry args={[ORB_RADIUS, 56, 36]} />
      </mesh>

      {/* Lens cradle: two machined gimbal rings */}
      <group position={ORB_C}>
        <mesh rotation={GIMBAL_A} material={setup.gimbalMaterial}>
          <torusGeometry args={[GIMBAL_RADIUS, 0.028, 14, 120]} />
        </mesh>
        <mesh rotation={GIMBAL_B} material={setup.gimbalMaterial}>
          <torusGeometry args={[GIMBAL_RADIUS - 0.06, 0.02, 12, 110]} />
        </mesh>
      </group>

      {/* Twelve sampled rose slice planes */}
      <group ref={slicesGroupRef} position={ORB_C}>
        {setup.sliceTilts.map((rotation, index) => (
          <mesh key={index} rotation={rotation} material={setup.sliceMaterial}>
            <torusGeometry args={[SLICE_RADIUS, 0.008, 8, 120]} />
          </mesh>
        ))}
      </group>

      {/* Active 1D projection gauge */}
      <group ref={gaugeRef} position={ORB_C}>
        <mesh rotation-y={Math.PI / 2} material={setup.activeSliceMaterial}>
          <torusGeometry args={[SLICE_RADIUS + 0.02, 0.014, 10, 128]} />
        </mesh>
        <mesh rotation-z={Math.PI / 2} material={setup.axisMaterial}>
          <cylinderGeometry args={[0.006, 0.006, SLICE_RADIUS * 2, 6]} />
        </mesh>
        <instancedMesh
          ref={barsRef}
          args={[undefined, undefined, HIST_BARS]}
          frustumCulled={false}
          material={setup.barMaterial}
        >
          <boxGeometry args={[0.052, 1, 0.052]} />
        </instancedMesh>
      </group>
    </group>
  );
}
