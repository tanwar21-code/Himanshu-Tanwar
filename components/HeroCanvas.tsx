"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
  type MutableRefObject,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import * as THREE from "three";
import { type SystemTelemetry, useSystem } from "@/context/SystemContext";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const MAX_SHOCKWAVES = 3;
const SHOCKWAVE_DURATION = 1.0;

function subscribeReducedMotion(callback: () => void): () => void {
  const mediaQuery = window.matchMedia(REDUCED_MOTION_QUERY);
  mediaQuery.addEventListener("change", callback);
  return () => mediaQuery.removeEventListener("change", callback);
}

function getReducedMotionSnapshot(): boolean {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function getServerReducedMotionSnapshot(): boolean {
  return false;
}

type ShockwaveState = {
  x: number;
  y: number;
  age: number;
  strength: number;
  active: boolean;
};

type InteractionState = {
  mouseX: number;
  mouseY: number;
  prevMouseX: number;
  prevMouseY: number;
  smoothMouseX: number;
  smoothMouseY: number;
  velX: number;
  velY: number;
  lastMoveTime: number;
  pointerActive: boolean;
  hasPointerSample: boolean;
  isHolding: boolean;
  holdX: number;
  holdY: number;
  holdCharge: number;
  shockwaves: ShockwaveState[];
  nextShockwaveIdx: number;
};

type TrailFboResources = {
  targets: readonly [THREE.WebGLRenderTarget, THREE.WebGLRenderTarget];
  readIndex: number;
  simScene: THREE.Scene;
  simCamera: THREE.OrthographicCamera;
  simGeo: THREE.PlaneGeometry;
  simMat: THREE.ShaderMaterial;
};

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  startX: number,
  y: number,
  trackingPx: number
) {
  let cursorX = startX;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    ctx.fillText(ch, cursorX, y);
    cursorX += ctx.measureText(ch).width + trackingPx;
  }
}

