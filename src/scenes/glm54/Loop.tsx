"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { ProbeRef } from "@/content/types";
import {
  COLORS,
  COMPONENTS,
  GATE1_POS,
  GATE2_POS,
  HEAD_HALO_Y,
  LOOP_ARC_CURVE,
  LOOP_STRAND_PHASE,
  LOOP_STRAND_RADIUS,
  LOOP_STRAND_TURNS,
  LOOP_TOP_Y,
  LOOP_Y0,
  PRELUDE_LAYERS,
  SPINE_X,
  SPINE_Z,
  VALVE_RADIUS,
  VALVE_VANES,
  loopDemo,
  tokenBeadPosition,
  tokenStep,
  type ChapterId,
} from "./layout";
import { createRadialTexture, smoothstep, useDampedNumber } from "./helpers";

type LoopProps = {
  chapterId: ChapterId;
  onSelect: (chapter: ChapterId) => void;
  probeRef?: ProbeRef;
};

const ARC_BASE = new THREE.Color("#8f82ff");
const ARC_DIM = new THREE.Color("#1c1930");
const VALVE_DIM = new THREE.Color("#221d36");
const VALVE_BASE = new THREE.Color("#b9adff");
const VANE_DIM = new THREE.Color("#262040");
const VANE_BASE = new THREE.Color("#6a5bd6");
const STRAND1_BASE = new THREE.Color("#b9adff");
const STRAND1_DIM = new THREE.Color("#201b3a");
const STRAND2_BASE = new THREE.Color("#c9d6ff");
const STRAND2_DIM = new THREE.Color("#1d2238");
const BEAD_BASE = new THREE.Color("#f6f1ff");
const BEAD_GHOST = new THREE.Color("#b9d4ff");
const HALO_BASE = new THREE.Color("#b2a2ff");
const HALO_GHOST = new THREE.Color("#7fb7ff");
const SPINE_BASE = new THREE.Color(COLORS.residual);
const SPINE_DIM = new THREE.Color("#232430");

/* ——— Damp gate: a physical σ-gated β valve on the seam ring ———— */

type ValveProps = LoopProps & { which: 1 | 2 };

