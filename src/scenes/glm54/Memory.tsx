"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { ProbeRef } from "@/content/types";
import {
  CACHE_FEED_PORT,
  COLORS,
  COMPONENTS,
  KV_MAX_LENGTH,
  KV_START,
  KV_TICK_FRACTIONS,
  LOOP_WINDOW_RADIUS,
  LOOP_WINDOW_Y,
  SPINE_X,
  SPINE_Z,
  loopDemo,
  tokenStep,
  type ChapterId,
} from "./layout";
import { createRadialTexture, smoothstep } from "./helpers";

type MemoryProps = {
  chapterId: ChapterId;
  onSelect: (chapter: ChapterId) => void;
  probeRef?: ProbeRef;
};

type CacheEndRef = { current: THREE.Vector3 };

const MEM_DIM = new THREE.Color("#12292d");
const MEM_BASE = new THREE.Color(COLORS.attention);
const BEAD_DIM = new THREE.Color("#1b262c");
const BEAD_BASE = new THREE.Color("#d8fffb");

/* ——— Main KV rail: length = context length (BF16) ————————— */

export function KvRail({
  chapterId,
  onSelect,
  probeRef,
  cacheEndRef,
}: MemoryProps & { cacheEndRef?: CacheEndRef }) {
  const level = useRef(0.2);
  const fill = useRef(0.55);
  const fillRef = useRef<THREE.Mesh>(null);
  const glowRef = useRef<THREE.Mesh>(null);
  const endRef = useRef<THREE.Group>(null);
  const markerRef = useRef<THREE.Mesh>(null);

  const setup = useMemo(() => {
    const trackMaterial = new THREE.MeshBasicMaterial({
      color: "#1b2833",
      transparent: true,
      opacity: 0.5,
      toneMapped: false,
    });
    const fillMaterial = new THREE.MeshBasicMaterial({
      color: COLORS.attention,
      transparent: true,
      opacity: 0.8,
      toneMapped: false,
    });
    const glowMaterial = new THREE.MeshBasicMaterial({
      color: COLORS.attention,
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const tickMaterial = new THREE.MeshBasicMaterial({
      color: "#bfe9e4",
      transparent: true,
      opacity: 0.5,
      toneMapped: false,
    });
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: COLORS.attention,
      transparent: true,
      opacity: 0.8,
      toneMapped: false,
    });
    const crystalMaterial = new THREE.MeshStandardMaterial({
      color: "#d8fffb",
      emissive: "#4fd8d0",
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.42,
      flatShading: true,
    });
    const glowTexture = createRadialTexture(
      "rgba(255,255,255,0.95)",
      "rgba(127,227,220,0.4)",
      "rgba(0,0,0,0)",
    );
    const glowSprite = new THREE.SpriteMaterial({
      map: glowTexture,
      color: "#7fe3dc",
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    return {
      trackMaterial,
      fillMaterial,
      glowMaterial,
      tickMaterial,
      ringMaterial,
      crystalMaterial,
      glowTexture,
      glowSprite,
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(setup).forEach((value) => {
        if (value && typeof value === "object" && "dispose" in value) {
          (value as { dispose: () => void }).dispose();
        }
      });
    };
  }, [setup]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "";
    };
  }, []);

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    const targetLevel = COMPONENTS[chapterId].kvRail;
    level.current = THREE.MathUtils.damp(level.current, targetLevel, 4.2, delta);
    const value = level.current;
    const eased = smoothstep(value);

    const targetFill = probeRef?.current.contextT ?? 0.55;
    fill.current = THREE.MathUtils.damp(fill.current, targetFill, 6, delta);
    const length = Math.max(0.12, fill.current * KV_MAX_LENGTH);

    if (fillRef.current) {
      fillRef.current.scale.x = length;
      fillRef.current.position.x = KV_START.x + length / 2;
    }
    if (glowRef.current) {
      glowRef.current.scale.x = length;
      glowRef.current.position.x = KV_START.x + length / 2;
    }
    if (endRef.current) {
      endRef.current.position.x = KV_START.x + length;
    }
    if (markerRef.current) {
      markerRef.current.rotation.x = time * 0.6;
      markerRef.current.rotation.y = time * 0.35;
    }
    if (cacheEndRef) {
      cacheEndRef.current.set(KV_START.x + length, KV_START.y, KV_START.z);
    }

    setup.trackMaterial.opacity = 0.08 + eased * 0.55;
    setup.fillMaterial.opacity = 0.16 + eased * 0.74;
    setup.glowMaterial.opacity = 0.01 + eased * 0.22;
    setup.tickMaterial.opacity = 0.06 + eased * 0.54;
    setup.glowSprite.opacity = 0.03 + eased * 0.72;
    setup.ringMaterial.opacity = 0.18 + eased * 0.72;
    setup.crystalMaterial.emissiveIntensity = 0.1 + eased * 1.05;
    setup.crystalMaterial.color.lerpColors(BEAD_DIM, BEAD_BASE, eased);
  });

  return (
    <group>
      {/* Track */}
      <mesh
        position={[KV_START.x + KV_MAX_LENGTH / 2, KV_START.y, KV_START.z]}
        material={setup.trackMaterial}
      >
        <boxGeometry args={[KV_MAX_LENGTH, 0.024, 0.04]} />
      </mesh>

      {/* Filled portion — scales with context length */}
      <mesh
        ref={glowRef}
        position={[KV_START.x, KV_START.y, KV_START.z]}
        material={setup.glowMaterial}
      >
        <boxGeometry args={[1, 0.15, 0.15]} />
      </mesh>
      <mesh
        ref={fillRef}
        position={[KV_START.x, KV_START.y, KV_START.z]}
        material={setup.fillMaterial}
      >
        <boxGeometry args={[1, 0.06, 0.06]} />
      </mesh>

      {/* Context ticks: 4K → 1M on a log sweep */}
      {KV_TICK_FRACTIONS.map((fraction) => (
        <group
          key={fraction}
          position={[KV_START.x + KV_MAX_LENGTH * fraction, KV_START.y, KV_START.z]}
        >
          <mesh material={setup.tickMaterial} position={[0, 0.11, 0]}>
            <boxGeometry args={[0.014, 0.15, 0.014]} />
          </mesh>
          <mesh material={setup.tickMaterial} position={[0, -0.01, 0]}>
            <boxGeometry args={[0.014, 0.032, 0.11]} />
          </mesh>
        </group>
      ))}

      {/* Live endpoint marker — the per-layer cache crystal on the dial */}
      <group ref={endRef} position={[KV_START.x + KV_MAX_LENGTH * 0.55, KV_START.y, KV_START.z]}>
        <sprite scale={[1.05, 1.05, 1]} material={setup.glowSprite} />
        <mesh material={setup.crystalMaterial}>
          <octahedronGeometry args={[0.115, 0]} />
        </mesh>
        <mesh ref={markerRef} material={setup.ringMaterial}>
          <torusGeometry args={[0.19, 0.013, 8, 36]} />
        </mesh>
      </group>

      {/* Hit area */}
      <mesh
        position={[KV_START.x + KV_MAX_LENGTH / 2, KV_START.y, KV_START.z]}
        onClick={(event) => {
          event.stopPropagation();
          onSelect("kv");
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
        }}
      >
        <boxGeometry args={[KV_MAX_LENGTH + 0.5, 0.6, 0.7]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  );
}

