"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { type ReactNode, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { BenchMaterialSet } from "@/components/bench/materials";
import type { Project } from "@/data/projects";

const FIN_OFFSETS = [
  -0.115, -0.092, -0.069, -0.046, -0.023, 0, 0.023, 0.046, 0.069, 0.092, 0.115,
] as const;

const EDGE_CONNECTOR_PINS = [
  -0.11, -0.09, -0.07, -0.05, -0.03, -0.01, 0.01, 0.03, 0.05, 0.07, 0.09, 0.11,
] as const;

const VENT_SLOT_ZS = [0.06, 0.12, 0.18, 0.24, 0.3] as const;

const FAN_BLADE_ANGLES = [0, 1, 2, 3, 4, 5, 6].map((i) => (i / 7) * Math.PI * 2);

const CARTRIDGE_SERIALS: Record<
  Project["slug"],
  { code: string; bus: string; accent: string }
> = {
  vyom: { code: "SN-01 // VYOM-VIS", bus: "GEO-REG · SIFT+MI", accent: "#9EDBC4" },
  sparc: { code: "SN-02 // SPARC-RTE", bus: "CACHE · LLM ROUTER", accent: "#EF632F" },
  optic: { code: "SN-03 // OPTIC-TRT", bus: "INT8 · 60+ FPS TRT", accent: "#E8BA65" },
  sanctuary: { code: "SN-04 // SNC-AI", bus: "4-7-8 · WELLNESS", accent: "#9EDBC4" },
  saksham: { code: "SN-05 // SKS-DRL", bus: "DISASTER · READINESS", accent: "#EF632F" },
};

const SANCTUARY_SSS_VERTEX = /* glsl */ `
  varying vec3 vNormalWorld;
  varying vec3 vViewDirWorld;
  varying vec3 vLocalPos;

  void main() {
    vLocalPos = position;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    vViewDirWorld = normalize(cameraPosition - worldPos.xyz);
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const SANCTUARY_SSS_FRAGMENT = /* glsl */ `
  uniform float uBreath;
  uniform vec3 uCoreColor;
  uniform vec3 uShellColor;
  uniform vec3 uKeyDir;

  varying vec3 vNormalWorld;
  varying vec3 vViewDirWorld;
  varying vec3 vLocalPos;

  void main() {
    vec3 N = normalize(vNormalWorld);
    vec3 V = normalize(vViewDirWorld);
    vec3 L = normalize(uKeyDir);

    float ndotl = dot(N, L);
    float wrapDiffuse = clamp((ndotl + 0.55) / 1.55, 0.0, 1.0);

    vec3 H = normalize(L + N * 0.45);
    float vdotH = pow(clamp(dot(V, -H), 0.0, 1.0), 3.0);
    float coreDist = length(vLocalPos * vec3(1.0, 1.3, 0.72));
    float coreAtten = exp(-coreDist * 9.5) * (0.48 + 0.52 * uBreath);

    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);

    vec3 surface = uShellColor * (0.64 + 0.36 * wrapDiffuse);
    surface += uCoreColor * (coreAtten * 0.95 + vdotH * 0.22);
    surface = mix(surface, vec3(0.98, 0.99, 0.98), fresnel * 0.38);

    float alpha = mix(0.68, 0.88, fresnel * 0.65 + (1.0 - coreAtten) * 0.22);
    gl_FragColor = vec4(surface, alpha);
  }
