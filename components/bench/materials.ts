import * as THREE from "three";
import type { BenchQualityTier } from "@/components/bench/stations";

function hash2d(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

/** Smooth 2D value noise in [0..1] for anti-aliased micro-surface variation */
function smoothNoise2d(x: number, y: number, period: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);

  const x0 = ((xi % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const y0 = ((yi % period) + period) % period;
  const y1 = (y0 + 1) % period;

  const n00 = hash2d(x0, y0, seed);
  const n10 = hash2d(x1, y0, seed);
  const n01 = hash2d(x0, y1, seed);
  const n11 = hash2d(x1, y1, seed);

  const nx0 = n00 * (1 - u) + n10 * u;
  const nx1 = n01 * (1 - u) + n11 * u;
  return nx0 * (1 - v) + nx1 * v;
}

function configureFilteredDataTexture(
  tex: THREE.DataTexture,
  repeatX: number,
  repeatY: number,
  colorSpace: THREE.ColorSpace
): THREE.DataTexture {
  tex.colorSpace = colorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Converts a 2D scalar heightfield [0..1] into a mipmapped tangent-space RGB normal DataTexture.
 */
function heightFieldToNormalTexture(
  heights: Float32Array,
  width: number,
  height: number,
  strength: number,
  repeatX: number,
  repeatY: number
): THREE.DataTexture {
  const data = new Uint8Array(width * height * 4);

  for (let y = 0; y < height; y++) {
    const yPrev = (y - 1 + height) % height;
    const yNext = (y + 1) % height;
    for (let x = 0; x < width; x++) {
      const xPrev = (x - 1 + width) % width;
      const xNext = (x + 1) % width;

      const hL = heights[y * width + xPrev];
      const hR = heights[y * width + xNext];
      const hD = heights[yPrev * width + x];
      const hU = heights[yNext * width + x];

      const dx = (hL - hR) * strength;
      const dy = (hD - hU) * strength;
      const len = Math.hypot(dx, dy, 1.0);

      const nx = (dx / len) * 0.5 + 0.5;
      const ny = (dy / len) * 0.5 + 0.5;
      const nz = (1.0 / len) * 0.5 + 0.5;

      const idx = (y * width + x) * 4;
      data[idx] = Math.round(nx * 255);
      data[idx + 1] = Math.round(ny * 255);
      data[idx + 2] = Math.round(nz * 255);
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  return configureFilteredDataTexture(tex, repeatX, repeatY, THREE.NoColorSpace);
}

function createBeadBlastMaps(size = 256): {
  roughnessMap: THREE.DataTexture;
  normalMap: THREE.DataTexture;
} {
  const heights = new Float32Array(size * size);
  const roughData = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Multi-scale bead blast + broad organic anodizing micro-wear
      const fine = smoothNoise2d(x * 0.5, y * 0.5, size / 2, 11);
      const med = smoothNoise2d(x * 0.25, y * 0.25, size / 4, 29);
      const wear = smoothNoise2d(x * 0.04, y * 0.04, size / 16, 173);
      const h = fine * 0.52 + med * 0.34 + wear * 0.14;
      heights[y * size + x] = h;

      const rVal = Math.round((0.46 + fine * 0.14 + wear * 0.16) * 255);
      const idx = (y * size + x) * 4;
      roughData[idx] = rVal;
      roughData[idx + 1] = rVal;
      roughData[idx + 2] = rVal;
      roughData[idx + 3] = 255;
    }
  }

  const roughnessMap = configureFilteredDataTexture(
    new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat),
    4,
    4,
    THREE.NoColorSpace
  );

  const normalMap = heightFieldToNormalTexture(heights, size, size, 0.45, 6, 6);
  return { roughnessMap, normalMap };
}

function createBrushedMetalMaps(width = 512, height = 128): {
  roughnessMap: THREE.DataTexture;
  normalMap: THREE.DataTexture;
} {
  const heights = new Float32Array(width * height);
  const roughData = new Uint8Array(width * height * 4);

  for (let y = 0; y < height; y++) {
    const streak = smoothNoise2d(0, y * 0.65, height, 53);
    const band = Math.sin((y / height) * Math.PI * 16) * 0.08 + 0.5;
    for (let x = 0; x < width; x++) {
      const longStreak = smoothNoise2d(x * 0.08, y * 0.6, width, 41);
      const broadWear = smoothNoise2d(x * 0.025, y * 0.06, width / 4, 211);
      const h = streak * 0.48 + longStreak * 0.34 + band * 0.08 + broadWear * 0.1;
      heights[y * width + x] = h;

      const rVal = Math.round((0.36 + longStreak * 0.18 + broadWear * 0.14) * 255);
      const idx = (y * width + x) * 4;
      roughData[idx] = rVal;
      roughData[idx + 1] = rVal;
      roughData[idx + 2] = rVal;
      roughData[idx + 3] = 255;
    }
  }

  const roughnessMap = configureFilteredDataTexture(
    new THREE.DataTexture(roughData, width, height, THREE.RGBAFormat),
    3,
    6,
    THREE.NoColorSpace
  );

  const normalMap = heightFieldToNormalTexture(heights, width, height, 0.55, 3, 6);
  return { roughnessMap, normalMap };
}

function createCarbonTwillMaps(size = 128): {
  albedoMap: THREE.DataTexture;
  roughnessMap: THREE.DataTexture;
  normalMap: THREE.DataTexture;
} {
  const heights = new Float32Array(size * size);
  const albedoData = new Uint8Array(size * size * 4);
  const roughData = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Smooth 2x2 diagonal twill weave (8x8px cells prevent aliasing on bevels)
      const cellX = Math.floor(x / 8);
      const cellY = Math.floor(y / 8);
      const warp = (cellX + cellY) % 4 < 2;
      const localU = (x % 8) / 8;
      const localV = (y % 8) / 8;
      const crown = warp ? Math.sin(localU * Math.PI) : Math.sin(localV * Math.PI);
      heights[y * size + x] = crown * 0.75;

      const baseLum = warp ? 34 : 24;
      const shade = Math.round(baseLum + crown * 12);
      const rVal = Math.round((warp ? 0.44 : 0.62) * 255);

      const idx = (y * size + x) * 4;
      albedoData[idx] = shade;
      albedoData[idx + 1] = shade + 1;
      albedoData[idx + 2] = shade + 3;
      albedoData[idx + 3] = 255;

      roughData[idx] = rVal;
      roughData[idx + 1] = rVal;
      roughData[idx + 2] = rVal;
      roughData[idx + 3] = 255;
    }
  }

  const albedoMap = configureFilteredDataTexture(
    new THREE.DataTexture(albedoData, size, size, THREE.RGBAFormat),
    6,
    6,
    THREE.SRGBColorSpace
  );

  const roughnessMap = configureFilteredDataTexture(
    new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat),
    6,
    6,
    THREE.NoColorSpace
  );

  const normalMap = heightFieldToNormalTexture(heights, size, size, 0.75, 6, 6);
  return { albedoMap, roughnessMap, normalMap };
}