/* ——— Cache feed: the pass-2 draw line from the per-layer cache ——— */

const FEED_SEGMENTS = 44;
const FEED_TMP = new THREE.Vector3();

export function CacheFeed({
  chapterId,
  onSelect,
  probeRef,
  cacheEndRef,
}: MemoryProps & { cacheEndRef: CacheEndRef }) {
  const level = useRef(0.1);
  const pulseRefs = useRef<Array<THREE.Mesh | null>>([]);

  const setup = useMemo(() => {
    const curve = new THREE.CubicBezierCurve3(
      new THREE.Vector3(KV_START.x, KV_START.y, KV_START.z),
      new THREE.Vector3(KV_START.x, KV_START.y + 0.85, KV_START.z),
      new THREE.Vector3(
        CACHE_FEED_PORT.x + 1.15,
        CACHE_FEED_PORT.y - 0.9,
        CACHE_FEED_PORT.z + 0.32,
      ),
      CACHE_FEED_PORT.clone(),
    );
    const positions = new Float32Array((FEED_SEGMENTS + 1) * 3);
    for (let i = 0; i <= FEED_SEGMENTS; i += 1) {
      curve.getPoint(i / FEED_SEGMENTS, FEED_TMP).toArray(positions, i * 3);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const lineMaterial = new THREE.LineBasicMaterial({
      color: COLORS.attention,
      transparent: true,
      opacity: 0.1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const line = new THREE.Line(geometry, lineMaterial);
    const pulseMaterial = new THREE.MeshBasicMaterial({
      color: "#d8fffb",
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: "#9deee8",
      transparent: true,
      opacity: 0.7,
      toneMapped: false,
    });
    const nodeMaterial = new THREE.MeshStandardMaterial({
      color: "#d8fffb",
      emissive: "#4fd8d0",
      emissiveIntensity: 0.9,
      roughness: 0.24,
      metalness: 0.5,
      flatShading: true,
    });
    const haloTexture = createRadialTexture(
      "rgba(255,255,255,0.9)",
      "rgba(127,227,220,0.36)",
      "rgba(0,0,0,0)",
    );
    const haloMaterial = new THREE.SpriteMaterial({
      map: haloTexture,
      color: "#7fe3dc",
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    return {
      curve,
      geometry,
      line,
      lineMaterial,
      pulseMaterial,
      ringMaterial,
      nodeMaterial,
      haloTexture,
      haloMaterial,
    };
  }, []);

  useEffect(() => {
    return () => {
      setup.geometry.dispose();
      setup.lineMaterial.dispose();
      setup.pulseMaterial.dispose();
      setup.ringMaterial.dispose();
      setup.nodeMaterial.dispose();
      setup.haloTexture.dispose();
      setup.haloMaterial.dispose();
    };
  }, [setup]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "";
    };
  }, []);

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    const end = cacheEndRef.current;

    setup.curve.v0.copy(end);
    setup.curve.v1.set(end.x - 0.25, end.y + 0.85, end.z + 0.02);
    setup.curve.v2.set(
      CACHE_FEED_PORT.x + 1.15,
      CACHE_FEED_PORT.y - 0.9,
      CACHE_FEED_PORT.z + 0.32,
    );

    const position = setup.geometry.getAttribute("position") as THREE.BufferAttribute;
    for (let i = 0; i <= FEED_SEGMENTS; i += 1) {
      setup.curve.getPoint(i / FEED_SEGMENTS, FEED_TMP);
      position.setXYZ(i, FEED_TMP.x, FEED_TMP.y, FEED_TMP.z);
    }
    position.needsUpdate = true;

    const base = Math.max(COMPONENTS[chapterId].kvRail, COMPONENTS[chapterId].loopWindow);
    let target = base < 0.12 ? base * 0.8 : 0.18 + base * 0.78;
    let flow = 0.35;

    if (chapterId === "token" && probeRef) {
      const step = tokenStep(probeRef.current.tokenT);
      if (step.phase === "loop2") {
        target = Math.min(1, target + 0.25);
        flow = 1;
      } else if (step.phase === "arc") {
        flow = 0.75;
      } else {
        flow = 0.22;
      }
    } else if (chapterId === "loop") {
      const demo = loopDemo(time);
      if (demo.pass2 !== null) {
        target = 1;
        flow = 1;
      } else if (demo.arc !== null) {
        flow = 0.75;
      } else {
        flow = 0.28;
      }
    }

    level.current = THREE.MathUtils.damp(level.current, target, 4, delta);
    const value = level.current;
    const eased = smoothstep(Math.min(1, Math.max(0, value)));

    setup.lineMaterial.opacity = 0.015 + eased * 0.72;
    setup.pulseMaterial.opacity = 0.04 + eased * 0.82;
    setup.ringMaterial.opacity = 0.12 + eased * 0.72;
    setup.nodeMaterial.emissiveIntensity = 0.1 + eased * 1.15;
    setup.haloMaterial.opacity = 0.02 + eased * 0.4;

    const visible = eased > 0.03;
    pulseRefs.current.forEach((pulse, index) => {
      if (!pulse) return;
      pulse.visible = visible;
      if (!visible) return;
      const t = (time * 0.3 * flow + index / 3) % 1;
      setup.curve.getPoint(t, pulse.position);
      pulse.scale.setScalar((0.55 + eased * 0.65) * (0.65 + 0.35 * Math.sin(t * Math.PI)));
    });
  });

  return (
    <group>
      <primitive object={setup.line} />

      {Array.from({ length: 3 }).map((_, index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            pulseRefs.current[index] = mesh;
          }}
          material={setup.pulseMaterial}
        >
          <sphereGeometry args={[0.042, 12, 12]} />
        </mesh>
      ))}

      {/* Coupling node on the fixed 128-token window ring */}
      <group
        position={CACHE_FEED_PORT}
        onClick={(event) => {
          event.stopPropagation();
          onSelect("kv");
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
        }}
      >
        <sprite scale={[0.8, 0.8, 1]} material={setup.haloMaterial} />
        <mesh material={setup.nodeMaterial}>
          <octahedronGeometry args={[0.08, 0]} />
        </mesh>
        <mesh rotation-x={Math.PI / 2} material={setup.ringMaterial}>
          <torusGeometry args={[0.15, 0.011, 8, 32]} />
        </mesh>
      </group>
    </group>
  );
}

