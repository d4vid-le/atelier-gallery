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

/** Transparent emerald data-matrix used on Engram slabs. */
export function createEngramTexture(seed: number): THREE.CanvasTexture {
  const width = 384;
  const height = 768;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  const random = seeded(seed);

  ctx.clearRect(0, 0, width, height);

  const cols = 20;
  const rows = 38;
  const padX = 36;
  const padY = 44;
  const cellW = (width - padX * 2) / cols;
  const cellH = (height - padY * 2) / rows;

  for (let row = 0; row < rows; row += 1) {
    const band = 0.5 + 0.5 * (0.5 + 0.5 * Math.sin(row * 0.62 + seed));
    for (let col = 0; col < cols; col += 1) {
      const roll = random();
      if (roll < 0.42) continue;
      const alpha = (0.16 + random() * 0.56) * band;
      const x = padX + col * cellW + cellW * 0.2;
      const y = padY + row * cellH + cellH * 0.27;
      ctx.fillStyle =
        roll > 0.87
          ? `rgba(198, 255, 232, ${alpha})`
          : `rgba(96, 216, 166, ${alpha * 0.8})`;
      ctx.fillRect(x, y, cellW * 0.48, Math.max(1.2, cellH * 0.22));
    }
    if (row % 6 === 0) {
      ctx.fillStyle = "rgba(96, 216, 166, 0.1)";
      ctx.fillRect(18, padY + (row + 0.5) * cellH, width - 36, 2);
    }
  }

  ctx.strokeStyle = "rgba(96, 216, 166, 0.18)";
  ctx.lineWidth = 2;
  ctx.strokeRect(9, 9, width - 18, height - 18);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

/** 14×14 pixel-patch mosaic for DeepSeek-ViT's image input. */
export function createPatchGridTexture(): THREE.CanvasTexture {
  const size = 448;
  const cells = 14;
  const gap = 4;
  const cell = (size - gap * (cells + 1)) / cells;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const random = seeded(1214);

  ctx.fillStyle = "rgba(6, 12, 16, 0.92)";
  ctx.fillRect(0, 0, size, size);

  const palette = ["#7fe3dc", "#9fe9e4", "#d6fffb", "#2f8d95", "#3c8f9a"];

  for (let row = 0; row < cells; row += 1) {
    for (let col = 0; col < cells; col += 1) {
      const x = gap + col * (cell + gap);
      const y = gap + row * (cell + gap);
      const wave = 0.5 + 0.5 * Math.sin((col + 1) * 0.7) * Math.cos((row + 2) * 0.55);
      const brightness = 0.22 + 0.68 * wave * (0.4 + 0.6 * random());
      ctx.globalAlpha = brightness;
      ctx.fillStyle = palette[Math.floor(random() * palette.length)];
      ctx.fillRect(x, y, cell, cell);
      ctx.globalAlpha = 1;
      ctx.strokeStyle = "rgba(214, 255, 251, 0.13)";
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
