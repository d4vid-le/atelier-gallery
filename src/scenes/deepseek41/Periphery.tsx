"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  COMPONENTS,
  DSPARK_POS,
  LAYERS,
  PATCH_POS,
  VISION_POS,
  type ChapterId,
} from "./layout";
import {
  createPatchGridTexture,
  createRadialTexture,
  smoothstep,
  useDampedNumber,
} from "./helpers";

type PeripheryProps = {
  chapterId: ChapterId;
  onSelect: (chapter: ChapterId) => void;
};

const AQUA = new THREE.Color("#7fe3dc");
const AQUA_DIM = new THREE.Color("#143335");
const AQUA_CORE = new THREE.Color("#d9fffb");
const CORE_DIM = new THREE.Color("#25343a");
const PINK = new THREE.Color("#ff9dbf");
const PINK_DIM = new THREE.Color("#3b1d2b");
const PINK_BRIGHT = new THREE.Color("#ffd3e3");

const GEM_OFFSETS: Array<[number, number, number, number]> = [
  [0.37, 0.5, 0.06, 0.072],
  [0.53, 0.62, 0.02, 0.066],
  [0.69, 0.72, -0.02, 0.06],
  [0.83, 0.8, -0.06, 0.054],
  [0.95, 0.86, -0.1, 0.048],
];

/* ——— Vision encoder prism + patch mosaic ————————————————————— */