/* ——— Loop-pass 2 sliding window: fixed size, 128 tokens ————— */

const WINDOW_BEADS = 16;
const WINDOW_Y = LOOP_WINDOW_Y;

export function LoopWindow({ chapterId, onSelect }: MemoryProps) {
  const level = useRef(0.1);
  const groupRef = useRef<THREE.Group>(null);
  const beadsRef = useRef<THREE.InstancedMesh>(null);
  const lastLevel = useRef(-1);

  const setup = useMemo(() => {
    const ring = new THREE.MeshStandardMaterial({
      color: "#9deee8",
      emissive: "#5fe3dc",
      emissiveIntensity: 0.8,
      roughness: 0.28,
      metalness: 0.48,
    });
    const glass = new THREE.MeshBasicMaterial({
      color: "#7fe3dc",
      transparent: true,
      opacity: 0.04,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    return { ring, glass, beadColor: new THREE.Color() };
  }, []);

  useEffect(() => {
    return () => {
      setup.ring.dispose();
      setup.glass.dispose();
    };
  }, [setup]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "";
    };
  }, []);

  useLayoutEffect(() => {
    const beads = beadsRef.current;
    if (!beads) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < WINDOW_BEADS; i += 1) {
      const angle = (i / WINDOW_BEADS) * Math.PI * 2;
      dummy.position.set(
        Math.cos(angle) * LOOP_WINDOW_RADIUS,
        0,
        Math.sin(angle) * LOOP_WINDOW_RADIUS,
      );
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      beads.setMatrixAt(i, dummy.matrix);
      beads.setColorAt(i, BEAD_DIM);
    }
    beads.instanceMatrix.needsUpdate = true;
    if (beads.instanceColor) beads.instanceColor.needsUpdate = true;
  }, []);

  useFrame((_, delta) => {
    const target = COMPONENTS[chapterId].loopWindow;
    level.current = THREE.MathUtils.damp(level.current, target, 4.2, delta);
    const value = level.current;
    const eased = smoothstep(value);
    const boost = Math.pow(eased, 4);

    setup.ring.color.lerpColors(MEM_DIM, MEM_BASE, eased);
    setup.ring.emissiveIntensity = 0.08 + eased * 0.85 + boost * 0.45;
    setup.glass.opacity = 0.004 + eased * 0.045 + boost * 0.03;

    if (groupRef.current) {
      groupRef.current.rotation.y += delta * (0.02 + value * 0.08);
    }

    const beads = beadsRef.current;
    if (beads && Math.abs(value - lastLevel.current) > 0.0015) {
      lastLevel.current = value;
      setup.beadColor.lerpColors(BEAD_DIM, BEAD_BASE, eased);
      for (let i = 0; i < WINDOW_BEADS; i += 1) {
        beads.setColorAt(i, setup.beadColor);
      }
      if (beads.instanceColor) beads.instanceColor.needsUpdate = true;
    }
  });

  return (
    <group
      ref={groupRef}
      position={[SPINE_X, WINDOW_Y, SPINE_Z]}
      onClick={(event) => {
        event.stopPropagation();
        onSelect("kv");
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "";
      }}
    >
      <mesh rotation-x={Math.PI / 2} position={[0, 0.17, 0]} material={setup.ring}>
        <torusGeometry args={[LOOP_WINDOW_RADIUS, 0.014, 10, 96]} />
      </mesh>
      <mesh rotation-x={Math.PI / 2} position={[0, -0.17, 0]} material={setup.ring}>
        <torusGeometry args={[LOOP_WINDOW_RADIUS, 0.014, 10, 96]} />
      </mesh>
      <mesh material={setup.glass}>
        <cylinderGeometry args={[LOOP_WINDOW_RADIUS, LOOP_WINDOW_RADIUS, 0.34, 64, 1, true]} />
      </mesh>
      <instancedMesh
        ref={beadsRef}
        args={[undefined, undefined, WINDOW_BEADS]}
        frustumCulled={false}
        position={[0, 0, 0]}
      >
        <sphereGeometry args={[0.024, 10, 10]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  );
}
