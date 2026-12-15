"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { type MutableRefObject, type ReactNode, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { BenchMaterialSet } from "@/components/bench/materials";
import type { BenchQualityTier } from "@/components/bench/stations";

const SLIDE_WIDTH = 2.76;
const SLIDE_HEIGHT = 1.5525; // Exact 16:9 ratio matching 1536x864 portrait assets
const APERTURE_RADIUS = 0.245; // Clean 1:1 circular X-ray reveal zone
const CURSOR_RING_RADIUS_UV = 0.014; // Compact mouse-cursor ring size

const SLIDE_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SLIDE_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform sampler2D uBaseTex;
  uniform sampler2D uXrayTex;
  uniform sampler2D uMaskTex;
  uniform vec2 uApertureUv;
  uniform float uApertureRadiusUv;
  uniform float uCursorRadiusUv;
  uniform float uRevealStrength;
  uniform float uAspect;
  uniform float uTexturesReady;
  uniform float uHasMask;

  void main() {
    // 1:1 unzoomed aspect-corrected circular coordinates centered on cursor
    vec2 delta = (vUv - uApertureUv) * vec2(uAspect, 1.0);
    float dist = length(delta);

    // Wide feathered circular X-ray impact zone on hover + sharp tiny cursor-sized ring indicator
    float revealRadius = mix(uCursorRadiusUv * 1.6, uApertureRadiusUv, uRevealStrength);
    float xrayMask = (1.0 - smoothstep(revealRadius * 0.48, revealRadius, dist)) * (0.28 + 0.72 * uRevealStrength);

    float ringOutline = exp(-pow((dist - uCursorRadiusUv) / 0.0022, 2.0));
    float centerDot = 1.0 - smoothstep(0.002, 0.0036, dist);

    // Sample both portrait layers 1:1 with zero magnification warp
    vec3 baseCol = texture2D(uBaseTex, vUv).rgb;
    float luminance = dot(baseCol, vec3(0.2126, 0.7152, 0.0722));
    baseCol = mix(baseCol, vec3(luminance), 0.24);
    vec3 xrayCol = texture2D(uXrayTex, vUv).rgb;

    // Subtle lightbox edge diffusion falloff for physical backlit film feel
    vec2 edge = min(vUv, 1.0 - vUv);
    float vignette = smoothstep(0.0, 0.06, min(edge.x, edge.y));
    vec3 backlitBase = mix(baseCol * 0.92 + vec3(0.06, 0.055, 0.045), baseCol, vignette);

    vec3 combined = mix(backlitBase, xrayCol, xrayMask);

    // Subtle ceramic film frame margin + crisp cursor-sized ring reticle
    float borderX = step(vUv.x, 0.009) + step(0.991, vUv.x);
    float borderY = step(vUv.y, 0.016) + step(0.984, vUv.y);
    float borderMask = clamp(borderX + borderY, 0.0, 1.0);
    combined = mix(combined, vec3(0.95, 0.94, 0.91), borderMask * 0.9);

    combined = mix(combined, vec3(1.0, 0.302, 0.0), ringOutline * 0.92);
    combined = mix(combined, vec3(0.98, 0.98, 0.97), centerDot * 0.75);

    vec3 fallbackCeramic = vec3(0.984, 0.980, 0.969);
    vec3 finalCol = mix(fallbackCeramic, combined, uTexturesReady);

    gl_FragColor = vec4(finalCol, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function createEtchedGlassOverlayTexture(): THREE.CanvasTexture {
  const w = 2048;
  const h = 1152;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.clearRect(0, 0, w, h);
    ctx.textBaseline = "top";
    ctx.textAlign = "left";

    ctx.fillStyle = "rgba(110, 109, 103, 0.92)";
    ctx.font = '600 22px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText("SLIDE 01 // RADIOGRAPHIC LIGHTBOX", 76, 68);

    ctx.fillStyle = "#FF4D00";
    ctx.font = '600 24px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText("AI ENGINEER", 78, 298);

    // Subtle etched shadow highlight beneath typography on glass cover plane
    ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
    ctx.font = '700 124px "Space Grotesk", ui-sans-serif, sans-serif';
    ctx.fillText("HIMANSHU", 72, 340);
    ctx.fillText("TANWAR", 90, 456);

    ctx.fillStyle = "#2A2A28";
    ctx.fillText("HIMANSHU", 72, 338);
    ctx.fillText("TANWAR", 90, 454);

    // Millimeter registration ticks along bottom glass edge
    ctx.fillStyle = "rgba(42, 42, 40, 0.32)";
    for (let x = 76; x <= w - 76; x += 48) {
      const major = ((x - 76) / 48) % 4 === 0;
      ctx.fillRect(x, h - (major ? 44 : 34), 2, major ? 18 : 10);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Station A — Multi-Layer Machined Radiographic Lightbox:
 * - Chamfered RoundedBox CNC housing + rear titanium gimbal arms + locking knobs
 * - Layer 1: Backlit portrait film slide with 1:1 circular X-ray cursor reveal
 * - Layer 2 (+7mm forward): Anti-glare glass cover with 2048px etched typography
 */
export function Lightbox({
  materials,
  qualityTier,
  pointerRef,
  isStationActive,
}: {
  materials: BenchMaterialSet;
  qualityTier: BenchQualityTier;
  pointerRef: MutableRefObject<{ x: number; y: number }>;
  isStationActive: boolean;
}): ReactNode {
  const slideMeshRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.ShaderMaterial | null>(null);

  const apertureUvCurrent = useRef(new THREE.Vector2(0.58, 0.52));
  const apertureUvTarget = useRef(new THREE.Vector2(0.58, 0.52));
  const revealStrengthRef = useRef(0.65);
  const raycaster = useRef(new THREE.Raycaster());
  const ndcVec = useRef(new THREE.Vector2());
  const readyProgressRef = useRef(0);

  const etchedOverlay = useMemo(() => {
    const tex = createEtchedGlassOverlayTexture();
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
    });
    return { mat, tex };
  }, []);

  useEffect(() => {
    return () => {
      etchedOverlay.mat.dispose();
      etchedOverlay.tex.dispose();
    };
  }, [etchedOverlay]);

  useEffect(() => {
    const fallbackData = new Uint8Array([251, 250, 247, 255]);
    const fallbackTex = new THREE.DataTexture(fallbackData, 1, 1, THREE.RGBAFormat);
    fallbackTex.colorSpace = THREE.SRGBColorSpace;
    fallbackTex.needsUpdate = true;

    const emptyMaskData = new Uint8Array([0, 0, 0, 0]);
    const emptyMaskTex = new THREE.DataTexture(emptyMaskData, 1, 1, THREE.RGBAFormat);
    emptyMaskTex.needsUpdate = true;

    const shaderMat = new THREE.ShaderMaterial({
      vertexShader: SLIDE_VERTEX_SHADER,
      fragmentShader: SLIDE_FRAGMENT_SHADER,
      uniforms: {
        uBaseTex: { value: fallbackTex },
        uXrayTex: { value: fallbackTex },
        uMaskTex: { value: emptyMaskTex },
        uApertureUv: { value: new THREE.Vector2(0.58, 0.52) },
        uApertureRadiusUv: { value: APERTURE_RADIUS / SLIDE_HEIGHT },
        uCursorRadiusUv: { value: CURSOR_RING_RADIUS_UV },
        uRevealStrength: { value: 0.65 },
        uAspect: { value: SLIDE_WIDTH / SLIDE_HEIGHT },
        uTexturesReady: { value: 0 },
        uHasMask: { value: 0 },
      },
    });

    matRef.current = shaderMat;
    if (slideMeshRef.current) {
      slideMeshRef.current.material = shaderMat;
    }

    let cancelled = false;
    const loader = new THREE.TextureLoader();
    let loadedBase: THREE.Texture | null = null;
    let loadedXray: THREE.Texture | null = null;
    let loadedMask: THREE.Texture | null = null;

    Promise.all([
      loader.loadAsync("/images/portrait-base.webp"),
      loader.loadAsync("/images/portrait-xray.webp"),
    ])
      .then(([baseTex, xrayTex]) => {
        if (cancelled) {
          baseTex.dispose();
          xrayTex.dispose();
          return;
        }
        baseTex.colorSpace = THREE.SRGBColorSpace;
        xrayTex.colorSpace = THREE.SRGBColorSpace;
        baseTex.minFilter = THREE.LinearFilter;
        baseTex.magFilter = THREE.LinearFilter;
        xrayTex.minFilter = THREE.LinearFilter;
        xrayTex.magFilter = THREE.LinearFilter;
        loadedBase = baseTex;
        loadedXray = xrayTex;

        shaderMat.uniforms.uBaseTex.value = baseTex;
        shaderMat.uniforms.uXrayTex.value = xrayTex;
        readyProgressRef.current = 0.05;
      })
      .catch(() => {});

    loader
      .loadAsync("/portrait-cutout.png")
      .then((maskTex) => {
        if (cancelled) {
          maskTex.dispose();
          return;
        }
        maskTex.minFilter = THREE.LinearFilter;
        maskTex.magFilter = THREE.LinearFilter;
        loadedMask = maskTex;
        shaderMat.uniforms.uMaskTex.value = maskTex;
        shaderMat.uniforms.uHasMask.value = 1;
      })
      .catch(() => {});

    return () => {
      cancelled = true;
      matRef.current = null;
      fallbackTex.dispose();
      emptyMaskTex.dispose();
      loadedBase?.dispose();
      loadedXray?.dispose();
      loadedMask?.dispose();
      shaderMat.dispose();
    };
  }, []);

  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const mat = matRef.current;
    const slideMesh = slideMeshRef.current;
    if (!mat || !slideMesh) return;

    if (readyProgressRef.current > 0 && readyProgressRef.current < 1) {
      readyProgressRef.current = Math.min(1, readyProgressRef.current + dt * 4);
      mat.uniforms.uTexturesReady.value = readyProgressRef.current;
    }

    let hoveredSlide = false;
    if (isStationActive && qualityTier !== "reduced-motion") {
      ndcVec.current.set(pointerRef.current.x, pointerRef.current.y);
      raycaster.current.setFromCamera(ndcVec.current, state.camera);
      const hits = raycaster.current.intersectObject(slideMesh, false);
      if (hits.length > 0 && hits[0].uv) {
        hoveredSlide = true;
        apertureUvTarget.current.set(
          THREE.MathUtils.clamp(hits[0].uv.x, 0.04, 0.96),
          THREE.MathUtils.clamp(hits[0].uv.y, 0.06, 0.94)
        );
      }
    }

    const damp = 1 - Math.exp(-dt * 18);
    apertureUvCurrent.current.lerp(apertureUvTarget.current, damp);
    (mat.uniforms.uApertureUv.value as THREE.Vector2).copy(
      apertureUvCurrent.current
    );

    const targetStrength = hoveredSlide ? 1.0 : 0.65;
    revealStrengthRef.current = THREE.MathUtils.lerp(
      revealStrengthRef.current,
      targetStrength,
      1 - Math.exp(-dt * 12)
    );
    mat.uniforms.uRevealStrength.value = revealStrengthRef.current;
  });

  return (
    <group position={[-6.2, 0.05, -0.2]}>
      {/* Twin Rear Titanium Easel Stays + Knurled Locking Knobs */}
      {[-1.04, 1.04].map((ex) => (
        <group key={ex}>
          <RoundedBox
            args={[0.055, 0.78, 0.044]}
            radius={0.01}
            smoothness={3}
            position={[ex, 0.34, -0.58]}
            rotation={[0.42, 0, 0]}
            castShadow
            material={materials.titanium}
          />
          <mesh
            position={[ex + (ex < 0 ? -0.045 : 0.045), 0.14, -0.72]}
            rotation={[0, 0, Math.PI / 2]}
            castShadow
            material={materials.brushedAluminum}
          >
            <cylinderGeometry args={[0.036, 0.036, 0.028, 24]} />
          </mesh>
        </group>
      ))}

      {/* Tilted Chamfered CNC Lightbox Chassis Facing Camera */}
      <group position={[0, 0.64, -0.14]} rotation={[-0.78, 0, 0]}>
        {/* Outer Chamfered Aluminum Housing */}
        <RoundedBox
          args={[SLIDE_WIDTH + 0.18, SLIDE_HEIGHT + 0.18, 0.068]}
          radius={0.018}
          smoothness={4}
          castShadow
          receiveShadow
          material={materials.beadAluminum}
        />

        {/* Woven Matte-Carbon Inner Bezel */}
        <RoundedBox
          args={[SLIDE_WIDTH + 0.05, SLIDE_HEIGHT + 0.05, 0.052]}
          radius={0.01}
          smoothness={3}
          position={[0, 0, 0.012]}
          material={materials.matteCarbon}
        />

        {/* Layer 1: Backlit Radiographic Slide Plane */}
        <mesh ref={slideMeshRef} position={[0, 0, 0.039]}>
          <planeGeometry args={[SLIDE_WIDTH, SLIDE_HEIGHT]} />
          <meshBasicMaterial color="#FBFAF7" />
        </mesh>

        {/* Layer 2: Etched Cover Typography + Anti-Glare Optical Cover Glass */}
        <mesh position={[0, 0, 0.044]} material={etchedOverlay.mat}>
          <planeGeometry args={[SLIDE_WIDTH, SLIDE_HEIGHT]} />
        </mesh>
        <mesh position={[0, 0, 0.046]} material={materials.displayGlass}>
          <planeGeometry args={[SLIDE_WIDTH, SLIDE_HEIGHT]} />
        </mesh>
      </group>
    </group>
  );
}