`;

function createSerialBadgeTexture(
  slug: Project["slug"],
  isDocked: boolean
): THREE.CanvasTexture {
  const spec = CARTRIDGE_SERIALS[slug];
  const w = 384;
  const h = 96;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#1B1D21";
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = isDocked ? "#9EDBC4" : "rgba(255,255,255,0.22)";
    ctx.lineWidth = 3;
    ctx.strokeRect(3, 3, w - 6, h - 6);

    ctx.fillStyle = spec.accent;
    ctx.fillRect(14, 16, 10, h - 32);

    ctx.textBaseline = "top";
    ctx.fillStyle = "#FBFAF7";
    ctx.font = '700 26px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(spec.code, 34, 18);

    ctx.fillStyle = "#9E9C94";
    ctx.font = '600 18px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(spec.bus, 34, 54);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function createLunarReliefGeometry(): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(0.235, 0.69, 96, 180);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);

  const craters = [
    { x: -0.042, y: 0.145, r: 0.068, d: 0.025 },
    { x: 0.052, y: -0.065, r: 0.082, d: 0.029 },
    { x: -0.034, y: -0.225, r: 0.052, d: 0.02 },
    { x: 0.044, y: 0.245, r: 0.042, d: 0.016 },
    { x: -0.062, y: -0.045, r: 0.031, d: 0.012 },
    { x: 0.018, y: 0.075, r: 0.026, d: 0.01 },
    { x: -0.012, y: -0.14, r: 0.022, d: 0.008 },
    { x: 0.058, y: 0.155, r: 0.024, d: 0.009 },
  ];

  const basalt = new THREE.Color("#4C4F56");
  const midRegolith = new THREE.Color("#8B8E92");
  const rimAnorthosite = new THREE.Color("#D4D3CD");
  const shade = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);

    let z =
      Math.sin(x * 26 + y * 14) * 0.0042 +
      Math.cos(x * 42 - y * 29) * 0.0028 +
      Math.sin(x * 78 + y * 63) * 0.0012 +
      Math.cos(x * 124 - y * 108) * 0.00055;

    for (const c of craters) {
      const dist = Math.hypot(x - c.x, y - c.y);
      if (dist < c.r * 1.32) {
        const norm = dist / c.r;
        if (norm < 1) {
          const bowl = Math.pow(1 - norm * norm, 0.85);
          z -= c.d * bowl;
          if (c.r > 0.06 && norm < 0.28) {
            z += c.d * 0.22 * (1 - norm / 0.28);
          }
        }
        const rim = Math.exp(-Math.pow((norm - 1.02) / 0.15, 2));
        z += c.d * 0.48 * rim;
      }
    }

    pos.setZ(i, z);

    const normalizedH = THREE.MathUtils.clamp((z + 0.026) / 0.044, 0, 1);
    if (normalizedH < 0.45) {
      shade.lerpColors(basalt, midRegolith, normalizedH / 0.45);
    } else {
      shade.lerpColors(midRegolith, rimAnorthosite, (normalizedH - 0.45) / 0.55);
    }
    colors[i * 3] = shade.r;
    colors[i * 3 + 1] = shade.g;
    colors[i * 3 + 2] = shade.b;
  }

  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

function createVyomLensBarrelGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.028, -0.032),
    new THREE.Vector2(0.03, -0.028),
    new THREE.Vector2(0.03, -0.012),
    new THREE.Vector2(0.026, -0.008),
    new THREE.Vector2(0.028, 0.008),
    new THREE.Vector2(0.028, 0.026),
    new THREE.Vector2(0.025, 0.034),
    new THREE.Vector2(0.02, 0.034),
    new THREE.Vector2(0.02, 0.022),
  ];
  return new THREE.LatheGeometry(pts, 32);
}

function createSparcFiberData(): {
  curves: THREE.CatmullRomCurve3[];
  geometries: THREE.TubeGeometry[];
} {
  const curves = [
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.072, 0.036, 0.33),
      new THREE.Vector3(-0.064, 0.056, 0.14),
      new THREE.Vector3(-0.022, 0.058, -0.02),
      new THREE.Vector3(-0.022, 0.054, -0.16),
      new THREE.Vector3(-0.078, 0.04, -0.35),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.036, 0.33),
      new THREE.Vector3(0, 0.06, 0.08),
      new THREE.Vector3(0, 0.062, -0.08),
      new THREE.Vector3(0, 0.04, -0.35),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.072, 0.036, 0.33),
      new THREE.Vector3(0.06, 0.056, 0.12),
      new THREE.Vector3(0.024, 0.058, -0.06),
      new THREE.Vector3(0.076, 0.04, -0.35),
    ]),
  ];
  const geometries = curves.map((curve) => new THREE.TubeGeometry(curve, 36, 0.0065, 12, false));
  return { curves, geometries };
}

function createSparcPcbTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#121518";
    ctx.fillRect(0, 0, 512, 1024);

    ctx.strokeStyle = "rgba(154, 240, 200, 0.06)";
    ctx.lineWidth = 1;
    for (let x = 32; x < 512; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 1024);
      ctx.stroke();
    }
    for (let y = 32; y < 1024; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    ctx.strokeStyle = "#C9A86A";
    ctx.lineWidth = 2.5;
    for (let lane = -3; lane <= 3; lane++) {
      const startX = 256 + lane * 44;
      ctx.beginPath();
      ctx.moveTo(startX, 920);
      ctx.lineTo(startX, 620);
      ctx.lineTo(256 + lane * 18, 520);
      ctx.lineTo(256 + lane * 18, 360);
      ctx.lineTo(startX, 240);
      ctx.lineTo(startX, 88);
      ctx.stroke();

      ctx.fillStyle = "#E4C585";
      for (const vy of [920, 620, 240, 88]) {
        ctx.beginPath();
        ctx.arc(startX, vy, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#121518";
        ctx.beginPath();
        ctx.arc(startX, vy, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#E4C585";
      }
    }

    ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
    ctx.font = "600 18px monospace";
    ctx.fillText("SPARC // SEMANTIC ROUTER REV.4", 44, 965);
    ctx.fillStyle = "#9EDBC4";
    ctx.font = "600 14px monospace";
    ctx.fillText("COS >= 0.84   CACHE 11MS   3-TIER", 44, 988);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function createOpticHeatpipeGeometries(): THREE.TubeGeometry[] {
  const curves = [
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.052, 0.052, -0.26),
      new THREE.Vector3(-0.052, 0.054, -0.14),
      new THREE.Vector3(-0.068, 0.066, 0.06),
      new THREE.Vector3(-0.068, 0.066, 0.37),
    ]),
    new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.052, 0.052, -0.26),
      new THREE.Vector3(0.052, 0.054, -0.14),
      new THREE.Vector3(0.068, 0.066, 0.06),
      new THREE.Vector3(0.068, 0.066, 0.37),
    ]),
  ];
  return curves.map((curve) => new THREE.TubeGeometry(curve, 28, 0.0088, 14, false));
}

function createHazardStripeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#EF632F";
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = "#191C1D";
    for (let x = -128; x < 640; x += 56) {
      ctx.beginPath();
      ctx.moveTo(x, 128);
      ctx.lineTo(x + 28, 128);
      ctx.lineTo(x + 92, 0);
      ctx.lineTo(x + 64, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = "#191C1D";
    ctx.fillRect(148, 34, 216, 60);
    ctx.strokeStyle = "#FBFAF7";
    ctx.lineWidth = 2;
    ctx.strokeRect(150, 36, 212, 56);
    ctx.fillStyle = "#FBFAF7";
    ctx.font = "700 22px monospace";
    ctx.textAlign = "center";
    ctx.fillText("SKS-05 // FIELD", 256, 72);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function createSakshamTelemetryScreenTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#0F1215";
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = "rgba(154, 240, 200, 0.16)";
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 14, 484, 228);

    ctx.fillStyle = "#9EDBC4";
    ctx.font = "700 22px monospace";
    ctx.fillText("SAKSHAM READINESS", 34, 58);

    ctx.fillStyle = "#E8BA65";
    ctx.font = "600 18px monospace";
    ctx.fillText("QUAKE // FLOOD // FIRE", 34, 92);

    ctx.strokeStyle = "#9EDBC4";
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let x = 34; x <= 478; x += 4) {
      const t = (x - 34) / 444;
      const amp = Math.sin(t * Math.PI * 10) * Math.exp(-Math.pow((t - 0.55) * 4.5, 2)) * 42;
      const y = 174 + amp + Math.sin(t * 28) * 5;
      if (x === 34) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
    ctx.font = "600 15px monospace";
    ctx.fillText("DRILLS & QUIZ TELEMETRY", 34, 224);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Shared HT-Bench Mechanical Cartridge Standard (SB-CART REV 4.2):
 * Guarantees all 5 projects read as precision modular compute cartridges built
 * to the same industrial interface: side guide rails, locking notches, 12-pin
 * gold rear edge connector bus, side ventilation louvers, serialized badge,
 * recessed titanium screws, and unified status LED.
 */
function CartridgeStandardBus({
  slug,
  materials,
  isDocked,
}: {
  slug: Project["slug"];
  materials: BenchMaterialSet;
  isDocked: boolean;
}): ReactNode {
  const badgeMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const badgeTexRef = useRef<THREE.CanvasTexture | null>(null);

  useEffect(() => {
    const tex = createSerialBadgeTexture(slug, isDocked);
    const prev = badgeTexRef.current;
    badgeTexRef.current = tex;
    if (badgeMatRef.current) {
      badgeMatRef.current.map = tex;
      badgeMatRef.current.needsUpdate = true;
    }
    prev?.dispose();
  }, [isDocked, slug]);

  useEffect(() => {
    return () => {
      badgeTexRef.current?.dispose();
      badgeTexRef.current = null;
    };
  }, []);

  return (
    <group name="cartridge-standard-bus">
      {/* Side Mechanical Alignment Guide Rails + Locking Detent Notches */}
      {([-0.155, 0.155] as const).map((rx) => (
        <group key={rx} position={[rx, 0.016, 0]}>
          <mesh material={materials.mattePolymer}>
            <boxGeometry args={[0.012, 0.016, 0.88]} />
          </mesh>
          <mesh position={[0, 0.008, 0]} material={materials.titanium}>
            <boxGeometry args={[0.006, 0.002, 0.86]} />
          </mesh>
          {/* Twin Retention Locking Detent Blocks */}
          {([-0.24, 0.24] as const).map((nz) => (
            <mesh key={nz} position={[rx > 0 ? 0.004 : -0.004, 0, nz]} material={materials.recessDark}>
              <boxGeometry args={[0.008, 0.018, 0.055]} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Side Slotted CNC Ventilation Louvers */}
      {([-0.149, 0.149] as const).map((vx) =>
        VENT_SLOT_ZS.map((vz) => (
          <mesh key={`${vx}-${vz}`} position={[vx, 0.025, vz]} material={materials.recessDark}>
            <boxGeometry args={[0.005, 0.012, 0.032]} />
          </mesh>
        ))
      )}

      {/* Rear Gold-Plated 12-Pin Edge Electrical Connector Tongue */}
      <group position={[0, 0.014, -0.495]}>
        <RoundedBox
          args={[0.26, 0.012, 0.068]}
          radius={0.002}
          smoothness={2}
          material={materials.mattePolymer}
        />
        {EDGE_CONNECTOR_PINS.map((px) => (
          <mesh key={px} position={[px, 0.0065, -0.006]} material={materials.foil}>
            <boxGeometry args={[0.011, 0.003, 0.048]} />
          </mesh>
        ))}
        {/* Underside Grounding Pogo Pads */}
        <mesh position={[0, -0.0065, -0.006]} material={materials.copper}>
          <boxGeometry args={[0.22, 0.002, 0.038]} />
        </mesh>
      </group>

      {/* Front Machined Handle Extraction Grip Bezel & Serial ID Label */}
      <group position={[0, 0.026, 0.435]}>
        <RoundedBox
          args={[0.296, 0.03, 0.065]}
          radius={0.006}
          smoothness={2}
          castShadow
          material={materials.mattePolymer}
        />
        <mesh position={[-0.018, 0.016, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.22, 0.052]} />
          <meshStandardMaterial ref={badgeMatRef} roughness={0.38} metalness={0.22} />
        </mesh>
        {/* Front-Right Unified Cartridge Engagement Status LED (Amber Standby -> Sage Locked) */}
        <mesh
          position={[0.118, 0.017, 0]}
          material={isDocked ? materials.sageLed : materials.amberLed}
        >
          <cylinderGeometry args={[0.011, 0.011, 0.006, 16]} />
        </mesh>
      </group>

      {/* 4 Recessed Perimeter Titanium Torx Screws */}
      {([-0.132, 0.132] as const).map((sx) =>
        ([-0.42, 0.375] as const).map((sz) => (
          <mesh key={`${sx}-${sz}`} position={[sx, 0.042, sz]} material={materials.titaniumLathe}>
            <cylinderGeometry args={[0.007, 0.007, 0.004, 6]} />
          </mesh>
        ))
      )}
    </group>
  );
}

/**
 * Modular 3D Hardware Cartridges for VYOM, SPARC, OPTIC, SANCTUARY & SAKSHAM.
 * Each implements distinct Idle vs Activated (Docked) engineering animations.
 */
export function ProjectArtifactMesh({
  slug,
  materials,
  animated = true,
  isDocked = false,
  activeQueryIdx = 0,
}: {
  slug: Project["slug"];
  materials: BenchMaterialSet;
  animated?: boolean;
  isDocked?: boolean;
  activeQueryIdx?: number;
}): ReactNode {
  const vyomOverlayRef = useRef<THREE.Mesh>(null);
  const vyomScanBarRef = useRef<THREE.Mesh>(null);

  const pulse0Ref = useRef<THREE.Mesh>(null);
  const pulse1Ref = useRef<THREE.Mesh>(null);
  const pulse2Ref = useRef<THREE.Mesh>(null);

  const fan0Ref = useRef<THREE.Group>(null);
  const fan1Ref = useRef<THREE.Group>(null);
  const opticLensRackRef = useRef<THREE.Group>(null);
  const opticScanBeamRef = useRef<THREE.Mesh>(null);

  const sanctuaryCoreRef = useRef<THREE.Mesh>(null);
  const sanctuaryHaloRef = useRef<THREE.Mesh>(null);
  const sanctuaryRing1Ref = useRef<THREE.Mesh>(null);
  const sanctuaryRing2Ref = useRef<THREE.Mesh>(null);
  const sanctuarySssRef = useRef<THREE.ShaderMaterial>(null);

  const sakshamBeaconRef = useRef<THREE.Mesh>(null);
  const sakshamBankRefs = useRef<(THREE.Mesh | null)[]>([]);
  const tmpVecRef = useRef(new THREE.Vector3());

  const vyomAssets = useMemo(() => {
    if (slug !== "vyom") return null;
    const geo = createLunarReliefGeometry();
    const overlayGeo = geo.clone();
    const barrelGeo = createVyomLensBarrelGeometry();
    const mat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.62,
      metalness: 0.24,
    });
    const overlayMat = new THREE.MeshStandardMaterial({
      color: "#9EDBC4",
      emissive: new THREE.Color("#9EDBC4"),
      emissiveIntensity: 0.35,
      wireframe: true,
      transparent: true,
      opacity: 0.38,
    });
    return { geo, overlayGeo, barrelGeo, mat, overlayMat };
  }, [slug]);

  const sparcAssets = useMemo(() => {
    if (slug !== "sparc") return null;
    const { curves, geometries } = createSparcFiberData();
    const pcbTex = createSparcPcbTexture();
    const pcbMat = new THREE.MeshStandardMaterial({
      map: pcbTex,
      roughness: 0.44,
      metalness: 0.34,
    });
    return { curves, geometries, pcbTex, pcbMat };
  }, [slug]);

  const opticAssets = useMemo(() => {
    if (slug !== "optic") return null;
    const heatpipes = createOpticHeatpipeGeometries();
    return { heatpipes };
  }, [slug]);

  const sanctuaryUniforms = useMemo(
    () => ({
      uBreath: { value: 0.5 },
      uCoreColor: { value: new THREE.Color("#9EDBC4") },
      uShellColor: { value: new THREE.Color("#EDF3EF") },
      uKeyDir: { value: new THREE.Vector3(-0.5, 0.85, 0.6).normalize() },
    }),
    []
  );

  const sakshamAssets = useMemo(() => {
    if (slug !== "saksham") return null;
    const hazardTex = createHazardStripeTexture();
    const hazardMat = new THREE.MeshStandardMaterial({
      map: hazardTex,
      roughness: 0.42,
      metalness: 0.16,
    });
    const screenTex = createSakshamTelemetryScreenTexture();
    const screenMat = new THREE.MeshStandardMaterial({
      map: screenTex,
      emissiveMap: screenTex,
      emissive: new THREE.Color("#FFFFFF"),
      emissiveIntensity: 0.82,
      roughness: 0.25,
    });
    return { hazardTex, hazardMat, screenTex, screenMat };
  }, [slug]);

  useEffect(() => {
    return () => {
      if (vyomAssets) {
        vyomAssets.geo.dispose();
        vyomAssets.overlayGeo.dispose();
        vyomAssets.barrelGeo.dispose();
        vyomAssets.mat.dispose();
        vyomAssets.overlayMat.dispose();
      }
      if (sparcAssets) {
        sparcAssets.geometries.forEach((g) => g.dispose());
        sparcAssets.pcbTex.dispose();
        sparcAssets.pcbMat.dispose();
      }
      if (opticAssets) {
        opticAssets.heatpipes.forEach((g) => g.dispose());
      }
      if (sakshamAssets) {
        sakshamAssets.hazardTex.dispose();
        sakshamAssets.hazardMat.dispose();
        sakshamAssets.screenTex.dispose();
        sakshamAssets.screenMat.dispose();
      }
    };
  }, [opticAssets, sakshamAssets, sparcAssets, vyomAssets]);

  useFrame(({ clock }, rawDelta) => {
    if (!animated) return;
    const t = clock.getElapsedTime();
    const dt = Math.min(rawDelta, 0.05);

    if (slug === "vyom") {
      if (vyomOverlayRef.current) {
        if (isDocked) {
          // Periodic registration lock: LRO grid oscillates and locks to 0.00px alignment
          const cycle = t % 4.0;
          const offset = cycle < 2.2 ? Math.sin(cycle * Math.PI * 0.45) * 0.018 * (1 - cycle / 2.2) : 0;
          vyomOverlayRef.current.position.x = offset;
          vyomOverlayRef.current.rotation.z = offset * 1.4;
          vyomOverlayRef.current.visible = true;
        } else {
          vyomOverlayRef.current.visible = false;
        }
      }
      if (vyomScanBarRef.current) {
        vyomScanBarRef.current.position.z = isDocked
          ? 0.05 + Math.sin(t * 2.1) * 0.28
          : 0.05 + Math.sin(t * 0.65) * 0.24;
      }
    } else if (slug === "sparc" && sparcAssets) {
      const refs = [pulse0Ref.current, pulse1Ref.current, pulse2Ref.current];
      const baseSpeeds = isDocked ? [0.68, 0.56, 0.62] : [0.22, 0.16, 0.18];
      const offsets = [0.0, 0.36, 0.72];
      for (let i = 0; i < 3; i++) {
        const mesh = refs[i];
        const curve = sparcAssets.curves[i];
        if (mesh && curve) {
          const isRouteFocused = !isDocked ? i === 1 : i === activeQueryIdx;
          const u = (t * baseSpeeds[i] + offsets[i]) % 1;
          curve.getPointAt(u, tmpVecRef.current);
          mesh.position.copy(tmpVecRef.current);
          mesh.scale.setScalar(isDocked ? (isRouteFocused ? 1.45 : 0.85) : i === 1 ? 0.95 : 0.55);
        }
      }
    } else if (slug === "optic") {
      const spin = isDocked ? 11.5 : 3.2;
      if (fan0Ref.current) fan0Ref.current.rotation.y += dt * spin;
      if (fan1Ref.current) fan1Ref.current.rotation.y -= dt * (spin * 0.92);
      if (opticLensRackRef.current) {
        opticLensRackRef.current.position.z = isDocked
          ? -0.28 + Math.sin(t * 2.8) * 0.018
          : -0.28 + Math.sin(t * 0.9) * 0.004;
      }
      if (opticScanBeamRef.current) {
        opticScanBeamRef.current.visible = isDocked;
        opticScanBeamRef.current.position.z = -0.28 + Math.sin(t * 3.4) * 0.048;
      }
    } else if (slug === "sanctuary") {
      const breath = 0.5 + 0.5 * Math.sin(t * (isDocked ? 1.55 : 0.95));
      if (sanctuaryCoreRef.current) {
        sanctuaryCoreRef.current.scale.setScalar(0.92 + breath * 0.24);
      }
      if (sanctuaryHaloRef.current) {
        sanctuaryHaloRef.current.scale.setScalar(0.96 + breath * 0.14);
      }
      if (sanctuaryRing1Ref.current && sanctuaryRing2Ref.current) {
        sanctuaryRing1Ref.current.visible = isDocked;
        sanctuaryRing2Ref.current.visible = isDocked;
        if (isDocked) {
          const w1 = 0.5 + 0.5 * Math.sin(t * 1.55 - 0.7);
          const w2 = 0.5 + 0.5 * Math.sin(t * 1.55 - 1.4);
          sanctuaryRing1Ref.current.scale.setScalar(0.95 + w1 * 0.22);
          sanctuaryRing2Ref.current.scale.setScalar(0.95 + w2 * 0.3);
        }
      }
      if (sanctuarySssRef.current) {
        sanctuarySssRef.current.uniforms.uBreath.value = breath;
      }
    } else if (slug === "saksham") {
      if (sakshamBeaconRef.current) {
        const rate = isDocked ? 5.2 : 1.8;
        const ping = Math.sin(t * rate) > 0.45 ? 1.35 : 0.85;
        sakshamBeaconRef.current.scale.setScalar(ping);
      }
      for (let i = 0; i < 4; i++) {
        const bankLed = sakshamBankRefs.current[i];
        if (!bankLed) continue;
        if (!isDocked) {
          bankLed.scale.setScalar(0.75);
        } else {
          const active = Math.floor(t * 4.5) % 4 === i;
          bankLed.scale.setScalar(active ? 1.45 : 0.85);
        }
      }
    }
  });

  if (slug === "vyom" && vyomAssets) {
    return (
      <group name="artifact-vyom">
        <CartridgeStandardBus slug={slug} materials={materials} isDocked={isDocked} />
        <RoundedBox
          args={[0.296, 0.04, 0.88]}
          radius={0.008}
          smoothness={3}
          position={[0, 0.02, -0.02]}
          castShadow
          receiveShadow
          material={materials.titanium}
        />
        <mesh position={[0, 0.041, 0.04]} receiveShadow material={materials.recessDark}>
          <boxGeometry args={[0.252, 0.005, 0.71]} />
        </mesh>
        <mesh
          geometry={vyomAssets.geo}
          material={vyomAssets.mat}
          position={[0, 0.048, 0.04]}
          rotation={[-Math.PI / 2, 0, 0]}
          castShadow
          receiveShadow
        />
        {/* Secondary NASA LRO Registration Layer (Visibly Aligns on Dock) */}
        <mesh
          ref={vyomOverlayRef}
          geometry={vyomAssets.overlayGeo}
          material={vyomAssets.overlayMat}
          position-y={0.056}
          position-z={0.04}
          rotation-x={-Math.PI / 2}
          rotation-y={0}
          visible={false}
        />
        {/* Subtle Optical Terrain Illumination Scan Bar */}
        <mesh ref={vyomScanBarRef} position-x={0} position-y={0.068} material={materials.sageLed}>
          <boxGeometry args={[0.22, 0.002, 0.004]} />
        </mesh>

        <RoundedBox
          args={[0.278, 0.048, 0.148]}
          radius={0.008}
          smoothness={3}
          position={[0, 0.064, -0.365]}
          castShadow
          receiveShadow
          material={materials.matteCarbon}
        />
        {([-0.065, 0.065] as const).map((ox) => (
          <group key={ox} position={[ox, 0.095, -0.365]}>
            <mesh
              geometry={vyomAssets.barrelGeo}
              rotation={[-Math.PI / 2, 0, 0]}
              castShadow
              material={materials.titaniumLathe}
            />
            <mesh position={[0, 0, -0.029]} rotation={[Math.PI / 2, 0, 0]} material={materials.matteCarbon}>
              <cylinderGeometry args={[0.021, 0.021, 0.012, 20]} />
            </mesh>
            <mesh position={[0, 0, -0.032]} rotation={[Math.PI / 2, 0, 0]} material={materials.copper}>
              <torusGeometry args={[0.024, 0.0022, 10, 24]} />
            </mesh>
            <mesh position={[0, 0, -0.027]} material={materials.coatedLens}>
              <sphereGeometry args={[0.02, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
            </mesh>
          </group>
        ))}
      </group>
    );
  }

  if (slug === "sparc" && sparcAssets) {
    return (
      <group name="artifact-sparc">
        <CartridgeStandardBus slug={slug} materials={materials} isDocked={isDocked} />
        <RoundedBox
          args={[0.276, 0.028, 0.88]}
          radius={0.006}
          smoothness={3}
          position={[0, 0.016, -0.02]}
          castShadow
          receiveShadow
          material={materials.matteCarbon}
        />
        <mesh position={[0, 0.031, -0.02]} rotation={[-Math.PI / 2, 0, 0]} material={sparcAssets.pcbMat}>
          <planeGeometry args={[0.256, 0.84]} />
        </mesh>
        <RoundedBox
          args={[0.115, 0.014, 0.145]}
          radius={0.003}
          smoothness={2}
          position={[0, 0.038, -0.02]}
          castShadow
          material={materials.brushedAluminum}
        />
        {([-0.112, 0.112] as const).map((rx) => (
          <RoundedBox
            key={rx}
            args={[0.016, 0.02, 0.46]}
            radius={0.003}
            smoothness={2}
            position={[rx, 0.042, 0]}
            castShadow
            material={materials.titanium}
          />
        ))}
        <mesh geometry={sparcAssets.geometries[0]} material={materials.sageLed} />
        <mesh geometry={sparcAssets.geometries[1]} material={materials.safetyOrangeLed} />
        <mesh geometry={sparcAssets.geometries[2]} material={materials.amberLed} />
        <mesh ref={pulse0Ref} material={materials.sageLed}>
          <sphereGeometry args={[0.0125, 12, 12]} />
        </mesh>
        <mesh ref={pulse1Ref} material={materials.safetyOrangeLed}>
          <sphereGeometry args={[0.013, 12, 12]} />
        </mesh>
        <mesh ref={pulse2Ref} material={materials.amberLed}>
          <sphereGeometry args={[0.0125, 12, 12]} />
        </mesh>
        <RoundedBox
          args={[0.296, 0.068, 0.78]}
          radius={0.014}
          smoothness={4}
          position={[0, 0.066, -0.02]}
          castShadow
          material={materials.smokedPolycarbonate}
        />
      </group>
    );
  }

  if (slug === "optic" && opticAssets) {
    return (
      <group name="artifact-optic">
        <CartridgeStandardBus slug={slug} materials={materials} isDocked={isDocked} />
        <RoundedBox
          args={[0.304, 0.042, 0.88]}
          radius={0.008}
          smoothness={3}
          position={[0, 0.021, -0.02]}
          castShadow
          receiveShadow
          material={materials.matteCarbon}
        />
        {FIN_OFFSETS.map((fx, idx) => (
          <RoundedBox
            key={fx}
            args={[0.011, 0.062, 0.52]}
            radius={0.0025}
            smoothness={2}
            position={[fx, 0.072, 0.1]}
            castShadow
            receiveShadow
            material={idx % 2 === 0 ? materials.matteCarbon : materials.titanium}
          />
        ))}
        {([
          { ref: fan0Ref, z: -0.03 },
          { ref: fan1Ref, z: 0.24 },
        ] as const).map((fan, fIdx) => (
          <group key={fIdx} position={[0, 0.105, fan.z]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={materials.titaniumLathe}>
              <torusGeometry args={[0.095, 0.007, 10, 32]} />
            </mesh>
            <group ref={fan.ref}>
              <mesh material={materials.titanium}>
                <cylinderGeometry args={[0.024, 0.024, 0.01, 18]} />
              </mesh>
              {FAN_BLADE_ANGLES.map((angle, bIdx) => (
                <group key={bIdx} rotation={[0, angle, 0]}>
                  <mesh position={[0.052, 0, 0]} rotation={[0.42, 0, 0]} material={materials.matteCarbon}>
                    <boxGeometry args={[0.056, 0.003, 0.018]} />
                  </mesh>
                </group>
              ))}
            </group>
          </group>
        ))}
        <mesh geometry={opticAssets.heatpipes[0]} castShadow material={materials.copper} />
        <mesh geometry={opticAssets.heatpipes[1]} castShadow material={materials.copper} />

        {/* Focusing Linear Optical Carriage over Silicon Die */}
        <group ref={opticLensRackRef} position-x={0} position-y={0.05}>
          <RoundedBox
            args={[0.21, 0.018, 0.22]}
            radius={0.004}
            smoothness={3}
            castShadow
            receiveShadow
            material={materials.brushedAluminum}
          />
          <mesh position={[0, 0.01, 0]} material={materials.recessDark}>
            <boxGeometry args={[0.145, 0.004, 0.145]} />
          </mesh>
          <RoundedBox
            args={[0.108, 0.01, 0.108]}
            radius={0.002}
            smoothness={2}
            position={[0, 0.014, 0]}
            material={materials.siliconDie}
          />
        </group>

        {/* Active Tensor Optical Scan Beam */}
        <mesh ref={opticScanBeamRef} position-x={0} position-y={0.072} material={materials.amberLed} visible={false}>
          <boxGeometry args={[0.12, 0.002, 0.005]} />
        </mesh>

        {([-0.08, -0.028, 0.028, 0.08] as const).map((vx) => (
          <RoundedBox
            key={vx}
            args={[0.03, 0.014, 0.032]}
            radius={0.003}
            smoothness={2}
            position={[vx, 0.049, -0.42]}
            castShadow
            material={materials.copper}
          />
        ))}
      </group>
    );
  }

  if (slug === "sanctuary") {
    return (
      <group name="artifact-sanctuary">
        <CartridgeStandardBus slug={slug} materials={materials} isDocked={isDocked} />
        <RoundedBox
          args={[0.284, 0.028, 0.84]}
          radius={0.01}
          smoothness={4}
          position={[0, 0.015, -0.02]}
          castShadow
          receiveShadow
          material={materials.warmCeramic}
        />
        <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} material={materials.recessDark}>
          <ringGeometry args={[0.105, 0.124, 36]} />
        </mesh>
        <mesh ref={sanctuaryCoreRef} position={[0, 0.088, 0]} material={materials.sageLed}>
          <sphereGeometry args={[0.058, 32, 24]} />
        </mesh>
        <mesh position={[0, 0.072, 0]} scale={[1.15, 0.48, 2.42]} castShadow receiveShadow>
          <sphereGeometry args={[0.125, 48, 36]} />
          <shaderMaterial
            ref={sanctuarySssRef}
            vertexShader={SANCTUARY_SSS_VERTEX}
            fragmentShader={SANCTUARY_SSS_FRAGMENT}
            uniforms={sanctuaryUniforms}
            transparent
            depthWrite={false}
          />
        </mesh>
        <mesh ref={sanctuaryHaloRef} position={[0, 0.086, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.sageLed}>
          <torusGeometry args={[0.09, 0.006, 16, 48]} />
        </mesh>
        {/* Activated Concentric Bio-Coherence Expansion Rings */}
        <mesh ref={sanctuaryRing1Ref} position={[0, 0.055, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.sageLed} visible={false}>
          <torusGeometry args={[0.118, 0.0035, 12, 48]} />
        </mesh>
        <mesh ref={sanctuaryRing2Ref} position={[0, 0.04, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.sageLed} visible={false}>
          <torusGeometry args={[0.145, 0.003, 12, 48]} />
        </mesh>
        <mesh position={[0, 0.132, -0.06]} material={materials.titaniumLathe}>
          <cylinderGeometry args={[0.022, 0.024, 0.004, 24]} />
        </mesh>
      </group>
    );
  }

  // SAKSHAM
  return (
    <group name="artifact-saksham">
      <CartridgeStandardBus slug={slug} materials={materials} isDocked={isDocked} />
      <RoundedBox
        args={[0.296, 0.046, 0.88]}
        radius={0.01}
        smoothness={3}
        position={[0, 0.023, -0.02]}
        castShadow
        receiveShadow
        material={materials.matteCarbon}
      />
      {([-0.12, 0.12] as const).map((bx) =>
        ([-0.41, 0.36] as const).map((bz) => (
          <RoundedBox
            key={`${bx}-${bz}`}
            args={[0.06, 0.056, 0.092]}
            radius={0.012}
            smoothness={3}
            position={[bx, 0.027, bz]}
            castShadow
            material={materials.rubberMatte}
          />
        ))
      )}
      <RoundedBox
        args={[0.246, 0.064, 0.68]}
        radius={0.012}
        smoothness={3}
        position={[0, 0.066, 0.01]}
        castShadow
        receiveShadow
        material={materials.safetyOrange}
      />
      {sakshamAssets && (
        <group position={[0, 0.098, -0.1]}>
          <RoundedBox args={[0.205, 0.008, 0.138]} radius={0.003} smoothness={2} material={materials.matteCarbon} />
          <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]} material={sakshamAssets.screenMat}>
            <planeGeometry args={[0.184, 0.116]} />
          </mesh>
        </group>
      )}
      {sakshamAssets && (
        <mesh position={[0, 0.099, 0.2]} material={sakshamAssets.hazardMat}>
          <boxGeometry args={[0.214, 0.007, 0.165]} />
        </mesh>
      )}
      <RoundedBox args={[0.024, 0.022, 0.7]} radius={0.005} smoothness={2} position={[-0.12, 0.102, 0.01]} castShadow material={materials.matteCarbon} />
      <RoundedBox args={[0.024, 0.022, 0.7]} radius={0.005} smoothness={2} position={[0.12, 0.102, 0.01]} castShadow material={materials.matteCarbon} />
      {([-0.22, 0.08] as const).map((rz) => (
        <mesh key={rz} position={[0, 0.106, rz]} rotation={[0, 0, Math.PI / 2]} castShadow material={materials.titanium}>
          <cylinderGeometry args={[0.007, 0.007, 0.235, 14]} />
        </mesh>
      ))}
      {([0.04, 0.09] as const).map((kx) => (
        <group key={kx} position={[kx, 0.106, -0.35]}>
          <mesh castShadow material={materials.titaniumLathe}>
            <cylinderGeometry args={[0.017, 0.019, 0.018, 22]} />
          </mesh>
          <mesh position={[0, 0.01, -0.008]} material={materials.safetyOrangeLed}>
            <boxGeometry args={[0.004, 0.003, 0.012]} />
          </mesh>
        </group>
      ))}
      <group position={[-0.082, 0.11, -0.365]}>
        <mesh castShadow material={materials.titaniumLathe}>
          <cylinderGeometry args={[0.011, 0.016, 0.11, 18]} />
        </mesh>
        <mesh position={[0, 0.056, 0]} material={materials.safetyOrangeLed}>
          <sphereGeometry args={[0.013, 14, 14]} />
        </mesh>
      </group>
      {/* Multi-Band Communication Transceiver Array (Activates on Dock) */}
      {([-0.06, -0.02, 0.02, 0.06] as const).map((lx, idx) => (
        <mesh
          key={lx}
          ref={(el) => {
            sakshamBankRefs.current[idx] = el;
          }}
          position={[lx, 0.103, -0.23]}
          material={idx % 2 === 0 ? materials.sageLed : materials.amberLed}
        >
          <sphereGeometry args={[0.009, 12, 12]} />
        </mesh>
      ))}
      <mesh ref={sakshamBeaconRef} position={[0.088, 0.103, -0.23]} material={materials.safetyOrangeLed}>
        <sphereGeometry args={[0.011, 14, 14]} />
      </mesh>
    </group>
  );
}