export function VisionEncoder({ chapterId, onSelect }: PeripheryProps) {
  const level = useDampedNumber(COMPONENTS[chapterId].vision, 4.2);
  const prismRef = useRef<THREE.Group>(null);
  const prismSpinRef = useRef<THREE.Group>(null);
  const patchRef = useRef<THREE.Group>(null);
  const pulseRefs = useRef<Array<THREE.Mesh | null>>([]);

  const setup = useMemo(() => {
    const patchTexture = createPatchGridTexture();
    const haloTexture = createRadialTexture(
      "rgba(190, 250, 248, 0.72)",
      "rgba(80, 205, 208, 0.18)",
      "rgba(0,0,0,0)",
    );

    const patchMat = new THREE.MeshBasicMaterial({
      map: patchTexture,
      color: "#d9f8ff",
      transparent: true,
      opacity: 0.8,
      toneMapped: false,
    });
    const patchEdgeMat = new THREE.LineBasicMaterial({
      color: "#9eefea",
      transparent: true,
      opacity: 0.4,
      toneMapped: false,
    });
    const prismMat = new THREE.MeshStandardMaterial({
      color: "#1a5c62",
      emissive: "#4dd1cb",
      emissiveIntensity: 0.5,
      metalness: 0.74,
      roughness: 0.14,
      flatShading: true,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    });
    const edgeMat = new THREE.LineBasicMaterial({
      color: "#9bf1eb",
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const coreMat = new THREE.MeshBasicMaterial({
      color: "#d9fffb",
      transparent: true,
      opacity: 0.9,
      toneMapped: false,
    });
    const beamMat = new THREE.LineBasicMaterial({
      color: "#7fe3dc",
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const pulseMat = new THREE.MeshBasicMaterial({
      color: "#d8fffb",
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const projectorMat = new THREE.MeshStandardMaterial({
      color: "#4fa9a7",
      emissive: "#57d8d1",
      emissiveIntensity: 0.6,
      roughness: 0.3,
      metalness: 0.7,
    });
    const halo = new THREE.SpriteMaterial({
      map: haloTexture,
      color: "#7fe3df",
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });

    const prismGeometry = new THREE.OctahedronGeometry(0.3, 0);
    const prismEdges = new THREE.EdgesGeometry(prismGeometry);
    const patchGeometry = new THREE.PlaneGeometry(1.02, 1.02);
    const patchEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.1, 1.1, 0.06));

    const prismTop = new THREE.Vector3(VISION_POS.x, VISION_POS.y + 0.56, VISION_POS.z);
    const prismExit = new THREE.Vector3(VISION_POS.x - 0.28, VISION_POS.y - 0.14, VISION_POS.z + 0.16);
    const inputPoint = new THREE.Vector3(-1.5, 0.25, 1.62);
    const patchWorld = PATCH_POS.clone();

    const curveA = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(patchWorld.x + 0.38, patchWorld.y - 0.12, patchWorld.z + 0.08),
      new THREE.Vector3(patchWorld.x + 0.72, patchWorld.y + 0.22, patchWorld.z + 0.22),
      prismTop,
    );
    const curveB = new THREE.QuadraticBezierCurve3(
      prismExit,
      new THREE.Vector3(-0.62, 0.34, 2.0),
      inputPoint,
    );

    const beamPositions: number[] = [];
    for (const curve of [curveA, curveB]) {
      const points = curve.getPoints(28);
      for (let i = 0; i < points.length - 1; i += 1) {
        beamPositions.push(points[i].x, points[i].y, points[i].z);
        beamPositions.push(points[i + 1].x, points[i + 1].y, points[i + 1].z);
      }
    }
    const beamGeometry = new THREE.BufferGeometry();
    beamGeometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(beamPositions, 3),
    );

    const projectorRings = [0.34, 0.64].map((t) => {
      const position = curveB.getPoint(t);
      const tangent = curveB.getTangent(t).normalize();
      const quaternion = new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 0, 1),
        tangent,
      );
      return { position, quaternion };
    });

    return {
      patchTexture,
      haloTexture,
      patchMat,
      patchEdgeMat,
      prismMat,
      edgeMat,
      coreMat,
      beamMat,
      pulseMat,
      projectorMat,
      halo,
      prismGeometry,
      prismEdges,
      patchGeometry,
      patchEdges,
      beamGeometry,
      curves: [curveA, curveB],
      projectorRings,
    };
  }, []);

  useEffect(() => {
    return () => {
      setup.patchTexture.dispose();
      setup.haloTexture.dispose();
      setup.patchMat.dispose();
      setup.patchEdgeMat.dispose();
      setup.prismMat.dispose();
      setup.edgeMat.dispose();
      setup.coreMat.dispose();
      setup.beamMat.dispose();
      setup.pulseMat.dispose();
      setup.projectorMat.dispose();
      setup.halo.dispose();
      setup.prismGeometry.dispose();
      setup.prismEdges.dispose();
      setup.patchGeometry.dispose();
      setup.patchEdges.dispose();
      setup.beamGeometry.dispose();
    };
  }, [setup]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "";
    };
  }, []);

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    const value = level.current;
    const eased = smoothstep(value);

    setup.patchMat.opacity = 0.3 + value * 0.7;
    setup.patchEdgeMat.opacity = 0.12 + value * 0.55;
    setup.prismMat.emissiveIntensity = 0.14 + eased * 1.3;
    setup.prismMat.opacity = 0.34 + eased * 0.34;
    setup.edgeMat.opacity = 0.14 + eased * 0.66;
    setup.coreMat.color.lerpColors(CORE_DIM, AQUA_CORE, eased);
    setup.beamMat.opacity = 0.015 + value * 0.42;
    setup.pulseMat.opacity = 0.03 + value * 0.72;
    setup.projectorMat.emissiveIntensity = 0.2 + eased * 1.1;
    setup.projectorMat.color.lerpColors(AQUA_DIM, AQUA, eased);
    setup.halo.opacity = 0.008 + value * 0.15;

    if (prismRef.current) {
      prismRef.current.position.y = VISION_POS.y + Math.sin(time * 0.8) * 0.028 * (0.35 + value);
      prismRef.current.scale.setScalar(0.92 + Math.min(1, value) * 0.08);
    }
    if (prismSpinRef.current) {
      prismSpinRef.current.rotation.y += delta * (0.1 + value * 0.48);
    }
    if (patchRef.current) {
      patchRef.current.position.y = PATCH_POS.y + Math.sin(time * 0.65 + 1.1) * 0.03;
      patchRef.current.scale.setScalar(0.94 + Math.min(1, value) * 0.06);
    }

    pulseRefs.current.forEach((mesh, index) => {
      if (!mesh) return;
      const curve = setup.curves[index === 0 ? 0 : 1];
      const t = (time * 0.3 + index * 0.37) % 1;
      mesh.position.copy(curve.getPoint(t));
      mesh.scale.setScalar(0.55 + value * 0.62);
    });
  });

  return (
    <group
      onClick={(event) => {
        event.stopPropagation();
        onSelect("periphery");
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "";
      }}
    >
      {/* Patch mosaic */}
      <group ref={patchRef} position={PATCH_POS} rotation-y={0.08}>
        <mesh geometry={setup.patchGeometry}>
          <primitive object={setup.patchMat} attach="material" />
        </mesh>
        <lineSegments geometry={setup.patchEdges}>
          <primitive object={setup.patchEdgeMat} attach="material" />
        </lineSegments>
        <mesh position={[0, 0, -0.06]}>
          <boxGeometry args={[1.08, 1.08, 0.05]} />
          <meshStandardMaterial color="#0b1418" roughness={0.42} metalness={0.6} />
        </mesh>
        <mesh>
          <boxGeometry args={[1.3, 1.3, 0.35]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>

      {/* ViT prism */}
      <group ref={prismRef} position={VISION_POS}>
        <sprite position={[0, 0, -0.35]} scale={[2.8, 2.8, 1]} material={setup.halo} />
        <group ref={prismSpinRef}>
          <mesh
            geometry={setup.prismGeometry}
            scale={[0.62, 1.86, 0.62]}
            material={setup.prismMat}
          />
          <lineSegments
            geometry={setup.prismEdges}
            scale={[0.63, 1.88, 0.63]}
            material={setup.edgeMat}
          />
          <mesh
            geometry={setup.prismGeometry}
            scale={[0.27, 0.84, 0.27]}
            material={setup.coreMat}
          />
        </group>
        <mesh>
          <boxGeometry args={[0.85, 1.5, 0.85]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>

      {/* Two-layer MLP projector rings */}
      {setup.projectorRings.map((ring, index) => (
        <mesh
          key={index}
          position={ring.position}
          quaternion={ring.quaternion}
          material={setup.projectorMat}
        >
          <torusGeometry args={[0.13 - index * 0.02, 0.014, 10, 40]} />
        </mesh>
      ))}

      {/* Patch → prism → encoder beams */}
      <lineSegments geometry={setup.beamGeometry} material={setup.beamMat} />

      {[0, 1, 2].map((index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            pulseRefs.current[index] = mesh;
          }}
          material={setup.pulseMat}
        >
          <sphereGeometry args={[0.028, 12, 12]} />
        </mesh>
      ))}
    </group>
  );
}