function createAlabasterMaps(size = 256): {
  albedoMap: THREE.DataTexture;
  normalMap: THREE.DataTexture;
} {
  const heights = new Float32Array(size * size);
  const albedoData = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const fine = smoothNoise2d(x * 0.35, y * 0.35, size / 2, 71);
      const broad = smoothNoise2d(x * 0.125, y * 0.125, size / 8, 103);
      const h = fine * 0.55 + broad * 0.45;
      heights[y * size + x] = h;

      // Warm industrial white ceramic variation around #E5E3DA
      const delta = (h - 0.5) * 9;
      const idx = (y * size + x) * 4;
      albedoData[idx] = Math.min(255, Math.max(0, Math.round(229 + delta)));
      albedoData[idx + 1] = Math.min(255, Math.max(0, Math.round(227 + delta)));
      albedoData[idx + 2] = Math.min(255, Math.max(0, Math.round(218 + delta)));
      albedoData[idx + 3] = 255;
    }
  }

  const albedoMap = configureFilteredDataTexture(
    new THREE.DataTexture(albedoData, size, size, THREE.RGBAFormat),
    10,
    4,
    THREE.SRGBColorSpace
  );

  const normalMap = heightFieldToNormalTexture(heights, size, size, 0.3, 10, 4);
  return { albedoMap, normalMap };
}