export function DampValve({ which, chapterId, probeRef, onSelect }: ValveProps) {
  const vaneRefs = useRef<Array<THREE.Mesh | null>>([]);
  const pointerRef = useRef<THREE.Mesh>(null);
  const gateLevel = useRef(0.3);
  const position = which === 1 ? GATE1_POS : GATE2_POS;

  const setup = useMemo(() => {
    const housing = new THREE.MeshStandardMaterial({
      color: "#4a4372",
      emissive: "#6a5bff",
      emissiveIntensity: 0.3,
      roughness: 0.3,
      metalness: 0.8,
    });
    const rim = new THREE.MeshStandardMaterial({
      color: VALVE_BASE,
      emissive: "#8c7bff",
      emissiveIntensity: 0.7,
      roughness: 0.26,
      metalness: 0.6,
    });
    const vane = new THREE.MeshStandardMaterial({
      color: "#8a80d8",
      emissive: "#7a68ff",
      emissiveIntensity: 0.4,
      roughness: 0.34,
      metalness: 0.72,
    });
    const hub = new THREE.MeshStandardMaterial({
      color: VALVE_BASE,
      emissive: "#8c7bff",
      emissiveIntensity: 0.7,
      roughness: 0.26,
      metalness: 0.66,
    });
    const pointer = new THREE.MeshBasicMaterial({ color: "#f3efff", toneMapped: false });
    const haloTexture = createRadialTexture(
      "rgba(200,188,255,0.6)",
      "rgba(124,104,255,0.14)",
      "rgba(0,0,0,0)",
    );
    const halo = new THREE.SpriteMaterial({
      map: haloTexture,
      color: "#a79bff",
      transparent: true,
      opacity: 0.1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    return { housing, rim, vane, hub, pointer, haloTexture, halo };
  }, []);

  useEffect(() => {
    return () => {
      setup.housing.dispose();
      setup.rim.dispose();
      setup.vane.dispose();
      setup.hub.dispose();
      setup.pointer.dispose();
      setup.haloTexture.dispose();
      setup.halo.dispose();
    };
  }, [setup]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "";
    };
  }, []);

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    let target = 0.24 + COMPONENTS[chapterId].loopArc * 0.5;

    if (chapterId === "token" && probeRef) {
      const step = tokenStep(probeRef.current.tokenT);
      if (which === 1) {
        const arriving =
          step.phase === "arc" ||
          (step.phase === "loop2" && step.layerIndex === PRELUDE_LAYERS);
        target = arriving ? 1 : 0.1;
      } else {
        const exiting =
          step.phase === "coda" ||
          (step.phase === "loop2" && step.layerIndex !== null && step.layerIndex >= 51);
        target = exiting ? 1 : 0.1;
      }
    } else if (chapterId === "loop") {
      const demo = loopDemo(time);
      target = 0.36 + (which === 1 ? demo.gate1 : demo.gate2) * 0.64;
    }

    gateLevel.current = THREE.MathUtils.damp(gateLevel.current, target, 5, delta);
    const level = gateLevel.current;
    const eased = smoothstep(Math.min(1, Math.max(0, level)));
    const boost = Math.pow(eased, 4);
    const open = 0.14 + eased * 0.86;

    setup.rim.color.lerpColors(VALVE_DIM, VALVE_BASE, eased);
    setup.rim.emissiveIntensity = 0.1 + eased * 1.25 + boost * 0.55;
    setup.hub.color.lerpColors(VALVE_DIM, VALVE_BASE, eased);
    setup.hub.emissiveIntensity = 0.1 + eased * 1.2 + boost * 0.5;
    setup.housing.emissiveIntensity = 0.08 + eased * 0.6;
    setup.vane.color.lerpColors(VANE_DIM, VANE_BASE, eased);
    setup.vane.emissiveIntensity = 0.12 + eased * 1.0 + boost * 0.4;
    setup.halo.opacity = 0.02 + eased * 0.14;

    for (let i = 0; i < VALVE_VANES; i += 1) {
      const mesh = vaneRefs.current[i];
      if (!mesh) continue;
      const angle = (i / VALVE_VANES) * Math.PI * 2;
      mesh.position.set(Math.cos(angle) * 0.46, 0, Math.sin(angle) * 0.46);
      mesh.rotation.y = -angle + (1 - open) * 1.05;
    }
    if (pointerRef.current) {
      const angle = Math.PI * 0.95 - open * Math.PI * 1.35;
      pointerRef.current.position.set(
        Math.cos(angle) * VALVE_RADIUS,
        0.06,
        Math.sin(angle) * VALVE_RADIUS,
      );
      pointerRef.current.scale.setScalar(0.75 + eased * 0.55);
    }
  });

  return (
    <group
      position={position}
      onClick={(event) => {
        event.stopPropagation();
        onSelect("loop");
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "";
      }}
    >
      <sprite position={[0, 0, -0.02]} scale={[2.9, 2.9, 1]} material={setup.halo} />

      {/* Housing ring clamped onto the seam between segments */}
      <mesh rotation-x={Math.PI / 2} material={setup.housing}>
        <torusGeometry args={[VALVE_RADIUS, 0.042, 14, 88]} />
      </mesh>
      <mesh rotation-x={Math.PI / 2} material={setup.rim}>
        <torusGeometry args={[VALVE_RADIUS - 0.11, 0.017, 10, 80]} />
      </mesh>

      {/* Eight iris vanes: closed when β is low, spokes open when β is high */}
      {Array.from({ length: VALVE_VANES }).map((_, index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            vaneRefs.current[index] = mesh;
          }}
          material={setup.vane}
        >
          <boxGeometry args={[0.42, 0.022, 0.11]} />
        </mesh>
      ))}

      <mesh rotation-x={Math.PI / 2} material={setup.hub}>
        <torusGeometry args={[0.24, 0.032, 12, 48]} />
      </mesh>

      {/* β pointer riding the rim */}
      <mesh ref={pointerRef} material={setup.pointer}>
        <octahedronGeometry args={[0.06, 0]} />
      </mesh>

      <mesh rotation-x={-Math.PI / 2}>
        <circleGeometry args={[VALVE_RADIUS + 0.14, 32]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  );
}

