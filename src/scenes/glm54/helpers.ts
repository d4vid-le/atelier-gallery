import { useEffect, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export function useDampedNumber(target: number, lambda = 4) {
  const value = useRef(target);
  useFrame((_, delta) => {
    value.current = THREE.MathUtils.damp(value.current, target, lambda, delta);
  });
  return value;
}

export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return reduced;
}

export function smoothstep(value: number): number {
  const t = THREE.MathUtils.clamp(value, 0, 1);
  return t * t * (3 - 2 * t);
}

function seeded(seed: number) {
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

/** Procedural image mosaic for the GLM-5.4 vision tower input. */
export function createVisionMosaicTexture(): THREE.CanvasTexture {
  const size = 384;
  const cells = 12;
  const gap = 4;
  const cell = (size - gap * (cells + 1)) / cells;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const random = seeded(54);

  ctx.fillStyle = "rgba(5, 12, 16, 0.94)";
  ctx.fillRect(0, 0, size, size);

  const palette = ["#7fe3dc", "#8fe9e2", "#c9fbf6", "#3aa3a6", "#a79bff", "#3d5f71"];

  for (let row = 0; row < cells; row += 1) {
    for (let col = 0; col < cells; col += 1) {
      const x = gap + col * (cell + gap);
      const y = gap + row * (cell + gap);
      const wave =
        0.5 +
        0.5 *
          Math.sin((col + 1) * 0.62 + row * 0.18) *
          Math.cos((row + 2) * 0.5 - col * 0.2);
      const brightness = 0.18 + 0.7 * wave * (0.35 + 0.65 * random());
      ctx.globalAlpha = brightness;
      ctx.fillStyle = palette[Math.floor(random() * palette.length)];
      ctx.fillRect(x, y, cell, cell);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = "rgba(207, 251, 247, 0.13)";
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
