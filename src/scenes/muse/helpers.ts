import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export function useDampedNumber(target: number, lambda = 4) {
  const value = useRef(target);
  useFrame((_, delta) => {
    value.current = THREE.MathUtils.damp(value.current, target, lambda, delta);
  });
  return value;
}

export function smoothstep(value: number): number {
  const t = THREE.MathUtils.clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

export function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function createRadialTexture(
  inner: string,
  middle = "rgba(0,0,0,0)",
  outer = "rgba(0,0,0,0)",
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d")!;
  const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  gradient.addColorStop(0, inner);
  gradient.addColorStop(0.42, middle);
  gradient.addColorStop(1, outer);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 256, 256);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

/** Standard-normal samples via Box–Muller, deterministic from a seed. */
export function gaussianPoints(count: number, seed: number): THREE.Vector3[] {
  const random = seededRandom(seed);
  const points: THREE.Vector3[] = [];
  for (let i = 0; i < count; i += 1) {
    const u1 = Math.max(1e-6, random());
    const v1 = random();
    const radius1 = Math.sqrt(-2 * Math.log(u1));
    const u2 = Math.max(1e-6, random());
    const v2 = random();
    const radius2 = Math.sqrt(-2 * Math.log(u2));
    // Three independent standard normals → isotropic Gaussian in R³.
    const point = new THREE.Vector3(
      radius1 * Math.cos(Math.PI * 2 * v1),
      radius1 * Math.sin(Math.PI * 2 * v1),
      radius2 * Math.cos(Math.PI * 2 * v2),
    );
    if (point.length() > 2.75) {
      point.multiplyScalar(2.75 / point.length());
    }
    points.push(point);
  }
  return points;
}

/** Procedural 16×16 patch mosaic — the 224-pixel frame the ViT sees as 16×16 patches of 14 px. */
export function createPatchMosaicTexture(seed = 7, accent = "#7fe3dc"): THREE.CanvasTexture {
  const size = 384;
  const grid = 16;
  const gap = 3;
  const cell = (size - gap * (grid + 1)) / grid;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const random = seededRandom(seed);

  ctx.fillStyle = "rgba(5, 10, 14, 0.96)";
  ctx.fillRect(0, 0, size, size);

  const palette = [accent, "#b9fffa", "#3a9fa3", "#2a5f7a", "#a79bff", "#5a6d7a", "#d8d2c6"];

  // A simple "scene": soft horizontal band + block shape, quantised to patches.
  for (let row = 0; row < grid; row += 1) {
    for (let col = 0; col < grid; col += 1) {
      const x = gap + col * (cell + gap);
      const y = gap + row * (cell + gap);
      const cx = (col + 0.5) / grid;
      const cy = (row + 0.5) / grid;
      const inFloor = cy > 0.62;
      const dx = cx - 0.5;
      const dy = cy - 0.5;
      const inBlock = Math.abs(dx) < 0.2 && Math.abs(dy) < 0.2;
      const inTarget = Math.hypot(cx - 0.78, cy - 0.36) < 0.13;
      const wave = 0.5 + 0.5 * Math.sin(cx * 7 + cy * 4 + seed * 0.3);
      let brightness = 0.1 + 0.22 * wave * random();
      if (inFloor) brightness += 0.16 + 0.2 * random();
      if (inBlock) brightness += 0.35 * random();
      if (inTarget) brightness += 0.28;
      ctx.globalAlpha = Math.min(1, 0.25 + brightness);
      const color = inBlock
        ? Math.abs(dy) < 0.07
          ? palette[1]
          : palette[4]
        : inTarget
          ? palette[0]
          : palette[Math.floor(random() * palette.length)];
      ctx.fillStyle = color;
      ctx.fillRect(x, y, cell, cell);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = "rgba(200, 250, 246, 0.16)";
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, cell - 1, cell - 1);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}
