"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { type MutableRefObject, useEffect, useRef } from "react";
import * as THREE from "three";
import type { DockTrackingState } from "@/components/bench/ModuleTrayAndDock";
import {
  BENCH_STATIONS,
  type BenchQualityTier,
  type BenchStationId,
  SPEC_INSPECT_POSES,
  type SpecInspectMode,
} from "@/components/bench/stations";

const STIFFNESS = 42;
const DAMPING = 2 * Math.sqrt(STIFFNESS); // Critically damped (zeta = 1.0): zero bounce, zero float

function stepCriticallyDamped(
  current: THREE.Vector3,
  velocity: THREE.Vector3,
  target: THREE.Vector3,
  dt: number
): void {
  const displacementX = current.x - target.x;
  const displacementY = current.y - target.y;
  const displacementZ = current.z - target.z;

  const accelX = -STIFFNESS * displacementX - DAMPING * velocity.x;
  const accelY = -STIFFNESS * displacementY - DAMPING * velocity.y;
  const accelZ = -STIFFNESS * displacementZ - DAMPING * velocity.z;

  velocity.x += accelX * dt;
  velocity.y += accelY * dt;
  velocity.z += accelZ * dt;

  current.x += velocity.x * dt;
  current.y += velocity.y * dt;
  current.z += velocity.z * dt;
}

/**
 * Critically damped mechanical camera controller that glides across the
 * continuous workbench between station poses without bounce or overshoot.
 */