function createRadialLatheMaps(size = 256): {
  roughnessMap: THREE.DataTexture;
  normalMap: THREE.DataTexture;
} {
  const heights = new Float32Array(size * size);
  const roughData = new Uint8Array(size * size * 4);
  const half = size * 0.5;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - half;
      const dy = y - half;
      const r = Math.hypot(dx, dy);
      const grooves = 0.5 + 0.5 * Math.sin(r * 1.45);
      const fine = smoothNoise2d(x * 0.4, y * 0.4, size / 2, 131) * 0.22;
      const h = grooves * 0.78 + fine;
      heights[y * size + x] = h;

      const rVal = Math.round((0.24 + grooves * 0.16) * 255);
      const idx = (y * size + x) * 4;
      roughData[idx] = rVal;
      roughData[idx + 1] = rVal;
      roughData[idx + 2] = rVal;
      roughData[idx + 3] = 255;
    }
  }

  const roughnessMap = configureFilteredDataTexture(
    new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat),
    1,
    1,
    THREE.NoColorSpace
  );
  const normalMap = heightFieldToNormalTexture(heights, size, size, 0.52, 1, 1);
  return { roughnessMap, normalMap };
}

function createBraidedCableMaps(size = 128): {
  albedoMap: THREE.DataTexture;
  normalMap: THREE.DataTexture;
} {
  const heights = new Float32Array(size * size);
  const albedoData = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d1 = Math.sin((x + y) * 0.48);
      const d2 = Math.sin((x - y) * 0.48);
      const weave = 0.5 + 0.25 * (d1 + d2);
      heights[y * size + x] = weave;

      const lum = Math.round(24 + weave * 22);
      const idx = (y * size + x) * 4;
      albedoData[idx] = lum;
      albedoData[idx + 1] = lum + 1;
      albedoData[idx + 2] = lum + 3;
      albedoData[idx + 3] = 255;
    }
  }

  const albedoMap = configureFilteredDataTexture(
    new THREE.DataTexture(albedoData, size, size, THREE.RGBAFormat),
    24,
    4,
    THREE.SRGBColorSpace
  );
  const normalMap = heightFieldToNormalTexture(heights, size, size, 1.15, 24, 4);
  return { albedoMap, normalMap };
}

function createGoldContactWearMaps(size = 128): {
  roughnessMap: THREE.DataTexture;
  normalMap: THREE.DataTexture;
} {
  const heights = new Float32Array(size * size);
  const roughData = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Fine insertion scratch streaks along Z/Y sliding axis
      const groove = smoothNoise2d(x * 0.65, y * 0.08, size, 613);
      const smudge = smoothNoise2d(x * 0.15, y * 0.15, size / 4, 709);
      const h = groove * 0.68 + smudge * 0.32;
      heights[y * size + x] = h;

      const rVal = Math.round((0.18 + groove * 0.16 + smudge * 0.12) * 255);
      const idx = (y * size + x) * 4;
      roughData[idx] = rVal;
      roughData[idx + 1] = rVal;
      roughData[idx + 2] = rVal;
      roughData[idx + 3] = 255;
    }
  }

  const roughnessMap = configureFilteredDataTexture(
    new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat),
    2,
    2,
    THREE.NoColorSpace
  );
  const normalMap = heightFieldToNormalTexture(heights, size, size, 0.32, 2, 2);
  return { roughnessMap, normalMap };
}

function createPaintedCoatMaps(size = 128): {
  roughnessMap: THREE.DataTexture;
  normalMap: THREE.DataTexture;
} {
  const heights = new Float32Array(size * size);
  const roughData = new Uint8Array(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Fine powder-coat orange-peel micro-texture & gentle wear smoothing
      const peel = smoothNoise2d(x * 0.38, y * 0.38, size / 2, 811);
      const wear = smoothNoise2d(x * 0.06, y * 0.06, size / 8, 907);
      const h = peel * 0.65 + wear * 0.35;
      heights[y * size + x] = h;

      const rVal = Math.round((0.36 + peel * 0.14 + wear * 0.1) * 255);
      const idx = (y * size + x) * 4;
      roughData[idx] = rVal;
      roughData[idx + 1] = rVal;
      roughData[idx + 2] = rVal;
      roughData[idx + 3] = 255;
    }
  }

  const roughnessMap = configureFilteredDataTexture(
    new THREE.DataTexture(roughData, size, size, THREE.RGBAFormat),
    3,
    3,
    THREE.NoColorSpace
  );
  const normalMap = heightFieldToNormalTexture(heights, size, size, 0.34, 3, 3);
  return { roughnessMap, normalMap };
}

function createCottonPaperNormalMap(size = 256): THREE.DataTexture {
  const heights = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const fiberA = smoothNoise2d(x * 0.65, y * 0.25, size / 2, 307);
      const fiberB = smoothNoise2d(x * 0.22, y * 0.65, size / 2, 419);
      const grain = smoothNoise2d(x * 0.4, y * 0.4, size / 2, 503);
      heights[y * size + x] = fiberA * 0.4 + fiberB * 0.4 + grain * 0.2;
    }
  }
  return heightFieldToNormalTexture(heights, size, size, 0.38, 8, 10);
}