function createTypographyTexture(
  viewWidth: number,
  viewHeight: number,
  displayFamily: string,
  monoFamily: string
): THREE.CanvasTexture {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.max(320, Math.round(viewWidth * dpr));
  const h = Math.max(320, Math.round(viewHeight * dpr));

  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = "#FFFFFF";
    ctx.textBaseline = "top";
    ctx.textAlign = "left";

    const isDesktop = viewWidth >= 768;
    const baseFontSize = isDesktop
      ? Math.max(76 * dpr, Math.min(w * 0.104, h * 0.195))
      : Math.max(42 * dpr, Math.min(w * 0.135, h * 0.135));

    const leftX = isDesktop ? w * 0.012 : w * 0.024;
    const indentX = leftX + (isDesktop ? w * 0.014 : w * 0.025);
    const topY = isDesktop ? h * 0.285 : h * 0.21;
    const lineHeight = 0.86;

    // Minimal tracked uppercase JetBrains Mono role tag directly above HIMANSHU
    const roleFontSize = isDesktop
      ? Math.max(11 * dpr, Math.round(w * 0.0085))
      : Math.max(10 * dpr, Math.round(w * 0.025));
    ctx.font = `500 ${roleFontSize}px ${monoFamily}`;
    drawTrackedText(
      ctx,
      "AI ENGINEER",
      leftX + 2 * dpr,
      topY - roleFontSize * 2.1,
      roleFontSize * 0.28
    );

    // Layer 1 (Upper): HIMANSHU in bold oversized Space Grotesk
    ctx.font = `700 ${baseFontSize}px ${displayFamily}`;
    drawTrackedText(ctx, "HIMANSHU", leftX, topY, baseFontSize * -0.04);

    // Layer 2 (Lower): TANWAR stacked cleanly with 0.86 tight leading & slight right indent
    drawTrackedText(
      ctx,
      "TANWAR",
      indentX,
      topY + baseFontSize * lineHeight,
      baseFontSize * -0.04
    );
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

const PASS_THROUGH_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const TRAIL_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform sampler2D uPrevTex;
  uniform vec2 uResolution;
  uniform vec2 uMouse;
  uniform vec2 uPrevMouse;
  uniform vec2 uVelocity;
  uniform float uSpeed;
  uniform float uActive;
  uniform float uDt;

  float sdSegment(vec2 p, vec2 a, vec2 b) {
    vec2 pa = p - a;
    vec2 ba = b - a;
    float denom = max(dot(ba, ba), 1e-6);
    float h = clamp(dot(pa, ba) / denom, 0.0, 1.0);
    return length(pa - ba * h);
  }

  void main() {
    vec2 texel = 1.0 / max(uResolution, vec2(1.0));
    vec4 rawCenter = texture2D(uPrevTex, vUv);
    if (rawCenter.a < 0.5) {
      gl_FragColor = vec4(0.0, 0.5, 0.5, 1.0);
      return;
    }

    vec3 center = rawCenter.rgb;

    // Gentle advection along stored fluid velocity for organic liquid wake
    vec2 storedVel = (center.gb - 0.5) * 2.0;
    vec2 advectUv = clamp(vUv - storedVel * uDt * 0.06, vec2(0.0), vec2(1.0));

    vec3 adv = texture2D(uPrevTex, advectUv).rgb;
    float nL = texture2D(uPrevTex, clamp(advectUv - vec2(texel.x, 0.0), 0.0, 1.0)).r;
    float nR = texture2D(uPrevTex, clamp(advectUv + vec2(texel.x, 0.0), 0.0, 1.0)).r;
    float nD = texture2D(uPrevTex, clamp(advectUv - vec2(0.0, texel.y), 0.0, 1.0)).r;
    float nU = texture2D(uPrevTex, clamp(advectUv + vec2(0.0, texel.y), 0.0, 1.0)).r;
    float diffused = mix(adv.r, (nL + nR + nD + nU) * 0.25, clamp(uDt * 14.0, 0.0, 0.42));

    // 2.0-second self-healing decay: smooth exponential damping + tiny floor subtraction
    // so 8-bit targets return cleanly to exact 0.0 over ~2.0 seconds.
    float decayedMask = max(0.0, diffused * exp(-uDt * 1.75) - uDt * 0.018);
    vec2 decayedVel = mix(vec2(0.5), adv.gb, exp(-uDt * 2.4));

    // Large fluid brush (~22-28% viewport width) sensitive even to slight/slow cursor glides
    vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
    float dist = sdSegment(vUv * aspect, uPrevMouse * aspect, uMouse * aspect);
    float speedNorm = smoothstep(0.0005, 0.012, uSpeed);
    float radius = mix(0.18, 0.25, smoothstep(0.002, 0.35, uSpeed));
    float energy = speedNorm;
    float brush = smoothstep(radius, radius * 0.16, dist) * uActive * energy;

    float nextMask = clamp(max(decayedMask, brush), 0.0, 1.0);
    vec2 encodedVel = clamp(uVelocity * 0.5 + 0.5, 0.0, 1.0);
    vec2 nextVel = mix(decayedVel, encodedVel, clamp(brush * 1.25, 0.0, 1.0));

    gl_FragColor = vec4(nextMask, nextVel.x, nextVel.y, 1.0);
  }
`;

const HERO_FRAGMENT_SHADER = /* glsl */ `
  precision highp float;

  varying vec2 vUv;

  uniform sampler2D uTextureBase;
  uniform sampler2D uTextureReveal;
  uniform sampler2D uMaskTexture;
  uniform sampler2D uTextTexture;
  uniform sampler2D uTrailTex;
  uniform vec2 uResolution;
  uniform vec2 uImageSize;
  uniform vec2 uMouse;
  uniform float uScrollProgress;
  uniform vec4 uShockwaves[3];
  uniform vec2 uHoldOrigin;
  uniform float uHoldCharge;
  uniform vec3 uBgObsidian;
  uniform vec3 uAccentCyan;
  uniform vec3 uTextInkBottom;
  uniform vec3 uTextInkTop;
  uniform vec3 uChromaticWeights;
  uniform float uXrayDesaturate;
  uniform float uTexturesReady;
  uniform float uHasMaskTexture;
  uniform float uTextReady;
  uniform float uAudioBass;
  uniform float uAudioEnergy;

  vec2 getCoverUv(vec2 uv, vec2 viewSize, vec2 imgSize) {
    float viewAspect = viewSize.x / max(viewSize.y, 1.0);
    float imgAspect = imgSize.x / max(imgSize.y, 1.0);

    if (viewAspect > imgAspect) {
      // Viewport is wider than image: fit width, crop vertically keeping upper-center face framed
      float scaleY = imgAspect / viewAspect;
      float centerY = mix(scaleY * 0.5, 1.0 - scaleY * 0.5, 0.58);
      return vec2(uv.x, (uv.y - 0.5) * scaleY + centerY);
    } else {
      // Viewport is taller than image: fit height, crop horizontally centered
      float scaleX = viewAspect / imgAspect;
      return vec2((uv.x - 0.5) * scaleX + 0.5, uv.y);
    }
  }

  void main() {
    vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
    vec2 trailTexel = 4.5 / max(uResolution, vec2(1.0));

    vec3 trailC = texture2D(uTrailTex, vUv).rgb;
    float tL = texture2D(uTrailTex, clamp(vUv - vec2(trailTexel.x, 0.0), 0.0, 1.0)).r;
    float tR = texture2D(uTrailTex, clamp(vUv + vec2(trailTexel.x, 0.0), 0.0, 1.0)).r;
    float tD = texture2D(uTrailTex, clamp(vUv - vec2(0.0, trailTexel.y), 0.0, 1.0)).r;
    float tU = texture2D(uTrailTex, clamp(vUv + vec2(0.0, trailTexel.y), 0.0, 1.0)).r;

    vec2 trailGrad = vec2(tR - tL, tU - tD);
    float trailEdge = clamp(length(trailGrad) * 5.2, 0.0, 1.0);
    vec2 trailVel = (trailC.gb - 0.5) * 2.0;

    // Click-and-hold radial pressure buildup
    vec2 holdDelta = (vUv - uHoldOrigin) * aspect;
    float holdDist = length(holdDelta);
    vec2 holdDir = holdDist > 1e-4 ? holdDelta / holdDist : vec2(0.0);
    float holdTargetRadius = mix(0.14, 0.035, uHoldCharge);
    float holdRing = exp(-pow((holdDist - holdTargetRadius) / 0.024, 2.0)) * uHoldCharge;
    vec2 holdDisp = -holdDir * holdRing * 0.025 * uHoldCharge;

    // Expanding self-healing shockwave ripples (decay over 1 second)
    vec2 shockDisp = vec2(0.0);
    float shockCyan = 0.0;
    for (int i = 0; i < 3; i++) {
      vec4 sw = uShockwaves[i];
      if (sw.w > 0.001 && sw.z < 1.0) {
        float age = sw.z;
        float strength = sw.w;
        vec2 delta = (vUv - sw.xy) * aspect;
        float dist = length(delta);
        vec2 dir = dist > 1e-4 ? delta / dist : vec2(0.0);

        float radius = age * 1.15;
        float width = mix(0.038, 0.105, age);
        float ring = exp(-pow((dist - radius) / width, 2.0));
        float waveOsc = sin((dist - radius) * 42.0) * 0.35 + 0.65;
        float envelope = pow(1.0 - age, 1.7) * strength;

        shockDisp += dir * ring * waveOsc * envelope * 0.048;
        shockCyan += ring * envelope;
      }
    }

    // Reveal mask driven by decaying fluid trail with soft feathered organic edge
    float liquidMask = smoothstep(0.06, 0.42, trailC.r);
    float maskEdge = trailEdge * smoothstep(0.02, 0.36, trailC.r);

    // Proportional UV distortion + cyan chromatic wake along the wider liquid glass edge
    float audioWakeBoost = 1.0 + uAudioBass * 0.65;
    vec2 edgeDisp = (trailGrad * -0.095 + trailVel * 0.032) * maskEdge;

    // Ultra-subtle radial perimeter shimmer driven by bass (keeps center face completely sharp)
    vec2 centerDelta = vUv - 0.5;
    float centerDist = length(centerDelta);
    vec2 perimeterDir = centerDist > 1e-4 ? centerDelta / centerDist : vec2(0.0);
    float perimeterMask = smoothstep(0.34, 0.72, centerDist);
    float shimmerField = max(perimeterMask, clamp(maskEdge + shockCyan, 0.0, 1.0));
    vec2 audioShimmerDisp = perimeterDir * (uAudioBass * 0.004) * shimmerField;

    vec2 totalDisp = edgeDisp * (1.0 + uAudioBass * 0.35) + shockDisp + holdDisp + audioShimmerDisp;

    // 1. Dynamic Z-Depth Parallax: background text shifts vs. minimally counter-anchored foreground
    vec2 mouseOffset = uMouse - 0.5;
    vec2 textUv = clamp(
      vUv + mouseOffset * vec2(0.022, 0.014) + vec2(0.0, uScrollProgress * 0.04) + totalDisp * 0.55,
      0.0,
      1.0
    );

    vec2 fgParallax = mouseOffset * vec2(-0.005, -0.004);
    vec2 coverUv = getCoverUv(clamp(vUv + fgParallax, 0.0, 1.0), uResolution, uImageSize);
    vec2 distortedUv = clamp(coverUv + totalDisp, 0.0, 1.0);

    // Chromatic Wake: dominant channel weighted by active theme
    float maxWeight = max(uChromaticWeights.r, max(uChromaticWeights.g, uChromaticWeights.b));
    float rBoost = step(maxWeight - 0.01, uChromaticWeights.r) * (uAudioBass * 0.35);
    float gBoost = step(maxWeight - 0.01, uChromaticWeights.g) * (uAudioBass * 0.35);
    float bBoost = step(maxWeight - 0.01, uChromaticWeights.b) * (uAudioBass * 0.35);

    vec2 uvR = clamp(coverUv + totalDisp * (uChromaticWeights.r + rBoost), 0.0, 1.0);
    vec2 uvG = clamp(coverUv + totalDisp * (uChromaticWeights.g + gBoost), 0.0, 1.0);
    vec2 uvB = clamp(coverUv + totalDisp * (uChromaticWeights.b + bBoost), 0.0, 1.0);

    vec3 baseColor = vec3(
      texture2D(uTextureBase, uvR).r,
      texture2D(uTextureBase, uvG).g,
      texture2D(uTextureBase, uvB).b
    );

    vec3 revealColor = vec3(
      texture2D(uTextureReveal, uvR).r,
      texture2D(uTextureReveal, uvG).g,
      texture2D(uTextureReveal, uvB).b
    );

    if (uXrayDesaturate > 0.01) {
      float revLuma = dot(revealColor.rgb, vec3(0.299, 0.587, 0.114));
      revealColor.rgb = mix(revealColor.rgb, vec3(revLuma * 1.08), uXrayDesaturate);
    }

    // 2. Subject Occlusion Mask (Cutout Alpha primary + cool-sky procedural fallback)
    float subjectMask = 0.0;
    float contactShadowMask = 0.0;
    if (uHasMaskTexture > 0.5) {
      float rawAlpha = texture2D(uMaskTexture, distortedUv).a;
      subjectMask = smoothstep(0.15, 0.85, rawAlpha);

      vec2 shadowUv = clamp(distortedUv + vec2(-0.008, 0.006), 0.0, 1.0);
      float rawShadowAlpha = texture2D(uMaskTexture, shadowUv).a;
      contactShadowMask = smoothstep(0.15, 0.85, rawShadowAlpha);
    } else {
      float baseLum = dot(baseColor, vec3(0.299, 0.587, 0.114));
      float skyCoolness = baseColor.b - max(baseColor.r, baseColor.g) * 0.82;
      float skyLikelihood = smoothstep(0.50, 0.78, baseLum) * smoothstep(0.02, 0.16, skyCoolness);
      float rightBias = smoothstep(0.28, 0.74, distortedUv.x);
      subjectMask = clamp((1.0 - skyLikelihood) * (0.45 + 0.55 * rightBias), 0.0, 1.0);
      contactShadowMask = subjectMask;
    }

    // 3. Atmospheric Sky Embedding & Soft Contact Depth Shadow behind face profile
    float textAlpha = texture2D(uTextTexture, textUv).a * uTextReady;
    float horizonFade = mix(0.64, 1.0, smoothstep(0.08, 0.58, vUv.y));
    float skyLum = dot(baseColor, vec3(0.299, 0.587, 0.114));
    vec3 slateObsidian = mix(uTextInkBottom, uTextInkTop, vUv.y);
    vec3 embeddedInk = mix(slateObsidian, baseColor * 0.34 + slateObsidian * 0.66, clamp(skyLum * 0.36, 0.0, 0.32));

    float contactShadow = contactShadowMask * (1.0 - subjectMask);
    vec3 skyWithText = mix(baseColor, embeddedInk, textAlpha * 0.82 * horizonFade);
    skyWithText *= (1.0 - contactShadow * textAlpha * 0.18);

    // 4. Composite BOTH normal and X-ray foreground portrait strictly in front of the letters
    vec3 portraitColor = mix(baseColor, revealColor, liquidMask);
    vec3 sceneColor = mix(skyWithText, portraitColor, subjectMask);

    float perimeterGlow = perimeterMask * (uAudioBass * 0.055 + uAudioEnergy * 0.02);
    sceneColor += uAccentCyan * ((maskEdge * 0.22 + shockCyan * 0.48) * audioWakeBoost + holdRing * 0.38 + perimeterGlow);

    vec3 color = mix(uBgObsidian, sceneColor, uTexturesReady);

    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`;

function HeroShaderPlane({
  interactionRef,
  telemetryRef,
  displayFontProbeRef,
  monoFontProbeRef,
  fallbackBg,
}: {
  interactionRef: React.RefObject<InteractionState>;
  telemetryRef: MutableRefObject<SystemTelemetry>;
  displayFontProbeRef: React.RefObject<HTMLHeadingElement | null>;
  monoFontProbeRef: React.RefObject<HTMLSpanElement | null>;
  fallbackBg: string;
}): ReactNode {
  const { size, viewport, gl } = useThree();

  const meshRef = useRef<THREE.Mesh>(null);
  const trailFboRef = useRef<TrailFboResources | null>(null);
  const heroMaterialRef = useRef<THREE.ShaderMaterial | null>(null);
  const textTextureRef = useRef<THREE.CanvasTexture | null>(null);
  const maskTextureRef = useRef<THREE.Texture | null>(null);
  const texturesRef = useRef<{
    base: THREE.Texture;
    reveal: THREE.Texture;
    width: number;
    height: number;
  } | null>(null);
  const texturesReadyRef = useRef(0);
  const heroDecayTimerRef = useRef(0);
  const targetBgColorRef = useRef(new THREE.Color());
  const targetAccentColorRef = useRef(new THREE.Color());
  const targetInkBottomRef = useRef(new THREE.Color());
  const targetInkTopRef = useRef(new THREE.Color());
  const targetChromaticRef = useRef(new THREE.Vector3(0.8, 1.0, 1.65));

  // Create and manage WebGL resources (FBO, fallback texture, ShaderMaterial)
  useEffect(() => {
    const fboOptions: THREE.RenderTargetOptions = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      depthBuffer: false,
      stencilBuffer: false,
    };

    const aspect = size.width / Math.max(size.height, 1);
    const simH = 240;
    const simW = Math.max(240, Math.round(simH * aspect));

    const rtA = new THREE.WebGLRenderTarget(simW, simH, fboOptions);
    const rtB = new THREE.WebGLRenderTarget(simW, simH, fboOptions);

    const simScene = new THREE.Scene();
    const simCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const simGeo = new THREE.PlaneGeometry(2, 2);
    const simMat = new THREE.ShaderMaterial({
      vertexShader: PASS_THROUGH_VERTEX_SHADER,
      fragmentShader: TRAIL_FRAGMENT_SHADER,
      uniforms: {
        uPrevTex: { value: rtA.texture },
        uResolution: { value: new THREE.Vector2(size.width, size.height) },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uPrevMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uVelocity: { value: new THREE.Vector2(0, 0) },
        uSpeed: { value: 0 },
        uActive: { value: 0 },
        uDt: { value: 0.016 },
      },
      depthTest: false,
      depthWrite: false,
    });
    simScene.add(new THREE.Mesh(simGeo, simMat));

    trailFboRef.current = {
      targets: [rtA, rtB],
      readIndex: 0,
      simScene,
      simCamera,
      simGeo,
      simMat,
    };

    const fallbackData = new Uint8Array([11, 12, 16, 255]);
    const fallbackTex = new THREE.DataTexture(
      fallbackData,
      1,
      1,
      THREE.RGBAFormat
    );
    fallbackTex.colorSpace = THREE.SRGBColorSpace;
    fallbackTex.needsUpdate = true;

    const transparentFallbackData = new Uint8Array([0, 0, 0, 0]);
    const transparentFallbackTex = new THREE.DataTexture(
      transparentFallbackData,
      1,
      1,
      THREE.RGBAFormat
    );
    transparentFallbackTex.needsUpdate = true;

    const initialTheme = telemetryRef.current.theme;

    const heroMat = new THREE.ShaderMaterial({
      vertexShader: PASS_THROUGH_VERTEX_SHADER,
      fragmentShader: HERO_FRAGMENT_SHADER,
      uniforms: {
        uTextureBase: { value: fallbackTex },
        uTextureReveal: { value: fallbackTex },
        uMaskTexture: { value: transparentFallbackTex },
        uTextTexture: { value: transparentFallbackTex },
        uTrailTex: { value: rtA.texture },
        uResolution: { value: new THREE.Vector2(size.width, size.height) },
        uImageSize: { value: new THREE.Vector2(1536, 864) },
        uMouse: { value: new THREE.Vector2(0.5, 0.5) },
        uScrollProgress: { value: 0 },
        uShockwaves: {
          value: Array.from(
            { length: MAX_SHOCKWAVES },
            () => new THREE.Vector4(0.5, 0.5, 1.0, 0.0)
          ),
        },
        uHoldOrigin: { value: new THREE.Vector2(0.5, 0.5) },
        uHoldCharge: { value: 0 },
        uBgObsidian: { value: new THREE.Color(initialTheme.bg) },
        uAccentCyan: { value: new THREE.Color(initialTheme.shaderAccent) },
        uTextInkBottom: { value: new THREE.Color(initialTheme.skyInkBottom) },
        uTextInkTop: { value: new THREE.Color(initialTheme.skyInkTop) },
        uChromaticWeights: {
          value: new THREE.Vector3(
            initialTheme.chromaticWeights[0],
            initialTheme.chromaticWeights[1],
            initialTheme.chromaticWeights[2]
          ),
        },
        uXrayDesaturate: { value: initialTheme.xrayDesaturate },
        uTexturesReady: { value: 0 },
        uHasMaskTexture: { value: 0 },
        uTextReady: { value: 0 },
        uAudioBass: { value: 0 },
        uAudioEnergy: { value: 0 },
      },
      depthTest: false,
      depthWrite: false,
    });

    heroMaterialRef.current = heroMat;
    if (meshRef.current) {
      meshRef.current.material = heroMat;
    }

    return () => {
      trailFboRef.current = null;
      heroMaterialRef.current = null;
      texturesReadyRef.current = 0;
      rtA.dispose();
      rtB.dispose();
      simGeo.dispose();
      simMat.dispose();
      fallbackTex.dispose();
      transparentFallbackTex.dispose();
      textTextureRef.current?.dispose();
      textTextureRef.current = null;
      heroMat.dispose();
    };
    // Initialized once on mount; resize handled in dedicated effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load dual-layer portrait textures + optional portrait-cutout occlusion mask
  useEffect(() => {
    let active = true;
    const loader = new THREE.TextureLoader();

    Promise.all([
      loader.loadAsync("/images/portrait-base.webp"),
      loader.loadAsync("/images/portrait-xray.webp"),
    ])
      .then(([baseTex, revealTex]) => {
        if (!active) {
          baseTex.dispose();
          revealTex.dispose();
          return;
        }
        baseTex.colorSpace = THREE.SRGBColorSpace;
        revealTex.colorSpace = THREE.SRGBColorSpace;
        baseTex.minFilter = THREE.LinearFilter;
        baseTex.magFilter = THREE.LinearFilter;
        revealTex.minFilter = THREE.LinearFilter;
        revealTex.magFilter = THREE.LinearFilter;
        baseTex.wrapS = THREE.ClampToEdgeWrapping;
        baseTex.wrapT = THREE.ClampToEdgeWrapping;
        revealTex.wrapS = THREE.ClampToEdgeWrapping;
        revealTex.wrapT = THREE.ClampToEdgeWrapping;

        const img = baseTex.image as { width?: number; height?: number } | undefined;
        texturesRef.current = {
          base: baseTex,
          reveal: revealTex,
          width: img?.width || 1536,
          height: img?.height || 864,
        };
      })
      .catch(() => {
        // Keep obsidian canvas clean if image load fails
      });

    loader
      .loadAsync("/portrait-cutout.png")
      .then((maskTex) => {
        if (!active) {
          maskTex.dispose();
          return;
        }
        maskTex.minFilter = THREE.LinearFilter;
        maskTex.magFilter = THREE.LinearFilter;
        maskTex.wrapS = THREE.ClampToEdgeWrapping;
        maskTex.wrapT = THREE.ClampToEdgeWrapping;
        maskTextureRef.current = maskTex;

        const mat = heroMaterialRef.current;
        if (mat) {
          mat.uniforms.uMaskTexture.value = maskTex;
          mat.uniforms.uHasMaskTexture.value = 1.0;
        }
      })
      .catch(() => {
        // Procedural subject fallback in shader remains active when cutout PNG is absent
      });

    return () => {
      active = false;
      texturesRef.current?.base.dispose();
      texturesRef.current?.reveal.dispose();
      texturesRef.current = null;
      maskTextureRef.current?.dispose();
      maskTextureRef.current = null;
    };
  }, []);

  // Build and debounced-regenerate the high-DPI stacked CanvasTexture after fonts load
  useEffect(() => {
    let active = true;
    let resizeTimer: number | null = null;

    const rebuildTextTexture = async () => {
      try {
        await document.fonts.ready;
      } catch {
        // Proceed with computed fallback font stack if fonts.ready rejects
      }
      if (!active) return;

      const displayFamily = displayFontProbeRef.current
        ? getComputedStyle(displayFontProbeRef.current).fontFamily
        : '"Space Grotesk", ui-sans-serif, system-ui, sans-serif';
      const monoFamily = monoFontProbeRef.current
        ? getComputedStyle(monoFontProbeRef.current).fontFamily
        : '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace';

      const nextTex = createTypographyTexture(
        size.width,
        size.height,
        displayFamily,
        monoFamily
      );

      const prevTex = textTextureRef.current;
      textTextureRef.current = nextTex;
      if (prevTex) {
        prevTex.dispose();
      }

      const mat = heroMaterialRef.current;
      if (mat) {
        mat.uniforms.uTextTexture.value = nextTex;
        mat.uniforms.uTextReady.value = 1.0;
      }
    };

    resizeTimer = window.setTimeout(() => {
      void rebuildTextTexture();
    }, 120);

    return () => {
      active = false;
      if (resizeTimer !== null) {
        window.clearTimeout(resizeTimer);
      }
    };
  }, [displayFontProbeRef, monoFontProbeRef, size.height, size.width]);

  // Resize offscreen trail FBO proportionally while keeping it fast
  useEffect(() => {
    const fbo = trailFboRef.current;
    if (!fbo) return;
    const aspect = size.width / Math.max(size.height, 1);
    const simH = 240;
    const simW = Math.max(240, Math.round(simH * aspect));
    fbo.targets[0].setSize(simW, simH);
    fbo.targets[1].setSize(simW, simH);
  }, [size.width, size.height]);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const state = interactionRef.current;
    const trailFbo = trailFboRef.current;
    const heroMaterial = heroMaterialRef.current;
    if (!state || !trailFbo || !heroMaterial) return;

    // Smoothly fade portrait textures in once loaded
    const loadedTextures = texturesRef.current;
    if (loadedTextures) {
      heroMaterial.uniforms.uTextureBase.value = loadedTextures.base;
      heroMaterial.uniforms.uTextureReveal.value = loadedTextures.reveal;
      heroMaterial.uniforms.uImageSize.value.set(
        loadedTextures.width,
        loadedTextures.height
      );
      texturesReadyRef.current = Math.min(1, texturesReadyRef.current + dt * 4.5);
    }
    heroMaterial.uniforms.uTexturesReady.value = texturesReadyRef.current;

    if (maskTextureRef.current) {
      heroMaterial.uniforms.uMaskTexture.value = maskTextureRef.current;
      heroMaterial.uniforms.uHasMaskTexture.value = 1.0;
    }

    if (textTextureRef.current) {
      heroMaterial.uniforms.uTextTexture.value = textTextureRef.current;
      heroMaterial.uniforms.uTextReady.value = 1.0;
    }

    // Smooth Z-depth parallax mouse target (returns gently to 0.5 center when idle)
    const targetParallaxX = state.pointerActive ? state.mouseX : 0.5;
    const targetParallaxY = state.pointerActive ? state.mouseY : 0.5;
    const parallaxLerp = 1 - Math.exp(-dt * 5.5);
    state.smoothMouseX = THREE.MathUtils.lerp(
      state.smoothMouseX,
      targetParallaxX,
      parallaxLerp
    );
    state.smoothMouseY = THREE.MathUtils.lerp(
      state.smoothMouseY,
      targetParallaxY,
      parallaxLerp
    );

    // Update pointer velocity with high sensitivity to slow & slight movements
    const dx = state.mouseX - state.prevMouseX;
    const dy = state.mouseY - state.prevMouseY;
    const moveDist = Math.hypot(dx, dy);
    const safeDt = Math.max(dt, 1 / 120);
    const rawSpeed = moveDist / safeDt;

    if (moveDist > 0.00015) {
      state.lastMoveTime = performance.now();
    }

    const instVx = THREE.MathUtils.clamp(dx / safeDt, -3.5, 3.5);
    const instVy = THREE.MathUtils.clamp(dy / safeDt, -3.5, 3.5);

    const smoothFactor = 1 - Math.exp(-dt * 20);
    state.velX = THREE.MathUtils.lerp(state.velX, instVx, smoothFactor);
    state.velY = THREE.MathUtils.lerp(state.velY, instVy, smoothFactor);

    const smoothedSpeed = Math.hypot(state.velX, state.velY);
    const effectiveSpeed = Math.max(smoothedSpeed, rawSpeed);
    const recentlyMoved = performance.now() - state.lastMoveTime < 75;
    const isMoving =
      state.pointerActive &&
      recentlyMoved &&
      (effectiveSpeed > 0.0005 || moveDist > 0.00015);

    // Update click-and-hold pressure buildup
    if (state.isHolding) {
      state.holdCharge = Math.min(1, state.holdCharge + dt * 1.15);
    } else {
      state.holdCharge = Math.max(0, state.holdCharge - dt * 5.0);
    }

    // Advance active shockwaves over 1 second
    const shockUniforms = heroMaterial.uniforms.uShockwaves
      .value as THREE.Vector4[];
    let hasActiveShockwave = false;
    for (let i = 0; i < MAX_SHOCKWAVES; i++) {
      const sw = state.shockwaves[i];
      if (sw.active) {
        sw.age += dt / SHOCKWAVE_DURATION;
        if (sw.age >= 1.0) {
          sw.active = false;
          sw.age = 1.0;
          sw.strength = 0;
        } else {
          hasActiveShockwave = true;
        }
      }
      shockUniforms[i].set(sw.x, sw.y, sw.age, sw.strength);
    }

    // Track 2.0-second self-healing timer in shared telemetryRef (0.0 -> 1.0)
    if (isMoving || state.isHolding || hasActiveShockwave) {
      heroDecayTimerRef.current = 1.0;
    } else {
      heroDecayTimerRef.current = Math.max(0, heroDecayTimerRef.current - dt / 2.0);
    }
    telemetryRef.current.heroDecay = heroDecayTimerRef.current;

    // Step offscreen fluid trail ping-pong pass
    const readRT = trailFbo.targets[trailFbo.readIndex];
    const writeIndex = 1 - trailFbo.readIndex;
    const writeRT = trailFbo.targets[writeIndex];

    const simUniforms = trailFbo.simMat.uniforms;
    simUniforms.uPrevTex.value = readRT.texture;
    simUniforms.uResolution.value.set(size.width, size.height);
    simUniforms.uMouse.value.set(state.mouseX, state.mouseY);
    simUniforms.uPrevMouse.value.set(state.prevMouseX, state.prevMouseY);
    simUniforms.uVelocity.value.set(
      THREE.MathUtils.clamp(state.velX * 2.2, -1, 1),
      THREE.MathUtils.clamp(state.velY * 2.2, -1, 1)
    );
    simUniforms.uSpeed.value = effectiveSpeed;
    simUniforms.uActive.value = isMoving ? 1.0 : 0.0;
    simUniforms.uDt.value = dt;

    const prevTarget = gl.getRenderTarget();
    gl.setRenderTarget(writeRT);
    gl.render(trailFbo.simScene, trailFbo.simCamera);
    gl.setRenderTarget(prevTarget);
    trailFbo.readIndex = writeIndex;

    // Sync previous mouse sample for next frame
    state.prevMouseX = state.mouseX;
    state.prevMouseY = state.mouseY;

    const scrollProgress =
      typeof window !== "undefined"
        ? THREE.MathUtils.clamp(
            window.scrollY / Math.max(window.innerHeight, 1),
            0,
            1
          )
        : 0;

    // Smoothly morph shader palette uniforms toward the active theme without remounting WebGL
    const activeTheme = telemetryRef.current.theme;
    const themeLerp = Math.min(1, 0.12 + dt * 2.5);
    targetBgColorRef.current.set(activeTheme.bg);
    targetAccentColorRef.current.set(activeTheme.shaderAccent);
    targetInkBottomRef.current.set(activeTheme.skyInkBottom);
    targetInkTopRef.current.set(activeTheme.skyInkTop);
    targetChromaticRef.current.set(
      activeTheme.chromaticWeights[0],
      activeTheme.chromaticWeights[1],
      activeTheme.chromaticWeights[2]
    );

    (heroMaterial.uniforms.uBgObsidian.value as THREE.Color).lerp(
      targetBgColorRef.current,
      themeLerp
    );
    (heroMaterial.uniforms.uAccentCyan.value as THREE.Color).lerp(
      targetAccentColorRef.current,
      themeLerp
    );
    (heroMaterial.uniforms.uTextInkBottom.value as THREE.Color).lerp(
      targetInkBottomRef.current,
      themeLerp
    );
    (heroMaterial.uniforms.uTextInkTop.value as THREE.Color).lerp(
      targetInkTopRef.current,
      themeLerp
    );
    (heroMaterial.uniforms.uChromaticWeights.value as THREE.Vector3).lerp(
      targetChromaticRef.current,
      themeLerp
    );
    heroMaterial.uniforms.uXrayDesaturate.value = THREE.MathUtils.lerp(
      heroMaterial.uniforms.uXrayDesaturate.value as number,
      activeTheme.xrayDesaturate,
      themeLerp
    );

    // Update main hero uniforms
    heroMaterial.uniforms.uTrailTex.value = writeRT.texture;
    heroMaterial.uniforms.uResolution.value.set(size.width, size.height);
    heroMaterial.uniforms.uMouse.value.set(state.smoothMouseX, state.smoothMouseY);
    heroMaterial.uniforms.uScrollProgress.value = scrollProgress;
    heroMaterial.uniforms.uHoldOrigin.value.set(state.holdX, state.holdY);
    heroMaterial.uniforms.uHoldCharge.value = state.holdCharge;
    heroMaterial.uniforms.uAudioBass.value = telemetryRef.current.audioBass;
    heroMaterial.uniforms.uAudioEnergy.value = telemetryRef.current.audioEnergy;
  });

  return (
    <mesh ref={meshRef} scale={[viewport.width, viewport.height, 1]}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial color={fallbackBg} />
    </mesh>
  );
}

/**
 * Full-viewport (100vw x 100vh) Obsidian & Liquid Chrome Hero Canvas featuring:
 * - Monumental deep-embedded CanvasTexture editorial typography occluded behind the subject profile
 * - Full-bleed dual-layer WebGL portrait with object-fit: cover UV math and cutout occlusion
 * - Self-healing liquid cursor distortion with 2-second decay and #38BDF8 chromatic wake
 * - Hover X-ray portrait reveal rendered in front of embedded typography
 * - Click-and-hold cyan shockwave ripples + Lenis/cursor Z-depth parallax
 */
export function HeroCanvas(): ReactNode {
  const { telemetryRef, themeConfig } = useSystem();
  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getServerReducedMotionSnapshot
  );

  const heroRef = useRef<HTMLElement>(null);
  const displayFontProbeRef = useRef<HTMLHeadingElement>(null);
  const monoFontProbeRef = useRef<HTMLSpanElement>(null);
  const [isHeroVisible, setIsHeroVisible] = useState(true);

  const interactionRef = useRef<InteractionState>({
    mouseX: 0.5,
    mouseY: 0.5,
    prevMouseX: 0.5,
    prevMouseY: 0.5,
    smoothMouseX: 0.5,
    smoothMouseY: 0.5,
    velX: 0,
    velY: 0,
    lastMoveTime: 0,
    pointerActive: false,
    hasPointerSample: false,
    isHolding: false,
    holdX: 0.5,
    holdY: 0.5,
    holdCharge: 0,
    shockwaves: Array.from({ length: MAX_SHOCKWAVES }, () => ({
      x: 0.5,
      y: 0.5,
      age: 1,
      strength: 0,
      active: false,
    })),
    nextShockwaveIdx: 0,
  });

  const emitShockwave = (x: number, y: number, strength: number) => {
    const state = interactionRef.current;
    const slot = state.shockwaves[state.nextShockwaveIdx];
    slot.x = x;
    slot.y = y;
    slot.age = 0;
    slot.strength = strength;
    slot.active = true;
    state.nextShockwaveIdx = (state.nextShockwaveIdx + 1) % MAX_SHOCKWAVES;
  };

  // Pause R3F frameloop once the user scrolls past the hero section
  useEffect(() => {
    const heroEl = heroRef.current;
    const telemetry = telemetryRef.current;
    if (!heroEl) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsHeroVisible(entry.isIntersecting);
          if (!entry.isIntersecting) {
            telemetry.heroDecay = 0;
          }
        }
      },
      { threshold: 0.01 }
    );

    observer.observe(heroEl);
    return () => {
      observer.disconnect();
      telemetry.heroDecay = 0;
    };
  }, [telemetryRef]);

  // Trigger subtle ripples when scrolling on touch/mobile viewports
  useEffect(() => {
    if (prefersReducedMotion) return;

    let lastScrollY = window.scrollY;
    let lastEmitTime = 0;

    const handleScroll = () => {
      if (!isHeroVisible) return;
      const isTouchCapable =
        window.matchMedia("(pointer: coarse)").matches ||
        navigator.maxTouchPoints > 0;
      if (!isTouchCapable) return;

      const now = performance.now();
      const deltaY = Math.abs(window.scrollY - lastScrollY);
      lastScrollY = window.scrollY;

      if (deltaY > 18 && now - lastEmitTime > 380) {
        lastEmitTime = now;
        emitShockwave(0.5, 0.5, 0.32);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [isHeroVisible, prefersReducedMotion]);

  const toHeroUv = (clientX: number, clientY: number): [number, number] | null => {
    const heroEl = heroRef.current;
    if (!heroEl) return null;
    const rect = heroEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const x = THREE.MathUtils.clamp((clientX - rect.left) / rect.width, 0, 1);
    const y = THREE.MathUtils.clamp(
      1 - (clientY - rect.top) / rect.height,
      0,
      1
    );
    return [x, y];
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    if (prefersReducedMotion) return;
    const coords = toHeroUv(e.clientX, e.clientY);
    if (!coords) return;

    const state = interactionRef.current;
    if (!state.hasPointerSample) {
      state.prevMouseX = coords[0];
      state.prevMouseY = coords[1];
      state.hasPointerSample = true;
    }
    state.mouseX = coords[0];
    state.mouseY = coords[1];
    state.pointerActive = true;

    if (state.isHolding) {
      state.holdX = coords[0];
      state.holdY = coords[1];
    }
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (prefersReducedMotion) return;
    const coords = toHeroUv(e.clientX, e.clientY);
    if (!coords) return;

    const state = interactionRef.current;
    state.mouseX = coords[0];
    state.mouseY = coords[1];
    state.prevMouseX = coords[0];
    state.prevMouseY = coords[1];
    state.hasPointerSample = true;
    state.pointerActive = true;
    state.isHolding = true;
    state.holdX = coords[0];
    state.holdY = coords[1];
    state.holdCharge = 0.12;
  };

  const releaseHold = (e: ReactPointerEvent<HTMLElement>) => {
    if (prefersReducedMotion) return;
    const state = interactionRef.current;
    const coords = toHeroUv(e.clientX, e.clientY);

    if (state.isHolding) {
      const originX = coords ? coords[0] : state.holdX;
      const originY = coords ? coords[1] : state.holdY;
      const strength = 0.38 + state.holdCharge * 0.62;
      emitShockwave(originX, originY, strength);
    }

    state.isHolding = false;
    if (e.pointerType === "touch") {
      state.pointerActive = false;
      state.hasPointerSample = false;
    }
  };

  const handlePointerCancel = () => {
    const state = interactionRef.current;
    state.isHolding = false;
    state.pointerActive = false;
    state.hasPointerSample = false;
  };

  const handlePointerLeave = () => {
    const state = interactionRef.current;
    if (state.isHolding) {
      emitShockwave(state.holdX, state.holdY, 0.38 + state.holdCharge * 0.62);
    }
    state.isHolding = false;
    state.pointerActive = false;
    state.hasPointerSample = false;
  };

  return (
    <section
      id="hero"
      ref={heroRef}
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerDown}
      onPointerUp={releaseHold}
      onPointerCancel={handlePointerCancel}
      onPointerLeave={handlePointerLeave}
      className="relative h-screen w-screen max-w-full overflow-hidden bg-[var(--bg-obsidian)] text-[var(--text-ice)] select-none"
      style={{ touchAction: "pan-y" }}
    >
      {/* Visually hidden semantic heading & font probes for WebGL CanvasTexture */}
      <h1 ref={displayFontProbeRef} className="sr-only font-display font-bold">
        Himanshu Tanwar — AI Engineer
      </h1>
      <span
        ref={monoFontProbeRef}
        aria-hidden="true"
        className="sr-only font-mono font-medium"
      >
        AI ENGINEER
      </span>

      {/* CV_MODE Detection Anchor over left-side typography region */}
      <div
        aria-hidden="true"
        data-cv-label="IDENTITY_HEADER"
        data-cv-conf="0.98"
        className="pointer-events-none absolute top-[22%] left-[1.2vw] z-10 h-[36vh] w-[46vw] max-w-2xl"
      />

      {/* Full-Screen WebGL Dual-Layer Portrait Canvas or Static Reduced-Motion Layered Fallback */}
      {prefersReducedMotion ? (
        <div className="pointer-events-none absolute inset-0 z-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/portrait-base.webp"
            alt="Portrait of Himanshu Tanwar"
            className="absolute inset-0 h-full w-full object-cover object-[50%_42%]"
          />
          <div className="absolute top-[24vh] left-[1.2vw] flex flex-col items-start">
            <span
              className="mb-2 font-mono text-xs tracking-[0.28em] uppercase opacity-80"
              style={{ color: themeConfig.skyInkBottom }}
            >
              AI ENGINEER
            </span>
            <p
              className="font-display text-[13vw] leading-[0.86] font-bold tracking-[-0.04em] opacity-[0.82] md:text-[10.4vw]"
              style={{ color: themeConfig.skyInkBottom }}
            >
              HIMANSHU
            </p>
            <p
              className="ml-[1.4vw] font-display text-[13vw] leading-[0.86] font-bold tracking-[-0.04em] opacity-[0.82] md:text-[10.4vw]"
              style={{ color: themeConfig.skyInkBottom }}
            >
              TANWAR
            </p>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/portrait-cutout.png"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 h-full w-full object-cover object-[50%_42%]"
          />
        </div>
      ) : (
        <div className="pointer-events-none absolute inset-0 z-0">
          <Canvas
            orthographic
            flat
            dpr={[1, 2]}
            frameloop={isHeroVisible ? "always" : "never"}
            camera={{ position: [0, 0, 10], zoom: 1 }}
            gl={{
              antialias: false,
              alpha: false,
              powerPreference: "high-performance",
            }}
          >
            <HeroShaderPlane
              interactionRef={interactionRef}
              telemetryRef={telemetryRef}
              displayFontProbeRef={displayFontProbeRef}
              monoFontProbeRef={monoFontProbeRef}
              fallbackBg={themeConfig.bg}
            />
          </Canvas>
        </div>
      )}
    </section>
  );
}