export function CameraRig({
  targetStation,
  specInspectMode = "none",
  qualityTier,
  pointerRef,
  dockTrackingRef,
  onFlightChange,
}: {
  targetStation: BenchStationId;
  specInspectMode?: SpecInspectMode;
  qualityTier: BenchQualityTier;
  pointerRef: MutableRefObject<{ x: number; y: number }>;
  dockTrackingRef?: MutableRefObject<DockTrackingState>;
  onFlightChange: (inFlight: boolean) => void;
}): null {
  const getThree = useThree((state) => state.get);
  const invalidate = useThree((state) => state.invalidate);

  const currentPosRef = useRef(
    new THREE.Vector3(...BENCH_STATIONS[targetStation].cameraPosition)
  );
  const currentLookRef = useRef(
    new THREE.Vector3(...BENCH_STATIONS[targetStation].cameraTarget)
  );
  const posVelRef = useRef(new THREE.Vector3());
  const lookVelRef = useRef(new THREE.Vector3());

  const targetPosVec = useRef(new THREE.Vector3());
  const targetLookVec = useRef(new THREE.Vector3());
  const heroPushRef = useRef(0);
  const specApproachRef = useRef(0);
  const initializedRef = useRef(false);
  const inFlightRef = useRef(false);

  // Snap immediately on initial mount and on reduced-motion station jumps
  useEffect(() => {
    const activePose =
      targetStation === "spec" && specInspectMode !== "none"
        ? SPEC_INSPECT_POSES[specInspectMode]
        : BENCH_STATIONS[targetStation];

    if (!initializedRef.current || qualityTier === "reduced-motion") {
      const startBackZ = !initializedRef.current && targetStation === "lightbox" && qualityTier !== "reduced-motion" ? 0.56 : 0;
      const startUpY = !initializedRef.current && targetStation === "lightbox" && qualityTier !== "reduced-motion" ? 0.14 : 0;
      initializedRef.current = true;
      currentPosRef.current.set(
        activePose.cameraPosition[0],
        activePose.cameraPosition[1] + startUpY,
        activePose.cameraPosition[2] + startBackZ
      );
      currentLookRef.current.set(...activePose.cameraTarget);
      posVelRef.current.set(0, 0, 0);
      lookVelRef.current.set(0, 0, 0);

      const cam = getThree().camera;
      cam.position.copy(currentPosRef.current);
      cam.lookAt(currentLookRef.current);
      if (inFlightRef.current) {
        inFlightRef.current = false;
        onFlightChange(false);
      }
      invalidate();
    }
  }, [getThree, invalidate, onFlightChange, qualityTier, specInspectMode, targetStation]);

  useFrame((state, rawDelta) => {
    if (qualityTier === "reduced-motion") return;

    const totalDt = Math.min(rawDelta, 0.25);
    const activePose =
      targetStation === "spec" && specInspectMode !== "none"
        ? SPEC_INSPECT_POSES[specInspectMode]
        : BENCH_STATIONS[targetStation];

    const allowParallax =
      qualityTier === "desktop-high" &&
      !inFlightRef.current &&
      specInspectMode === "none";
    const px = allowParallax ? pointerRef.current.x * 0.042 : 0;
    const py = allowParallax ? pointerRef.current.y * 0.022 : 0;

    // Hero: Slow cinematic push-in easing cleanly from establishing shot into station target
    if (targetStation === "lightbox") {
      heroPushRef.current = Math.min(1, heroPushRef.current + totalDt / 2.2);
    } else {
      heroPushRef.current = 1;
    }
    const pushEase = 1 - Math.pow(1 - heroPushRef.current, 3);
    const heroZOffset = targetStation === "lightbox" ? (1 - pushEase) * 0.56 : 0;
    const heroYOffset = targetStation === "lightbox" ? (1 - pushEase) * 0.14 : 0;

    // About (Spec): Gentle continuous approach toward spec bed
    specApproachRef.current = THREE.MathUtils.lerp(
      specApproachRef.current,
      targetStation === "spec" && specInspectMode === "none" ? 1 : 0,
      1 - Math.exp(-totalDt * 1.4)
    );
    const specApproachZ =
      targetStation === "spec" && specInspectMode === "none"
        ? -0.14 * specApproachRef.current
        : 0;

    // Preserve horizontal clearance on narrower laptop screens.
    const framing = Math.max(0, Math.min(0.65, 1.48 - state.size.width / state.size.height));
    targetPosVec.current.set(
      activePose.cameraPosition[0] + px,
      activePose.cameraPosition[1] + py + heroYOffset,
      activePose.cameraPosition[2] + heroZOffset + specApproachZ + framing * 1.7
    );
    targetLookVec.current.set(
      activePose.cameraTarget[0] + px * 0.3,
      activePose.cameraTarget[1] + py * 0.22,
      activePose.cameraTarget[2]
    );

    if (dockTrackingRef && dockTrackingRef.current.weight > 0.005) {
      const w = dockTrackingRef.current.weight * 0.58;
      targetLookVec.current.x = THREE.MathUtils.lerp(
        targetLookVec.current.x,
        dockTrackingRef.current.x,
        w
      );
      targetLookVec.current.y = THREE.MathUtils.lerp(
        targetLookVec.current.y,
        dockTrackingRef.current.y + 0.1,
        w
      );
      targetLookVec.current.z = THREE.MathUtils.lerp(
        targetLookVec.current.z,
        dockTrackingRef.current.z,
        w
      );
      targetPosVec.current.x = THREE.MathUtils.lerp(
        targetPosVec.current.x,
        dockTrackingRef.current.x * 0.65,
        w * 0.72
      );
      targetPosVec.current.z = THREE.MathUtils.lerp(
        targetPosVec.current.z,
        dockTrackingRef.current.z + 2.35,
        w * 0.45
      );
    }

    const subSteps = Math.max(1, Math.ceil(totalDt / 0.025));
    const subDt = totalDt / subSteps;
    for (let s = 0; s < subSteps; s += 1) {
      stepCriticallyDamped(
        currentPosRef.current,
        posVelRef.current,
        targetPosVec.current,
        subDt
      );
      stepCriticallyDamped(
        currentLookRef.current,
        lookVelRef.current,
        targetLookVec.current,
        subDt
      );
    }

    state.camera.position.copy(currentPosRef.current);
    state.camera.lookAt(currentLookRef.current);

    const posDist = currentPosRef.current.distanceTo(targetPosVec.current);
    const speed = posVelRef.current.length();
    const nextInFlight = posDist > 0.055 || speed > 0.06;

    if (nextInFlight !== inFlightRef.current) {
      inFlightRef.current = nextInFlight;
      onFlightChange(nextInFlight);
    }
  });

  return null;
}