export type BenchMaterialSet = {
  paperNormalMap: THREE.DataTexture;
  alabaster: THREE.MeshStandardMaterial;
  beadAluminum: THREE.MeshPhysicalMaterial;
  brushedAluminum: THREE.MeshPhysicalMaterial;
  matteCarbon: THREE.MeshPhysicalMaterial;
  titanium: THREE.MeshPhysicalMaterial;
  titaniumLathe: THREE.MeshPhysicalMaterial;
  braidedCable: THREE.MeshStandardMaterial;
  copper: THREE.MeshPhysicalMaterial;
  siliconDie: THREE.MeshPhysicalMaterial;
  coatedLens: THREE.MeshPhysicalMaterial;
  displayGlass: THREE.MeshPhysicalMaterial;
  rubberMatte: THREE.MeshStandardMaterial;
  mattePolymer: THREE.MeshPhysicalMaterial;
  warmCeramic: THREE.MeshPhysicalMaterial;
  smokedPolycarbonate: THREE.MeshPhysicalMaterial;
  frostedAcrylic: THREE.MeshPhysicalMaterial;
  foil: THREE.MeshPhysicalMaterial;
  safetyOrange: THREE.MeshStandardMaterial;
  safetyOrangeLed: THREE.MeshStandardMaterial;
  sageLed: THREE.MeshStandardMaterial;
  amberLed: THREE.MeshStandardMaterial;
  recessDark: THREE.MeshStandardMaterial;
  textures: THREE.Texture[];
};

/**
 * Calibrated Procedural PBR Material Library for The Silicon Bench.
 * All procedural DataTextures use mipmapped trilinear + 8x anisotropic filtering
 * to eliminate specular aliasing and surface sparkle across viewing angles.
 */
