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
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const center = size / 2;
  const gradient = ctx.createRadialGradient(center, center, 0, center, center, center);
  gradient.addColorStop(0, inner);
  gradient.addColorStop(0.42, middle);
  gradient.addColorStop(1, outer);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  // Dither the alpha channel so the soft falloff does not band when stretched across a large quad.
  const image = ctx.getImageData(0, 0, size, size);
  const data = image.data;
  for (let i = 3; i < data.length; i += 4) {
    data[i] = Math.max(0, Math.min(255, data[i] + Math.random() * 1.3 - 0.65));
  }
  ctx.putImageData(image, 0, 0);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function createPleTexture(): THREE.CanvasTexture {
  const width = 512;
  const height = 768;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  const random = seeded(20261204);

  const cols = 32;
  const rows = 48;
  const padX = 40;
  const padY = 46;
  const cellW = (width - padX * 2) / cols;
  const cellH = (height - padY * 2) / rows;

  ctx.clearRect(0, 0, width, height);

  for (let row = 0; row < rows; row += 1) {
    const bandShade = 0.58 + 0.42 * (0.5 + 0.5 * Math.sin(row * 0.55));
    for (let col = 0; col < cols; col += 1) {
      const roll = random();
      if (roll < 0.34) continue;
      const warmth = 0.4 + random() * 0.6;
      const alpha = (0.12 + random() * 0.6) * bandShade;
      const x = padX + col * cellW + cellW * 0.2;
      const y = padY + row * cellH + cellH * 0.28;
      ctx.fillStyle =
        roll > 0.88
          ? `rgba(214, 255, 238, ${alpha})`
          : `rgba(109, 227, 174, ${alpha * warmth})`;
      ctx.fillRect(x, y, cellW * 0.52, Math.max(1.2, cellH * 0.22));
    }

    if (row % 4 === 0) {
      ctx.fillStyle = "rgba(109, 227, 174, 0.14)";
      ctx.fillRect(20, padY + (row + 0.5) * cellH, width - 40, 3);
    }
  }

  ctx.strokeStyle = "rgba(109, 227, 174, 0.22)";
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, width - 20, height - 20);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}

export function createPatchTexture(): THREE.CanvasTexture {
  const size = 256;
  const cells = 4;
  const gap = 8;
  const cell = (size - gap * (cells + 1)) / cells;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, size, size);
  const random = seeded(404);

  for (let row = 0; row < cells; row += 1) {
    for (let col = 0; col < cells; col += 1) {
      const x = gap + col * (cell + gap);
      const y = gap + row * (cell + gap);
      const brightness = 0.32 + random() * 0.58;
      const gradient = ctx.createLinearGradient(x, y, x + cell, y + cell);
      gradient.addColorStop(0, `rgba(214, 255, 250, ${brightness})`);
      gradient.addColorStop(0.55, `rgba(127, 227, 220, ${brightness * 0.82})`);
      gradient.addColorStop(1, `rgba(45, 122, 130, ${brightness * 0.75})`);
      ctx.fillStyle = gradient;
      ctx.fillRect(x, y, cell, cell);
      ctx.strokeStyle = "rgba(236, 231, 220, 0.24)";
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

export function makeCurvePoints(points: THREE.Vector3[], samples = 32): THREE.Vector3[] {
  const curve = new THREE.CatmullRomCurve3(points, false, "centripetal", 0.5);
  return curve.getPoints(samples);
}