/* ——— The single return arc: L54 coil → gate 1 rim ————————————— */

export function LoopArc({ chapterId, onSelect }: LoopProps) {
  const level = useDampedNumber(COMPONENTS[chapterId].loopArc, 4.2);
  const pulseRefs = useRef<Array<THREE.Sprite | null>>([]);
  const demoPulseRef = useRef<THREE.Sprite>(null);

  const setup = useMemo(() => {
    const arcGeometry = new THREE.TubeGeometry(LOOP_ARC_CURVE, 180, 0.034, 8, false);
    const glowGeometry = new THREE.TubeGeometry(LOOP_ARC_CURVE, 130, 0.095, 8, false);

    const arcMaterial = new THREE.MeshStandardMaterial({
      color: "#8f82ff",
      emissive: "#7a68ff",
      emissiveIntensity: 0.95,
      roughness: 0.28,
      metalness: 0.55,
    });
    const glowMaterial = new THREE.MeshBasicMaterial({
      color: "#7f6dff",
      transparent: true,
      opacity: 0.05,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const collarMaterial = new THREE.MeshStandardMaterial({
      color: "#c5bcff",
      emissive: "#8c7bff",
      emissiveIntensity: 0.8,
      roughness: 0.26,
      metalness: 0.62,
    });

    const makeCollar = (t: number) => {
      const position = LOOP_ARC_CURVE.getPointAt(t);
      const quaternion = new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 0, 1),
        LOOP_ARC_CURVE.getTangentAt(t).normalize(),
      );
      return { position, quaternion };
    };

    const glowTexture = createRadialTexture(
      "rgba(255,255,255,1)",
      "rgba(180,168,255,0.45)",
      "rgba(0,0,0,0)",
    );
    const pulseMaterial = new THREE.SpriteMaterial({
      map: glowTexture,
      color: "#e1dbff",
      transparent: true,
      opacity: 0.4,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const demoMaterial = new THREE.SpriteMaterial({
      map: glowTexture,
      color: "#ffffff",
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });

    return {
      arcGeometry,
      glowGeometry,
      arcMaterial,
      glowMaterial,
      collarMaterial,
      collars: [makeCollar(0.018), makeCollar(0.955)],
      glowTexture,
      pulseMaterial,
      demoMaterial,
    };
  }, []);

  useEffect(() => {
    return () => {
      setup.arcGeometry.dispose();
      setup.glowGeometry.dispose();
      setup.arcMaterial.dispose();
      setup.glowMaterial.dispose();
      setup.collarMaterial.dispose();
      setup.glowTexture.dispose();
      setup.pulseMaterial.dispose();
      setup.demoMaterial.dispose();
    };
  }, [setup]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "";
    };
  }, []);

  useFrame((state) => {
    const time = state.clock.elapsedTime;
    const value = level.current;
    const eased = smoothstep(value);
    const boost = Math.pow(eased, 4);
    const demo = chapterId === "loop" ? loopDemo(time) : null;

    setup.arcMaterial.color.lerpColors(ARC_DIM, ARC_BASE, eased);
    setup.arcMaterial.emissiveIntensity = 0.08 + eased * 1.0 + boost * 0.5;
    setup.glowMaterial.opacity = 0.004 + eased * 0.04 + boost * 0.04;
    setup.collarMaterial.color.lerpColors(VALVE_DIM, VALVE_BASE, eased);
    setup.collarMaterial.emissiveIntensity = 0.08 + eased * 1.05 + boost * 0.4;
    setup.pulseMaterial.opacity =
      (0.03 + value * 0.62) * (demo ? 0.55 : 1) * (chapterId === "token" ? 0.5 : 1);

    pulseRefs.current.forEach((sprite, index) => {
      if (!sprite) return;
      const t = (time * 0.075 + index * 0.5) % 1;
      LOOP_ARC_CURVE.getPointAt(t, sprite.position);
      const edge = Math.sin(t * Math.PI);
      sprite.scale.setScalar((0.2 + value * 0.2) * (0.5 + 0.5 * edge));
    });

    const demoPulse = demoPulseRef.current;
    if (demoPulse) {
      if (demo?.arc !== null && demo?.arc !== undefined) {
        LOOP_ARC_CURVE.getPointAt(Math.min(0.999, Math.max(0.001, demo.arc)), demoPulse.position);
        const edge = Math.sin(demo.arc * Math.PI);
        demoPulse.scale.setScalar(0.32 + edge * 0.5);
        setup.demoMaterial.opacity = 0.55 + edge * 0.4;
      } else {
        setup.demoMaterial.opacity = 0;
        demoPulse.scale.setScalar(0.001);
      }
    }
  });

  return (
    <group>
      <mesh
        geometry={setup.arcGeometry}
        material={setup.arcMaterial}
        onClick={(event) => {
          event.stopPropagation();
          onSelect("loop");
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
        }}
      />
      <mesh geometry={setup.glowGeometry} material={setup.glowMaterial} />

      {/* Couplers where the cable leaves the L54 coil and enters gate 1 */}
      {setup.collars.map((collar, index) => (
        <mesh
          key={index}
          position={collar.position}
          quaternion={collar.quaternion}
          material={setup.collarMaterial}
        >
          <torusGeometry args={[0.088, 0.024, 10, 32]} />
        </mesh>
      ))}

      {Array.from({ length: 2 }).map((_, index) => (
        <sprite
          key={index}
          ref={(sprite) => {
            pulseRefs.current[index] = sprite;
          }}
          material={setup.pulseMaterial}
        />
      ))}
      <sprite ref={demoPulseRef} material={setup.demoMaterial} />
    </group>
  );
}