export function createBenchMaterialSet(tier: BenchQualityTier): BenchMaterialSet {
  const isHigh = tier === "desktop-high";

  const beadMaps = createBeadBlastMaps(256);
  const brushMaps = createBrushedMetalMaps(512, 128);
  const carbonMaps = createCarbonTwillMaps(256);
  const alabasterMaps = createAlabasterMaps(256);
  const latheMaps = createRadialLatheMaps(256);
  const cableMaps = createBraidedCableMaps(128);
  const goldWearMaps = createGoldContactWearMaps(128);
  const paintedMaps = createPaintedCoatMaps(128);
  const paperNormalMap = createCottonPaperNormalMap(256);

  const textures: THREE.Texture[] = [
    beadMaps.roughnessMap,
    beadMaps.normalMap,
    brushMaps.roughnessMap,
    brushMaps.normalMap,
    carbonMaps.albedoMap,
    carbonMaps.roughnessMap,
    carbonMaps.normalMap,
    alabasterMaps.albedoMap,
    alabasterMaps.normalMap,
    latheMaps.roughnessMap,
    latheMaps.normalMap,
    cableMaps.albedoMap,
    cableMaps.normalMap,
    goldWearMaps.roughnessMap,
    goldWearMaps.normalMap,
    paintedMaps.roughnessMap,
    paintedMaps.normalMap,
    paperNormalMap,
  ];

  const alabaster = new THREE.MeshStandardMaterial({
    color: "#FFFFFF",
    map: alabasterMaps.albedoMap,
    normalMap: alabasterMaps.normalMap,
    normalScale: new THREE.Vector2(0.035, 0.035),
    roughness: 0.84,
    metalness: 0.0,
    envMapIntensity: 0.38,
  });

  const beadAluminum = new THREE.MeshPhysicalMaterial({
    color: "#D4D2C9",
    roughness: 0.56,
    metalness: 0.72,
    roughnessMap: beadMaps.roughnessMap,
    normalMap: beadMaps.normalMap,
    normalScale: new THREE.Vector2(0.065, 0.065),
    envMapIntensity: 0.44,
  });

  const brushedAluminum = new THREE.MeshPhysicalMaterial({
    color: "#B4B5AE",
    roughness: 0.34,
    metalness: 0.88,
    anisotropy: isHigh ? 0.88 : 0.25,
    anisotropyRotation: 0,
    roughnessMap: brushMaps.roughnessMap,
    normalMap: brushMaps.normalMap,
    normalScale: new THREE.Vector2(0.07, 0.07),
    envMapIntensity: 0.52,
  });

  const matteCarbon = new THREE.MeshPhysicalMaterial({
    color: "#FFFFFF",
    map: carbonMaps.albedoMap,
    roughnessMap: carbonMaps.roughnessMap,
    normalMap: carbonMaps.normalMap,
    normalScale: new THREE.Vector2(0.11, 0.11),
    roughness: 0.52,
    metalness: 0.14,
    clearcoat: isHigh ? 0.24 : 0.06,
    clearcoatRoughness: 0.36,
    envMapIntensity: 0.58,
  });

  const titanium = new THREE.MeshPhysicalMaterial({
    color: "#A5A6A0",
    roughness: 0.52,
    metalness: 0.8,
    anisotropy: isHigh ? 0.42 : 0,
    roughnessMap: brushMaps.roughnessMap,
    normalMap: brushMaps.normalMap,
    normalScale: new THREE.Vector2(0.055, 0.055),
    envMapIntensity: 0.42,
  });

  const titaniumLathe = new THREE.MeshPhysicalMaterial({
    color: "#A5A6A0",
    roughness: 0.38,
    metalness: 0.84,
    anisotropy: isHigh ? 0.72 : 0,
    roughnessMap: latheMaps.roughnessMap,
    normalMap: latheMaps.normalMap,
    normalScale: new THREE.Vector2(0.09, 0.09),
    envMapIntensity: 0.52,
  });

  const braidedCable = new THREE.MeshStandardMaterial({
    color: "#FFFFFF",
    map: cableMaps.albedoMap,
    normalMap: cableMaps.normalMap,
    normalScale: new THREE.Vector2(0.48, 0.48),
    roughness: 0.88,
    metalness: 0.0,
    envMapIntensity: 0.32,
  });

  const copper = new THREE.MeshPhysicalMaterial({
    color: "#C97852",
    roughness: 0.24,
    metalness: 0.94,
    anisotropy: isHigh ? 0.45 : 0,
    roughnessMap: brushMaps.roughnessMap,
    envMapIntensity: 0.95,
  });

  const siliconDie = new THREE.MeshPhysicalMaterial({
    color: "#1B1E26",
    metalness: 0.94,
    roughness: 0.12,
    iridescence: isHigh ? 1.0 : 0.3,
    iridescenceIOR: 1.85,
    iridescenceThicknessMinimum: 180,
    iridescenceThicknessMaximum: 540,
    clearcoat: 0.85,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.1,
  });

  const coatedLens = new THREE.MeshPhysicalMaterial({
    color: "#0C1820",
    metalness: 0.16,
    roughness: 0.05,
    iridescence: isHigh ? 0.85 : 0.25,
    iridescenceIOR: 1.42,
    iridescenceThicknessMinimum: 260,
    iridescenceThicknessMaximum: 480,
    clearcoat: 0.95,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.1,
  });

  // Low-reflectance AR Fresnel glass with physical thinness response
  const displayGlass = new THREE.MeshPhysicalMaterial({
    color: "#F0F6F4",
    transparent: true,
    opacity: 0.022,
    roughness: 0.12,
    metalness: 0.0,
    ior: 1.54,
    reflectivity: 0.82,
    clearcoat: isHigh ? 0.38 : 0.12,
    clearcoatRoughness: 0.08,
    depthWrite: false,
    envMapIntensity: 0.22,
  });

  const rubberMatte = new THREE.MeshStandardMaterial({
    color: "#1B1D1F",
    roughness: 0.92,
    metalness: 0.0,
    normalMap: beadMaps.normalMap,
    normalScale: new THREE.Vector2(0.14, 0.14),
    envMapIntensity: 0.2,
  });

  // Molded ABS engineering polymer (non-metallic, broad soft specular highlight)
  const mattePolymer = new THREE.MeshPhysicalMaterial({
    color: "#262A2D",
    roughness: 0.54,
    metalness: 0.0,
    ior: 1.46,
    specularIntensity: 0.38,
    roughnessMap: paintedMaps.roughnessMap,
    normalMap: beadMaps.normalMap,
    normalScale: new THREE.Vector2(0.04, 0.04),
    envMapIntensity: 0.36,
  });

  const warmCeramic = new THREE.MeshPhysicalMaterial({
    color: "#FBFAF7",
    roughness: 0.28,
    metalness: 0.0,
    clearcoat: isHigh ? 0.35 : 0.12,
    clearcoatRoughness: 0.2,
    envMapIntensity: 0.68,
  });

  const smokedPolycarbonate = new THREE.MeshPhysicalMaterial({
    color: "#9AA4B2",
    roughness: 0.06,
    metalness: 0.0,
    ior: 1.56,
    thickness: 0.05,
    transmission: isHigh ? 0.92 : 0,
    transparent: !isHigh,
    opacity: isHigh ? 1 : 0.34,
    attenuationColor: new THREE.Color("#7B8594"),
    attenuationDistance: 1.2,
    clearcoat: isHigh ? 0.42 : 0,
    clearcoatRoughness: 0.08,
  });

  const frostedAcrylic = new THREE.MeshPhysicalMaterial({
    color: "#FBFAF7",
    roughness: 0.36,
    metalness: 0.0,
    ior: 1.49,
    thickness: 0.18,
    transmission: 0,
    transparent: true,
    opacity: 0.72,
    clearcoat: 0.3,
  });

  // 24k connector gold with sliding insertion contact-wear anisotropy
  const foil = new THREE.MeshPhysicalMaterial({
    color: "#DFB252",
    roughness: 0.24,
    metalness: 0.96,
    roughnessMap: goldWearMaps.roughnessMap,
    normalMap: goldWearMaps.normalMap,
    normalScale: new THREE.Vector2(0.06, 0.06),
    clearcoat: 0.35,
    clearcoatRoughness: 0.16,
    envMapIntensity: 0.72,
  });

  // Signal Orange industrial powder-coat (#EF632F) with subtle surface roughness variance
  const safetyOrange = new THREE.MeshPhysicalMaterial({
    color: "#EF632F",
    roughness: 0.44,
    metalness: 0.04,
    clearcoat: isHigh ? 0.16 : 0,
    clearcoatRoughness: 0.32,
    roughnessMap: paintedMaps.roughnessMap,
    normalMap: paintedMaps.normalMap,
    normalScale: new THREE.Vector2(0.055, 0.055),
    envMapIntensity: 0.45,
  });

  // Calibrated HDR emissive accents (> 2.65 bloom threshold) matching Signal Orange / Phosphor Green / Amber
  const safetyOrangeLed = new THREE.MeshStandardMaterial({
    color: "#EF632F",
    emissive: new THREE.Color("#EF632F"),
    emissiveIntensity: isHigh ? 3.8 : 1.15,
    toneMapped: !isHigh,
    roughness: 0.2,
    metalness: 0.1,
  });

  const sageLed = new THREE.MeshStandardMaterial({
    color: "#9EDBC4",
    emissive: new THREE.Color("#9EDBC4"),
    emissiveIntensity: isHigh ? 3.3 : 1.05,
    toneMapped: !isHigh,
    roughness: 0.22,
  });

  const amberLed = new THREE.MeshStandardMaterial({
    color: "#E8BA65",
    emissive: new THREE.Color("#E8BA65"),
    emissiveIntensity: isHigh ? 3.3 : 1.0,
    toneMapped: !isHigh,
    roughness: 0.22,
  });

  const recessDark = new THREE.MeshStandardMaterial({
    color: "#191C1D",
    roughness: 0.78,
    metalness: 0.14,
  });

  return {
    paperNormalMap,
    alabaster,
    beadAluminum,
    brushedAluminum,
    matteCarbon,
    titanium,
    titaniumLathe,
    braidedCable,
    copper,
    siliconDie,
    coatedLens,
    displayGlass,
    rubberMatte,
    mattePolymer,
    warmCeramic,
    smokedPolycarbonate,
    frostedAcrylic,
    foil,
    safetyOrange,
    safetyOrangeLed,
    sageLed,
    amberLed,
    recessDark,
    textures,
  };
}

export function disposeBenchMaterialSet(set: BenchMaterialSet): void {
  set.alabaster.dispose();
  set.beadAluminum.dispose();
  set.brushedAluminum.dispose();
  set.matteCarbon.dispose();
  set.titanium.dispose();
  set.titaniumLathe.dispose();
  set.braidedCable.dispose();
  set.copper.dispose();
  set.siliconDie.dispose();
  set.coatedLens.dispose();
  set.displayGlass.dispose();
  set.rubberMatte.dispose();
  set.mattePolymer.dispose();
  set.warmCeramic.dispose();
  set.smokedPolycarbonate.dispose();
  set.frostedAcrylic.dispose();
  set.foil.dispose();
  set.safetyOrange.dispose();
  set.safetyOrangeLed.dispose();
  set.sageLed.dispose();
  set.amberLed.dispose();
  set.recessDark.dispose();
  for (const tex of set.textures) {
    tex.dispose();
  }
}
