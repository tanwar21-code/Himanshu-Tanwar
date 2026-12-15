"use client";

import { Environment, Lightformer } from "@react-three/drei";
import { type ReactNode, useEffect, useMemo } from "react";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import * as THREE from "three";
import type { BenchQualityTier } from "@/components/bench/stations";

RectAreaLightUniformsLib.init();

function createSoftboxFalloffTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, size, size);

    const grad = ctx.createRadialGradient(
      size * 0.5,
      size * 0.5,
      size * 0.08,
      size * 0.5,
      size * 0.5,
      size * 0.5
    );
    grad.addColorStop(0, "rgba(255, 255, 255, 1)");
    grad.addColorStop(0.55, "rgba(255, 252, 246, 0.72)");
    grad.addColorStop(0.86, "rgba(255, 248, 238, 0.22)");
    grad.addColorStop(1, "rgba(255, 248, 238, 0)");

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a seamless architectural photography Cyclorama ("infinity cove")
 * backdrop sweeping smoothly under the workbench slab and up into a curved rear wall.
 */
function createCycloramaCoveGeometry(): THREE.BufferGeometry {
  const profilePoints: THREE.Vector2[] = [];
  // Floor run beneath bench (y = -0.24)
  profilePoints.push(new THREE.Vector2(4.2, -0.24));
  profilePoints.push(new THREE.Vector2(-2.5, -0.24));

  // Smooth circular cove transition (center z = -2.5, y = 2.76, radius = 3.0)
  const radius = 3.0;
  const segments = 24;
  for (let i = 1; i <= segments; i++) {
    const theta = (i / segments) * (Math.PI * 0.5);
    const z = -2.5 - Math.sin(theta) * radius;
    const y = -0.24 + (1 - Math.cos(theta)) * radius;
    profilePoints.push(new THREE.Vector2(z, y));
  }

  // Vertical upper backdrop continuation up to zenith
  profilePoints.push(new THREE.Vector2(-5.5, 7.6));

  const width = 42;
  const xSegments = 1;
  const cols = xSegments + 1;
  const rows = profilePoints.length;

  const positions = new Float32Array(cols * rows * 3);
  const colors = new Float32Array(cols * rows * 3);
  const uvs = new Float32Array(cols * rows * 2);
  const indices: number[] = [];

  const floorTint = new THREE.Color("#D6D4CB");
  const coveTint = new THREE.Color("#E5E3DA");
  const upperTint = new THREE.Color("#ECEAE3");
  const color = new THREE.Color();

  for (let r = 0; r < rows; r++) {
    const pt = profilePoints[r];
    const t = r / (rows - 1);
    if (t < 0.35) {
      color.lerpColors(floorTint, coveTint, t / 0.35);
    } else {
      color.lerpColors(coveTint, upperTint, (t - 0.35) / 0.65);
    }

    for (let c = 0; c < cols; c++) {
      const x = -width * 0.5 + (c / xSegments) * width;
      const vIdx = r * cols + c;
      positions[vIdx * 3] = x;
      positions[vIdx * 3 + 1] = pt.y;
      positions[vIdx * 3 + 2] = pt.x;

      colors[vIdx * 3] = color.r;
      colors[vIdx * 3 + 1] = color.g;
      colors[vIdx * 3 + 2] = color.b;

      uvs[vIdx * 2] = c / xSegments;
      uvs[vIdx * 2 + 1] = t;
    }
  }

  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < xSegments; c++) {
      const a = r * cols + c;
      const b = r * cols + (c + 1);
      const d = (r + 1) * cols + c;
      const e = (r + 1) * cols + (c + 1);
      indices.push(a, b, d, b, e, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Daylight photography studio environment:
 * - Curved Infinity Cyclorama studio backdrop (zero hard horizon line)
 * - Feathered Lightformer diffusers + dark Negative-Fill flags to sculpt metal edges
 * - Calibrated 3-point key/fill/kicker rig + 2048px soft shadow map
 * - Dynamic contact occlusion handled by the desktop GTAO pass
 */
export function BenchEnvironment({
  qualityTier,
}: {
  qualityTier: BenchQualityTier;
}): ReactNode {
  const isHigh = qualityTier === "desktop-high";

  const softboxTex = useMemo(() => createSoftboxFalloffTexture(), []);
  const cycAssets = useMemo(() => {
    const geo = createCycloramaCoveGeometry();
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.22,
    });
    return { geo, mat };
  }, []);

  useEffect(() => {
    return () => {
      softboxTex.dispose();
    };
  }, [softboxTex]);

  useEffect(() => {
    return () => {
      cycAssets.geo.dispose();
      cycAssets.mat.dispose();
    };
  }, [cycAssets]);

  return (
    <>
      <color attach="background" args={["#E5E3DA"]} />
      <fog attach="fog" args={["#E5E3DA", 16.5, 32]} />

      {/* Seamless Curved Cyclorama Studio Cove Backdrop */}
      <mesh
        geometry={cycAssets.geo}
        material={cycAssets.mat}
        receiveShadow
      />

      {/* Contrast-Sculpted Studio HDRI (Bright Diffusers + Dark Negative-Fill Flags) */}
      <Environment
        resolution={isHigh ? 512 : 128}
        frames={1}
        environmentIntensity={0.59}
      >
        {/* Primary Overhead Silk Scrim Softbox shifted rear to avoid mirror camera glare */}
        <Lightformer
          form="rect"
          map={softboxTex}
          intensity={2.8}
          color="#FFFDF8"
          position={[0, 6.6, -1.8]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[24, 8.5, 1]}
        />
        <Lightformer form="rect" intensity={0.98} color="#FFFCF6" position={[0, 1.6, 5]} scale={[5.8, 4.6, 1]} rotation={[0, Math.PI, 0]} />
        {/* Negative-Fill Black Flag Left-Front (carves dark sculptural bevel lines) */}
        <Lightformer
          form="rect"
          intensity={0.04}
          color="#090A0C"
          position={[-4.5, 2.2, 6.8]}
          rotation={[0.15, 0.25, 0]}
          scale={[8, 4.8, 1]}
        />
        {/* Negative-Fill Black Flag Right-Front */}
        <Lightformer
          form="rect"
          intensity={0.04}
          color="#090A0C"
          position={[4.8, 2.2, 6.8]}
          rotation={[0.15, -0.25, 0]}
          scale={[8, 4.8, 1]}
        />
        {/* Warm Side Diffuser */}
        <Lightformer
          form="rect"
          map={softboxTex}
          intensity={3.2}
          color="#FFF6E8"
          position={[-10.5, 3.8, 2.2]}
          rotation={[0.28, 0.78, 0]}
          scale={[13, 4.5, 1]}
        />
        {/* Crisp Cool Sky Fill */}
        <Lightformer
          form="rect"
          map={softboxTex}
          intensity={2.1}
          color="#D4E3F6"
          position={[10.5, 3.0, 2.4]}
          rotation={[0.25, -0.82, 0]}
          scale={[11, 4.8, 1]}
        />
        {/* Narrow Feathered Edge Rim Kicker */}
        <Lightformer
          form="rect"
          map={softboxTex}
          intensity={2.6}
          color="#FFE6C9"
          position={[0, 2.4, -5.8]}
          rotation={[0.42, Math.PI, 0]}
          scale={[26, 1.0, 1]}
        />
        {/* Warm Alabaster Bench Bounce */}
        <Lightformer
          form="rect"
          intensity={0.42}
          color="#E5E3DA"
          position={[0, -2.5, 1]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[24, 8, 1]}
        />
      </Environment>

      {/* Calibrated Studio Raking Key + Front Fill Rig (zero flat-metal glare spikes) */}
      <ambientLight intensity={0.14} color="#E5E3DA" />

      {/* 1. Primary Raking 3/4 Back-Side Key with Wide Smooth Shadows */}
      <directionalLight
        position={[-4, 8, -3]}
        intensity={0.98}
        color="#FFF9F0"
        castShadow={isHigh}
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.00014}
        shadow-normalBias={0.009}
        shadow-radius={3}
        shadow-camera-near={1}
        shadow-camera-far={24}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={4.5}
        shadow-camera-bottom={-4.5}
      />

      <rectAreaLight position={[0, 2.6, 2.6]} rotation={[-0.64, 0, 0]}
        width={18} height={2.4} color="#FFFAF2" intensity={1.06} />
      <rectAreaLight position={[0, 3.4, -2.2]} rotation={[-2.2, 0, 0]}
        width={18} height={1.25} color="#E1ECFF" intensity={0.78} />
    </>
  );
}