/* ——— Two strands through the same 28 coils ——————————————————— */
/* Pass 1: solid violet, carries the indexer. Pass 2: ghosted cool
   blue, carries no indexer and draws from the pass-1 cache.        */

const STRAND1_BEADS = 2;
const STRAND2_BEADS = 2;

function strandCurve(phase: number) {
  const y0 = LOOP_Y0 + 0.02;
  const y1 = LOOP_TOP_Y - 0.02;
  const points: THREE.Vector3[] = [];
  const segments = 96;
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const angle = phase + t * LOOP_STRAND_TURNS * Math.PI * 2;
    points.push(
      new THREE.Vector3(
        SPINE_X + Math.cos(angle) * LOOP_STRAND_RADIUS,
        y0 + (y1 - y0) * t,
        SPINE_Z + Math.sin(angle) * LOOP_STRAND_RADIUS,
      ),
    );
  }
  return new THREE.CatmullRomCurve3(points, false, "centripetal", 0.5);
}

export function LoopStrands({ chapterId, probeRef, onSelect }: LoopProps) {
  const strand1Level = useDampedNumber(COMPONENTS[chapterId].loopStrand1, 4.0);
  const strand2Level = useDampedNumber(COMPONENTS[chapterId].loopStrand2, 4.0);
  const bead1Refs = useRef<Array<THREE.Mesh | null>>([]);
  const bead2Refs = useRef<Array<THREE.Mesh | null>>([]);

  const setup = useMemo(() => {
    const curve1 = strandCurve(LOOP_STRAND_PHASE);
    const curve2 = strandCurve(LOOP_STRAND_PHASE + Math.PI);
    const material1 = new THREE.MeshStandardMaterial({
      color: "#b9adff",
      emissive: "#8c7bff",
      emissiveIntensity: 0.9,
      roughness: 0.25,
      metalness: 0.5,
    });
    const material2 = new THREE.MeshBasicMaterial({
      color: "#aebcff",
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const geometry1 = new THREE.TubeGeometry(curve1, 192, 0.021, 6, false);
    const geometry2 = new THREE.TubeGeometry(curve2, 192, 0.015, 6, false);
    const beadMaterial1 = new THREE.MeshBasicMaterial({
      color: "#f4efff",
      transparent: true,
      opacity: 0.9,
      toneMapped: false,
    });
    const beadMaterial2 = new THREE.MeshBasicMaterial({
      color: "#dbe9ff",
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const haloTexture = createRadialTexture(
      "rgba(255,255,255,0.95)",
      "rgba(160,140,255,0.45)",
      "rgba(0,0,0,0)",
    );
    const haloTexture2 = createRadialTexture(
      "rgba(240,248,255,0.95)",
      "rgba(120,170,255,0.4)",
      "rgba(0,0,0,0)",
    );
    const halo1 = new THREE.SpriteMaterial({
      map: haloTexture,
      color: "#cdc4ff",
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const halo2 = new THREE.SpriteMaterial({
      map: haloTexture2,
      color: "#a9c8ff",
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    return {
      curve1,
      curve2,
      material1,
      material2,
      geometry1,
      geometry2,
      beadMaterial1,
      beadMaterial2,
      haloTexture,
      haloTexture2,
      halo1,
      halo2,
    };
  }, []);

  useEffect(() => {
    return () => {
      setup.material1.dispose();
      setup.material2.dispose();
      setup.geometry1.dispose();
      setup.geometry2.dispose();
      setup.beadMaterial1.dispose();
      setup.beadMaterial2.dispose();
      setup.haloTexture.dispose();
      setup.haloTexture2.dispose();
      setup.halo1.dispose();
      setup.halo2.dispose();
    };
  }, [setup]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "";
    };
  }, []);

  useFrame((state) => {
    const time = state.clock.elapsedTime;
    const demo = chapterId === "loop" ? loopDemo(time) : null;
    const step = chapterId === "token" && probeRef ? tokenStep(probeRef.current.tokenT) : null;

    let level1 = strand1Level.current;
    let level2 = strand2Level.current;
    if (step) {
      if (step.phase === "loop1") {
        level2 *= 0.22;
      } else if (step.phase === "arc") {
        level1 *= 0.35;
        level2 *= 0.3;
      } else if (step.phase === "loop2") {
        level1 *= 0.28;
      } else {
        level1 *= 0.5;
        level2 *= 0.35;
      }
    }
    if (demo) {
      if (demo.pass1 !== null) level2 *= 0.55;
      if (demo.arc !== null) level1 *= 0.6;
      if (demo.pass2 !== null) level1 *= 0.5;
    }

    const eased1 = smoothstep(Math.min(1, Math.max(0, level1)));
    const eased2 = smoothstep(Math.min(1, Math.max(0, level2)));

    setup.material1.color.lerpColors(STRAND1_DIM, STRAND1_BASE, eased1);
    setup.material1.emissiveIntensity = 0.06 + eased1 * 1.15;
    setup.material2.color.lerpColors(STRAND2_DIM, STRAND2_BASE, eased2);
    setup.material2.opacity = 0.012 + eased2 * 0.62;
    setup.beadMaterial1.opacity = 0.12 + eased1 * 0.85;
    setup.beadMaterial2.opacity = 0.12 + eased2 * 0.82;
    setup.halo1.opacity = 0.12 + eased1 * 0.7;
    setup.halo2.opacity = 0.1 + eased2 * 0.75;

    // Pass 1 lead
    let lead1: number | null = null;
    let trail1: number | null = null;
    if (demo) {
      if (demo.pass1 !== null) {
        lead1 = demo.pass1;
        trail1 = demo.pass1 - 0.07;
      }
    } else if (step) {
      if (step.phase === "loop1" && step.layerIndex !== null) {
        lead1 = Math.min(0.995, (step.layerIndex - PRELUDE_LAYERS + 0.5) / 28);
      }
    } else {
      lead1 = (time * 0.062) % 1;
      trail1 = (lead1 - 0.09 + 1) % 1;
    }

    // Pass 2 lead
    let lead2: number | null = null;
    let trail2: number | null = null;
    if (demo) {
      if (demo.pass2 !== null) {
        lead2 = demo.pass2;
        trail2 = demo.pass2 - 0.07;
      }
    } else if (step) {
      if (step.phase === "loop2" && step.layerIndex !== null) {
        lead2 = Math.min(0.995, (step.layerIndex - PRELUDE_LAYERS + 0.5) / 28);
      }
    } else {
      lead2 = (time * 0.05 + 0.3) % 1;
      trail2 = (lead2 - 0.1 + 1) % 1;
    }

    const firstVisible = eased1 > 0.04;
    const secondVisible = eased2 > 0.04;

    bead1Refs.current.forEach((mesh, index) => {
      if (!mesh) return;
      const t = index === 0 ? lead1 : trail1;
      if (t === null || t <= 0 || t >= 1 || !firstVisible) {
        mesh.visible = false;
        return;
      }
      mesh.visible = true;
      setup.curve1.getPointAt(Math.min(0.999, Math.max(0.001, t)), mesh.position);
      const taper = index === 0 ? 1 : 0.62;
      mesh.scale.setScalar(taper * (0.62 + eased1 * 0.55));
    });

    bead2Refs.current.forEach((mesh, index) => {
      if (!mesh) return;
      const t = index === 0 ? lead2 : trail2;
      if (t === null || t <= 0 || t >= 1 || !secondVisible) {
        mesh.visible = false;
        return;
      }
      mesh.visible = true;
      setup.curve2.getPointAt(Math.min(0.999, Math.max(0.001, t)), mesh.position);
      const taper = index === 0 ? 1 : 0.6;
      mesh.scale.setScalar(taper * (0.52 + eased2 * 0.48));
    });
  });

  return (
    <group>
      <mesh
        geometry={setup.geometry1}
        material={setup.material1}
        onClick={(event) => {
          event.stopPropagation();
          onSelect("loop");
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
        }}
      />
      <mesh geometry={setup.geometry2} material={setup.material2} />

      {Array.from({ length: STRAND1_BEADS }).map((_, index) => (
        <mesh
          key={`p1-${index}`}
          ref={(mesh) => {
            bead1Refs.current[index] = mesh;
          }}
          material={setup.beadMaterial1}
          visible={false}
        >
          <sphereGeometry args={[0.062, 14, 14]} />
          {index === 0 ? <sprite scale={[0.62, 0.62, 1]} material={setup.halo1} /> : null}
        </mesh>
      ))}
      {Array.from({ length: STRAND2_BEADS }).map((_, index) => (
        <mesh
          key={`p2-${index}`}
          ref={(mesh) => {
            bead2Refs.current[index] = mesh;
          }}
          material={setup.beadMaterial2}
          visible={false}
        >
          <sphereGeometry args={[0.058, 14, 14]} />
          {index === 0 ? <sprite scale={[0.6, 0.6, 1]} material={setup.halo2} /> : null}
        </mesh>
      ))}
    </group>
  );
}

/* ——— Bone residual spine + scrubbable token bead ——————————— */

export function SpineFlow({ chapterId, probeRef, onSelect }: LoopProps) {
  const spineLevel = useDampedNumber(COMPONENTS[chapterId].spine, 4.2);
  const tokenLevel = useRef(0);
  const ghostLevel = useRef(0);
  const spineMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const beadMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const haloMatRef = useRef<THREE.SpriteMaterial>(null);
  const beadRingMatRef = useRef<THREE.MeshBasicMaterial>(null);
  const beadRef = useRef<THREE.Group>(null);
  const spinePulseRefs = useRef<Array<THREE.Mesh | null>>([]);

  const haloTexture = useMemo(
    () =>
      createRadialTexture(
        "rgba(255,255,255,1)",
        "rgba(197,188,255,0.5)",
        "rgba(0,0,0,0)",
      ),
    [],
  );
  const pulseMaterial = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: "#f2edff",
        transparent: true,
        opacity: 0.3,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        toneMapped: false,
      }),
    [],
  );

  useEffect(() => {
    return () => {
      haloTexture.dispose();
      pulseMaterial.dispose();
    };
  }, [haloTexture, pulseMaterial]);

  const spineTop = HEAD_HALO_Y + 0.02;
  const spineBottom = 0.1;
  const spineHeight = spineTop - spineBottom;

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    const value = spineLevel.current;
    const eased = smoothstep(value);

    if (spineMatRef.current) {
      spineMatRef.current.color.copy(SPINE_DIM).lerp(SPINE_BASE, eased);
      spineMatRef.current.emissiveIntensity = 0.06 + eased * 0.7;
    }
    pulseMaterial.opacity = Math.max(
      0.0,
      0.02 + value * 0.5 - (chapterId === "token" ? 0.35 : 0),
    );

    // Slow rising pulses on the residual spine.
    spinePulseRefs.current.forEach((mesh, index) => {
      if (!mesh) return;
      const phase = (time * 0.055 + index * 0.33) % 1;
      mesh.position.y = spineBottom + phase * spineHeight;
      const edge = Math.sin(phase * Math.PI);
      mesh.scale.setScalar(0.55 + 0.55 * edge);
    });

    // Token bead — only on the token stop. Dimmer, cooler and smaller on pass 2.
    const targetToken = chapterId === "token" ? 1 : 0;
    tokenLevel.current = THREE.MathUtils.damp(tokenLevel.current, targetToken, 6, delta);
    const tv = tokenLevel.current;

    let targetGhost = 0;
    if (chapterId === "token" && probeRef) {
      const step = tokenStep(probeRef.current.tokenT);
      if (step.phase === "loop2") targetGhost = 1;
    }
    ghostLevel.current = THREE.MathUtils.damp(ghostLevel.current, targetGhost, 7, delta);
    const ghost = ghostLevel.current;

    if (beadMatRef.current) {
      beadMatRef.current.opacity = tv * (1 - ghost * 0.3);
      beadMatRef.current.color.lerpColors(BEAD_BASE, BEAD_GHOST, ghost);
    }
    if (haloMatRef.current) {
      haloMatRef.current.opacity = tv * (0.85 - ghost * 0.35);
      haloMatRef.current.color.lerpColors(HALO_BASE, HALO_GHOST, ghost);
    }
    if (beadRingMatRef.current) {
      beadRingMatRef.current.opacity = 0.8 - ghost * 0.4;
      beadRingMatRef.current.color.lerpColors(BEAD_BASE, BEAD_GHOST, ghost);
    }
    if (beadRef.current) {
      beadRef.current.visible = tv > 0.01;
      if (probeRef) {
        tokenBeadPosition(probeRef.current.tokenT, beadRef.current.position);
      }
      const pulse = 1 + Math.sin(time * 5) * 0.08;
      beadRef.current.scale.setScalar((0.75 + tv * 0.35) * (1 - ghost * 0.2) * pulse);
    }
  });

  return (
    <group>
      <mesh
        position={[SPINE_X, spineBottom + spineHeight / 2, SPINE_Z]}
        onClick={(event) => {
          event.stopPropagation();
          onSelect("token");
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
        }}
      >
        <cylinderGeometry args={[0.017, 0.017, spineHeight, 10]} />
        <meshStandardMaterial
          ref={spineMatRef}
          color={COLORS.residual}
          emissive="#cfc4ff"
          emissiveIntensity={0.4}
          roughness={0.3}
          metalness={0.66}
        />
      </mesh>

      {[0, 1, 2].map((index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            spinePulseRefs.current[index] = mesh;
          }}
          position={[SPINE_X, 2, SPINE_Z]}
          material={pulseMaterial}
        >
          <sphereGeometry args={[0.032, 12, 12]} />
        </mesh>
      ))}

      <group ref={beadRef} position={[SPINE_X, 0.6, SPINE_Z]} visible={false}>
        <mesh>
          <sphereGeometry args={[0.075, 20, 20]} />
          <meshBasicMaterial
            ref={beadMatRef}
            color="#f4efff"
            transparent
            opacity={0}
            toneMapped={false}
          />
        </mesh>
        <sprite scale={[0.95, 0.95, 1]}>
          <spriteMaterial
            ref={haloMatRef}
            map={haloTexture}
            color="#b2a2ff"
            transparent
            opacity={0}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </sprite>
        <mesh rotation-x={Math.PI / 2}>
          <torusGeometry args={[0.14, 0.008, 8, 32]} />
          <meshBasicMaterial
            ref={beadRingMatRef}
            color="#ffe8ff"
            transparent
            opacity={0.8}
            toneMapped={false}
          />
        </mesh>
      </group>
    </group>
  );
}
