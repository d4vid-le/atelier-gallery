"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { getView, type ChapterId } from "./layout";

type CameraRigProps = {
  chapterId: ChapterId;
  resetSignal: number;
  reducedMotion: boolean;
};

export function CameraRig({ chapterId, resetSignal, reducedMotion }: CameraRigProps) {
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const { camera, size } = useThree();
  const targetPosition = useRef(new THREE.Vector3());
  const targetLook = useRef(new THREE.Vector3());
  const flying = useRef(true);
  const userInteracted = useRef(false);

  useEffect(() => {
    if (!controlsRef.current) return;
    userInteracted.current = false;
    flying.current = true;
    if (reducedMotion) {
      const view = getView(chapterId, size.width / Math.max(1, size.height));
      camera.position.set(...view.position);
      controlsRef.current.target.set(...view.target);
      controlsRef.current.update();
      flying.current = false;
    }
    // Only re-run when the chapter or reset request changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapterId, resetSignal, reducedMotion]);

  useFrame((_, delta) => {
    const controls = controlsRef.current;
    if (!controls) return;

    const dt = Math.min(delta, 0.05);
    const view = getView(chapterId, size.width / Math.max(1, size.height));
    targetPosition.current.set(...view.position);
    targetLook.current.set(...view.target);

    if (reducedMotion) {
      camera.position.copy(targetPosition.current);
      controls.target.copy(targetLook.current);
      controls.autoRotate = false;
      return;
    }

    if (flying.current) {
      const k = 1 - Math.exp(-3.1 * dt);
      camera.position.lerp(targetPosition.current, k);
      controls.target.lerp(targetLook.current, k);
      controls.autoRotate = false;

      const arrived =
        camera.position.distanceTo(targetPosition.current) < 0.025 &&
        controls.target.distanceTo(targetLook.current) < 0.015;
      if (arrived) {
        camera.position.copy(targetPosition.current);
        controls.target.copy(targetLook.current);
        flying.current = false;
      }
    } else {
      controls.autoRotate = chapterId === "overview" && !userInteracted.current;
      controls.autoRotateSpeed = 0.32;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enablePan={false}
      enableDamping
      dampingFactor={0.075}
      rotateSpeed={0.62}
      zoomSpeed={0.68}
      minDistance={2.6}
      maxDistance={34}
      minPolarAngle={0.28}
      maxPolarAngle={Math.PI * 0.54}
      autoRotate={false}
      onStart={() => {
        flying.current = false;
        userInteracted.current = true;
        if (controlsRef.current) controlsRef.current.autoRotate = false;
      }}
    />
  );
}