/* ——— DSpark speculative cluster ————————————————————————————— */

export function DSpark({ chapterId, onSelect }: PeripheryProps) {
  const level = useDampedNumber(COMPONENTS[chapterId].dspark, 4.2);
  const clusterRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Group>(null);
  const gemRefs = useRef<Array<THREE.Group | null>>([]);

  const setup = useMemo(() => {
    const haloTexture = createRadialTexture(
      "rgba(255, 190, 216, 0.72)",
      "rgba(210, 100, 140, 0.18)",
      "rgba(0,0,0,0)",
    );
    const ghost = new THREE.MeshBasicMaterial({
      color: "#ff9dbf",
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const line = new THREE.LineBasicMaterial({
      color: "#ffb3cc",
      transparent: true,
      opacity: 0.3,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const gem = new THREE.MeshBasicMaterial({
      color: "#ffd3e3",
      transparent: true,
      opacity: 0.88,
      toneMapped: false,
    });
    const halo = new THREE.SpriteMaterial({
      map: haloTexture,
      color: "#ff9dbf",
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });

    const positions: number[] = [];
    const targets = [LAYERS[37], LAYERS[38], LAYERS[39]];
    targets.forEach((meta, index) => {
      const start = new THREE.Vector3(meta.x + 0.45, meta.y, meta.z + 0.18);
      const end = new THREE.Vector3(
        DSPARK_POS.x - 0.22 + index * 0.06,
        DSPARK_POS.y - 0.2 + index * 0.1,
        DSPARK_POS.z - 0.04,
      );
      const mid = start.clone().lerp(end, 0.5);
      mid.y += 0.28;
      mid.z += 0.28;
      const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
      const pts = curve.getPoints(24);
      for (let i = 0; i < pts.length - 1; i += 1) {
        positions.push(pts[i].x, pts[i].y, pts[i].z);
        positions.push(pts[i + 1].x, pts[i + 1].y, pts[i + 1].z);
      }
    });
    // chain through the five draft gems, in cluster-local coordinates
    const chainLocal: THREE.Vector3[] = [
      new THREE.Vector3(0, 0.46, 0.08),
      ...GEM_OFFSETS.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    ];
    for (let i = 0; i < chainLocal.length - 1; i += 1) {
      const a = chainLocal[i].clone().add(DSPARK_POS);
      const b = chainLocal[i + 1].clone().add(DSPARK_POS);
      positions.push(a.x, a.y, a.z, b.x, b.y, b.z);
    }

    const lineGeometry = new THREE.BufferGeometry();
    lineGeometry.setAttribute(
      "position",
      new THREE.Float32BufferAttribute(positions, 3),
    );

    const gemGeometry = new THREE.OctahedronGeometry(1, 0);

    return {
      haloTexture,
      ghost,
      line,
      gem,
      halo,
      lineGeometry,
      gemGeometry,
    };
  }, []);

  useEffect(() => {
    return () => {
      setup.haloTexture.dispose();
      setup.ghost.dispose();
      setup.line.dispose();
      setup.gem.dispose();
      setup.halo.dispose();
      setup.lineGeometry.dispose();
      setup.gemGeometry.dispose();
    };
  }, [setup]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "";
    };
  }, []);

  useFrame((state, delta) => {
    const time = state.clock.elapsedTime;
    const value = level.current;
    const eased = smoothstep(value);

    setup.ghost.color.lerpColors(PINK_DIM, PINK, eased);
    setup.ghost.opacity = 0.06 + eased * 0.52;
    setup.line.opacity = 0.06 + eased * 0.56;
    setup.gem.color.lerpColors(PINK_DIM, PINK_BRIGHT, eased);
    setup.gem.opacity = 0.12 + eased * 0.82;
    setup.halo.opacity = 0.006 + value * 0.15;

    if (clusterRef.current) {
      clusterRef.current.position.y =
        DSPARK_POS.y + Math.sin(time * 0.65) * 0.045 * (0.35 + value);
      clusterRef.current.scale.setScalar(0.92 + Math.min(1, value) * 0.08);
    }
    if (ringRef.current) {
      ringRef.current.rotation.y += delta * (0.18 + value * 0.55);
    }
    gemRefs.current.forEach((group, index) => {
      if (!group) return;
      const [, , , size] = GEM_OFFSETS[index];
      group.position.y =
        GEM_OFFSETS[index][1] + Math.sin(time * 0.9 + index * 0.8) * 0.035;
      group.rotation.y += delta * (0.3 + value * 0.6) * (index % 2 === 0 ? 1 : -1);
      group.scale.setScalar(size * (0.9 + 0.2 * Math.min(1, value)));
    });
  });

  return (
    <group
      onClick={(event) => {
        event.stopPropagation();
        onSelect("periphery");
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        document.body.style.cursor = "";
      }}
    >
      {/* Connector curves from target layers 37–39 to the draft cluster */}
      <lineSegments geometry={setup.lineGeometry} material={setup.line} />

      <group ref={clusterRef} position={DSPARK_POS}>
        <sprite position={[0.2, 0.22, 0]} scale={[2.3, 2.3, 1]} material={setup.halo} />

        <group ref={ringRef}>
          <mesh rotation-x={Math.PI / 2} material={setup.ghost}>
            <torusGeometry args={[0.2, 0.012, 8, 44]} />
          </mesh>
          <mesh material={setup.ghost}>
            <torusGeometry args={[0.2, 0.009, 8, 44]} />
          </mesh>
          <mesh rotation-y={Math.PI / 2} material={setup.ghost}>
            <torusGeometry args={[0.2, 0.009, 8, 44]} />
          </mesh>

          {[0, 1, 2].map((k) => (
            <group key={k} position={[0, 0.2 + k * 0.11, 0.03 * k]} rotation-x={0.14 * k}>
              <mesh rotation-x={Math.PI / 2} material={setup.ghost}>
                <torusGeometry args={[0.16 - k * 0.015, 0.01, 8, 36]} />
              </mesh>
              <mesh rotation-y={Math.PI / 2} material={setup.ghost}>
                <torusGeometry args={[0.16 - k * 0.015, 0.008, 8, 36]} />
              </mesh>
            </group>
          ))}

          <mesh material={setup.ghost}>
            <octahedronGeometry args={[0.075, 0]} />
          </mesh>
        </group>

        {GEM_OFFSETS.map(([x, y, z], index) => (
          <group
            key={index}
            ref={(group) => {
              gemRefs.current[index] = group;
            }}
            position={[x, y, z]}
          >
            <mesh geometry={setup.gemGeometry} material={setup.gem} />
          </group>
        ))}

        <mesh>
          <sphereGeometry args={[1.02, 12, 12]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>
    </group>
  );
}
