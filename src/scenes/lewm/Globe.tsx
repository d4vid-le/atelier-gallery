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
  GLOBE_C,
  GLOBE_RADIUS,
  HIST_BARS,
  HIST_SPAN,
  SIGMA_SHELL,
  SIG_U,
  sigregSpread,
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

type GlobeProps = {
  chapterId: ChapterId;
  probeRef?: ProbeRef;
  onSelect: (chapter: ChapterId) => void;
};

/** Static rose slice planes: six sampled directions through the embedding cloud. */
const SLICE_TILTS: Array<[number, number, number]> = [
  [0.35, 0.2, 0.95],
  [1.25, 0.7, 0.12],
  [0.9, 1.85, 0.55],
  [1.55, 2.5, 1.05],
  [0.2, 2.95, 0.62],
  [1.12, 1.15, 2.2],
];

export function LatentGlobe({ chapterId, probeRef, onSelect }: GlobeProps) {
  const cloudRef = useRef<THREE.InstancedMesh>(null);
  const barsRef = useRef<THREE.InstancedMesh>(null);
  const cloudGroupRef = useRef<THREE.Group>(null);
  const slicesGroupRef = useRef<THREE.Group>(null);
  const spreadRef = useRef(1);
  const lastSpreadRef = useRef(-1);
  const barsLastRef = useRef(-1);
  const cloudLevel = useDampedNumber(COMPONENTS[chapterId].cloud, 4.2);
  const sliceLevel = useDampedNumber(COMPONENTS[chapterId].slices, 4.2);

  const setup = useMemo(() => {
    const gaussians = gaussianPoints(CLOUD_POINTS, 2603);
    const random = seededRandom(77);
    const palette = [
      new THREE.Color("#fff8ea"),
      new THREE.Color("#e8e1d2"),
      new THREE.Color("#c9c2b2"),
      new THREE.Color("#b9b0ff"),
      new THREE.Color("#ffc7d9"),
      new THREE.Color("#a9e9e4"),
    ];
    const dotColors = gaussians.map(() => {
      const roll = random();
      if (roll < 0.1) return palette[3];
      if (roll < 0.18) return palette[4];
      if (roll < 0.26) return palette[5];
      return palette[Math.floor(random() * 3)];
    });

    const cloudMaterial = new THREE.MeshBasicMaterial({
      color: "#ffffff",
      transparent: true,
      opacity: 0.9,
      toneMapped: false,
    });
    const shellMaterial = new THREE.MeshBasicMaterial({
      color: "#d5eef0",
      transparent: true,
      opacity: 0.035,
      depthWrite: false,
      side: THREE.FrontSide,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    const meridianMaterial = new THREE.MeshBasicMaterial({
      color: "#d8d2c4",
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      toneMapped: false,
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
      "rgba(176,190,255,0.32)",
      "rgba(0,0,0,0)",
    );
    const haloMaterial = new THREE.SpriteMaterial({
      map: haloTexture,
      color: "#cfd6ff",
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const activeQuat = new THREE.Quaternion().setFromUnitVectors(
      new THREE.Vector3(1, 0, 0),
      SIG_U.clone().normalize(),
    );

    return {
      gaussians,
      dotColors,
      cloudMaterial,
      shellMaterial,
      meridianMaterial,
      sliceMaterial,
      activeSliceMaterial,
      barMaterial,
      axisMaterial,
      haloTexture,
      haloMaterial,
      activeQuat,
    };
  }, []);

  useEffect(() => {
    return () => {
      setup.cloudMaterial.dispose();
      setup.shellMaterial.dispose();
      setup.meridianMaterial.dispose();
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

    const spreadNow = probeRef ? sigregSpread(probeRef.current.sigregT) : 1;
    const tug = tugForChapter(chapterId, time, chapterId === "sigreg" ? spreadNow : undefined);
    let targetSpread = chapterId === "sigreg" ? spreadNow : 1;
    targetSpread *= 1 - Math.max(0, tug.drift) * 0.5;
    spreadRef.current = THREE.MathUtils.damp(spreadRef.current, targetSpread, 6, delta);
    const spread = spreadRef.current;
    const sigma = Math.max(0.024, CLOUD_SIGMA * spread);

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
      const sigmaH = 0.045 + 0.52 * spread;
      for (let i = 0; i < HIST_BARS; i += 1) {
        const x = -HIST_SPAN + (i / (HIST_BARS - 1)) * HIST_SPAN * 2;
        const height = Math.max(0.035, 0.95 * Math.exp(-0.5 * (x / sigmaH) ** 2));
        dummy.position.set(x, height / 2 + 0.012, 0);
        dummy.scale.set(1, height, 1);
        dummy.updateMatrix();
        bars.setMatrixAt(i, dummy.matrix);
      }
      bars.instanceMatrix.needsUpdate = true;
    }

    setup.cloudMaterial.opacity = 0.2 + easedCloud * 0.78;
    setup.shellMaterial.opacity = 0.012 + easedCloud * 0.028 + easedSlice * 0.02;
    setup.meridianMaterial.opacity = 0.03 + easedCloud * 0.15;
    setup.sliceMaterial.opacity = 0.012 + easedSlice * 0.42;
    setup.activeSliceMaterial.opacity = 0.04 + easedSlice * 0.86;
    setup.barMaterial.opacity = 0.03 + easedSlice * 0.93;
    setup.axisMaterial.opacity = 0.02 + easedSlice * 0.5;
    setup.haloMaterial.opacity = 0.02 + easedCloud * 0.14;

    if (cloudGroupRef.current) {
      cloudGroupRef.current.rotation.y = time * 0.035;
      cloudGroupRef.current.rotation.x = Math.sin(time * 0.11) * 0.08;
    }
    if (slicesGroupRef.current) {
      slicesGroupRef.current.rotation.y = time * 0.026 * (0.35 + easedSlice);
    }
  });

  return (
    <group>
      <sprite position={GLOBE_C} scale={[5.9, 5.9, 1]} material={setup.haloMaterial} />

      {/* The isotropic Gaussian cloud: 440 latent samples, bone with a few hue hints */}
      <group
        ref={cloudGroupRef}
        position={GLOBE_C}
        onClick={(event) => {
          event.stopPropagation();
          onSelect("sigreg");
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
        }}
      >
        <instancedMesh ref={cloudRef} args={[undefined, undefined, CLOUD_POINTS]} frustumCulled={false}>
          <sphereGeometry args={[0.023, 8, 8]} />
          <primitive object={setup.cloudMaterial} attach="material" />
        </instancedMesh>
      </group>

      {/* Glass shell */}
      <mesh
        position={GLOBE_C}
        material={setup.shellMaterial}
        onClick={(event) => {
          event.stopPropagation();
          onSelect("sigreg");
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
        }}
      >
        <sphereGeometry args={[GLOBE_RADIUS, 48, 32]} />
      </mesh>

      {/* Two meridians for a lens-like silhouette */}
      <group position={GLOBE_C}>
        <mesh rotation-x={Math.PI / 2} material={setup.meridianMaterial}>
          <torusGeometry args={[GLOBE_RADIUS + 0.005, 0.005, 6, 96]} />
        </mesh>
        <mesh rotation-y={Math.PI / 2} material={setup.meridianMaterial}>
          <torusGeometry args={[GLOBE_RADIUS + 0.005, 0.005, 6, 96]} />
        </mesh>
      </group>

      {/* Sampled SIGReg slice planes */}
      <group ref={slicesGroupRef} position={GLOBE_C}>
        {SLICE_TILTS.map((rotation, index) => (
          <mesh key={index} rotation={rotation} material={setup.sliceMaterial}>
            <torusGeometry args={[SIGMA_SHELL, 0.0105, 8, 120]} />
          </mesh>
        ))}
      </group>

      {/* Active 1D projection gauge: slice ring, axis and Gaussian histogram */}
      <group position={GLOBE_C} quaternion={setup.activeQuat}>
        <mesh rotation-y={Math.PI / 2} material={setup.activeSliceMaterial}>
          <torusGeometry args={[SIGMA_SHELL + 0.02, 0.015, 10, 128]} />
        </mesh>
        <mesh rotation-z={Math.PI / 2} material={setup.axisMaterial}>
          <cylinderGeometry args={[0.006, 0.006, SIGMA_SHELL * 2, 6]} />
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
