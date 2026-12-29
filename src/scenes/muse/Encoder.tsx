"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  COLORS,
  COMPONENTS,
  ENC_BARREL_HALF,
  ENC_BARREL_RADIUS,
  ENC_IN_CURVE,
  ENC_LAYERS,
  ENC_POS,
  MOSAIC_H,
  MOSAIC_POS,
  MOSAIC_W,
  PROJECTOR_CURVE,
  type ChapterId,
} from "./layout";
import {
  createPatchMosaicTexture,
  createRadialTexture,
  smoothstep,
  useDampedNumber,
} from "./helpers";

type EncoderProps = {
  chapterId: ChapterId;
  onSelect: (chapter: ChapterId) => void;
};

const CYAN = new THREE.Color(COLORS.attention);
const CYAN_DIM = new THREE.Color("#123236");

function pairPositions(curve: THREE.Curve<THREE.Vector3>, segments: number): Float32Array {
  const out: number[] = [];
  const pts = curve.getPoints(segments);
  for (let i = 0; i < pts.length - 1; i += 1) {
    out.push(pts[i].x, pts[i].y, pts[i].z, pts[i + 1].x, pts[i + 1].y, pts[i + 1].z);
  }
  return new Float32Array(out);
}

export function Encoder({ chapterId, onSelect }: EncoderProps) {
  const encoderLevel = useDampedNumber(COMPONENTS[chapterId].encoder, 4.2);
  const mosaicLevel = useDampedNumber(COMPONENTS[chapterId].mosaic, 4.2);
  const projectorLevel = useDampedNumber(COMPONENTS[chapterId].projector, 4.2);
  const inPulseRefs = useRef<Array<THREE.Mesh | null>>([]);
  const outPulseRefs = useRef<Array<THREE.Mesh | null>>([]);
  const stripARef = useRef<THREE.MeshBasicMaterial>(null);
  const stripBRef = useRef<THREE.MeshBasicMaterial>(null);
  const tempRef = useRef(new THREE.Vector3());

  const setup = useMemo(() => {
    const stripA = createPatchMosaicTexture(311, "#7fe3dc");
    const stripB = createPatchMosaicTexture(317, "#93dbe3");
    const ringMat = new THREE.MeshStandardMaterial({
      color: CYAN,
      emissive: "#5fe3dc",
      emissiveIntensity: 0.7,
      roughness: 0.28,
      metalness: 0.55,
    });
    const capMat = new THREE.MeshStandardMaterial({
      color: "#cfc9bb",
      emissive: "#7fe3dc",
      emissiveIntensity: 0.3,
      roughness: 0.3,
      metalness: 0.7,
    });
    const tubeMat = new THREE.MeshBasicMaterial({
      color: COLORS.attention,
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const haloTexture = createRadialTexture(
      "rgba(200, 252, 248, 0.85)",
      "rgba(90, 205, 205, 0.2)",
      "rgba(0,0,0,0)",
    );
    const haloMat = new THREE.SpriteMaterial({
      map: haloTexture,
      color: "#7fe3dc",
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const beamMat = new THREE.LineBasicMaterial({
      color: COLORS.attention,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const projectorMat = new THREE.MeshStandardMaterial({
      color: "#cfc9bb",
      emissive: "#7fe3dc",
      emissiveIntensity: 0.35,
      roughness: 0.28,
      metalness: 0.68,
    });
    const pulseMat = new THREE.MeshBasicMaterial({
      color: "#d8fffb",
      transparent: true,
      opacity: 0.8,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    const trackMat = new THREE.MeshStandardMaterial({
      color: "#0c0e14",
      roughness: 0.42,
      metalness: 0.7,
    });

    const inGeom = new THREE.BufferGeometry();
    inGeom.setAttribute("position", new THREE.BufferAttribute(pairPositions(ENC_IN_CURVE, 16), 3));
    const outGeom = new THREE.BufferGeometry();
    outGeom.setAttribute(
      "position",
      new THREE.BufferAttribute(pairPositions(PROJECTOR_CURVE, 34), 3),
    );

    const projectorRings = [0.33, 0.45].map((t, index) => {
      const position = PROJECTOR_CURVE.getPoint(t);
      const quaternion = new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 0, 1),
        PROJECTOR_CURVE.getTangent(t).normalize(),
      );
      return { position, quaternion, radius: 0.16 - index * 0.02 };
    });

    return {
      stripA,
      stripB,
      ringMat,
      capMat,
      tubeMat,
      haloTexture,
      haloMat,
      beamMat,
      projectorMat,
      pulseMat,
      trackMat,
      inGeom,
      outGeom,
      projectorRings,
    };
  }, []);

  useEffect(() => {
    return () => {
      setup.stripA.dispose();
      setup.stripB.dispose();
      setup.ringMat.dispose();
      setup.capMat.dispose();
      setup.tubeMat.dispose();
      setup.haloTexture.dispose();
      setup.haloMat.dispose();
      setup.beamMat.dispose();
      setup.projectorMat.dispose();
      setup.pulseMat.dispose();
      setup.trackMat.dispose();
      setup.inGeom.dispose();
      setup.outGeom.dispose();
    };
  }, [setup]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = "";
    };
  }, []);

  useFrame((state) => {
    const time = state.clock.elapsedTime;
    const encoderEased = smoothstep(Math.min(1, Math.max(0, encoderLevel.current)));
    const mosaicEased = smoothstep(Math.min(1, Math.max(0, mosaicLevel.current)));
    const projEased = smoothstep(Math.min(1, Math.max(0, projectorLevel.current)));

    setup.ringMat.color.lerpColors(CYAN_DIM, CYAN, encoderEased);
    setup.ringMat.emissiveIntensity = 0.1 + encoderEased * (1.0 + 0.25 * Math.sin(time * 1.6));
    setup.capMat.emissiveIntensity = 0.05 + encoderEased * 0.7;
    setup.tubeMat.opacity = 0.015 + encoderEased * 0.11;
    setup.haloMat.opacity = 0.02 + encoderEased * 0.2;
    setup.beamMat.opacity = 0.015 + Math.max(encoderEased, projEased) * 0.55;
    setup.projectorMat.emissiveIntensity = 0.06 + projEased * 0.85;
    setup.pulseMat.opacity = 0.05 + Math.max(mosaicEased, projEased, encoderEased) * 0.85;
    if (stripARef.current) stripARef.current.opacity = 0.06 + mosaicEased * 0.92;
    if (stripBRef.current) stripBRef.current.opacity = 0.06 + mosaicEased * 0.84;

    inPulseRefs.current.forEach((mesh, index) => {
      if (!mesh) return;
      const visible = Math.max(mosaicEased, encoderEased) > 0.04;
      mesh.visible = visible;
      if (!visible) return;
      const t = (time * 0.34 + index * 0.5) % 1;
      ENC_IN_CURVE.getPoint(t, tempRef.current);
      mesh.position.copy(tempRef.current);
      mesh.scale.setScalar(0.6 + mosaicEased * 0.55);
    });
    outPulseRefs.current.forEach((mesh, index) => {
      if (!mesh) return;
      const visible = Math.max(encoderEased, projEased) > 0.04;
      mesh.visible = visible;
      if (!visible) return;
      const t = (time * 0.24 + index / 3) % 1;
      PROJECTOR_CURVE.getPoint(t, tempRef.current);
      mesh.position.copy(tempRef.current);
      mesh.scale.setScalar(0.62 + projEased * 0.58);
    });
  });

  const stripH = (MOSAIC_H - 0.06) / 2;

  return (
    <group>
      {/* Input tile: two temporal frames, 14-pixel patches */}
      <group
        position={MOSAIC_POS}
        rotation-y={0.26}
        onClick={(event) => {
          event.stopPropagation();
          onSelect("encode");
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
        }}
      >
        <mesh position={[0, 0, -0.04]} material={setup.trackMat}>
          <boxGeometry args={[MOSAIC_W + 0.12, MOSAIC_H + 0.12, 0.05]} />
        </mesh>
        <mesh position={[0, stripH / 2 + 0.03, 0.003]}>
          <planeGeometry args={[MOSAIC_W, stripH]} />
          <meshBasicMaterial
            ref={stripARef}
            map={setup.stripA}
            color="#e4fffb"
            transparent
            opacity={0.9}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[0, -(stripH / 2 + 0.03), 0.003]}>
          <planeGeometry args={[MOSAIC_W, stripH]} />
          <meshBasicMaterial
            ref={stripBRef}
            map={setup.stripB}
            color="#cdeff2"
            transparent
            opacity={0.8}
            toneMapped={false}
          />
        </mesh>
        <mesh>
          <boxGeometry args={[MOSAIC_W + 0.34, MOSAIC_H + 0.34, 0.26]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>

      {/* Mosaic stand */}
      <mesh position={[MOSAIC_POS.x, 0.78, MOSAIC_POS.z - 0.08]} material={setup.trackMat}>
        <cylinderGeometry args={[0.03, 0.036, 1.5, 10]} />
      </mesh>
      <mesh position={[MOSAIC_POS.x, 0.045, MOSAIC_POS.z - 0.08]} material={setup.trackMat}>
        <cylinderGeometry args={[0.2, 0.25, 0.09, 24]} />
      </mesh>

      {/* Mosaic → encoder barrel */}
      <lineSegments geometry={setup.inGeom} material={setup.beamMat} />
      {[0, 1].map((index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            inPulseRefs.current[index] = mesh;
          }}
          material={setup.pulseMat}
        >
          <sphereGeometry args={[0.045, 10, 10]} />
        </mesh>
      ))}

      {/* Perception encoder barrel: 50 densely stacked ViT-G/14 layers */}
      <group
        position={ENC_POS}
        onClick={(event) => {
          event.stopPropagation();
          onSelect("encode");
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "";
        }}
      >
        <sprite position={[0, 0.1, -0.15]} scale={[3.0, 4.4, 1]} material={setup.haloMat} />
        {Array.from({ length: ENC_LAYERS }).map((_, index) => {
          const t = index / (ENC_LAYERS - 1);
          const y = -ENC_BARREL_HALF + t * ENC_BARREL_HALF * 2;
          const radius = ENC_BARREL_RADIUS + Math.sin(t * Math.PI) * 0.035;
          return (
            <mesh key={index} position={[0, y, 0]} rotation-x={Math.PI / 2} material={setup.ringMat}>
              <torusGeometry args={[radius, 0.013, 8, 44]} />
            </mesh>
          );
        })}
        <mesh material={setup.tubeMat}>
          <cylinderGeometry args={[0.19, 0.19, 2.42, 20, 1, true]} />
        </mesh>
        <mesh position={[0, ENC_BARREL_HALF + 0.03, 0]} rotation-x={Math.PI / 2} material={setup.capMat}>
          <torusGeometry args={[ENC_BARREL_RADIUS + 0.08, 0.026, 10, 44]} />
        </mesh>
        <mesh position={[0, -ENC_BARREL_HALF - 0.03, 0]} rotation-x={Math.PI / 2} material={setup.capMat}>
          <torusGeometry args={[ENC_BARREL_RADIUS + 0.08, 0.026, 10, 44]} />
        </mesh>
        <mesh position={[0, ENC_BARREL_HALF + 0.12, 0]}>
          <sphereGeometry args={[0.065, 16, 16]} />
          <meshBasicMaterial color="#d8fffb" toneMapped={false} />
        </mesh>
        <mesh>
          <boxGeometry args={[0.9, 2.7, 0.9]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
        </mesh>
      </group>

      {/* Barrel pole & foot */}
      <mesh position={[ENC_POS.x, 1.17, ENC_POS.z]} material={setup.trackMat}>
        <cylinderGeometry args={[0.036, 0.042, 2.34, 12]} />
      </mesh>
      <mesh position={[ENC_POS.x, 0.045, ENC_POS.z]} material={setup.trackMat}>
        <cylinderGeometry args={[0.26, 0.32, 0.09, 28]} />
      </mesh>
      <mesh position={[ENC_POS.x, 2.33, ENC_POS.z]} material={setup.trackMat}>
        <cylinderGeometry args={[0.17, 0.1, 0.08, 20]} />
      </mesh>

      {/* Encoder output → projector rings → embedding collar at the tower base */}
      <lineSegments geometry={setup.outGeom} material={setup.beamMat} />
      {setup.projectorRings.map((ring, index) => (
        <mesh
          key={index}
          position={ring.position}
          quaternion={ring.quaternion}
          material={setup.projectorMat}
        >
          <torusGeometry args={[ring.radius, 0.024, 10, 40]} />
        </mesh>
      ))}
      {[0, 1, 2].map((index) => (
        <mesh
          key={index}
          ref={(mesh) => {
            outPulseRefs.current[index] = mesh;
          }}
          material={setup.pulseMat}
        >
          <sphereGeometry args={[0.048, 10, 10]} />
        </mesh>
      ))}
    </group>
  );
}
