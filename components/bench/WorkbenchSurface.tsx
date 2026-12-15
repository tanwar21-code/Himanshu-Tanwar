"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import {
  type MutableRefObject,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import * as THREE from "three";
import type { BenchMaterialSet } from "@/components/bench/materials";
import {
  BENCH_STATIONS,
  type BenchQualityTier,
  type BenchStationId,
  KEYBOARD_STATION_ORDER,
} from "@/components/bench/stations";
import type { Project } from "@/data/projects";

const SCREW_POSITIONS: readonly [number, number, number][] = [
  // Station A: Lightbox frame corners
  [-7.62, 0.045, -1.16],
  [-4.78, 0.045, -1.16],
  [-7.62, 0.045, 0.76],
  [-4.78, 0.045, 0.76],
  // Station B: Module tray corners
  [-2.86, 0.052, -0.78],
  [-0.58, 0.052, -0.78],
  [-2.86, 0.052, 0.84],
  [-0.58, 0.052, 0.84],
  // Station C: Dock bay cradle corners (centered at x = +0.28)
  [-0.25, 0.05, -0.82],
  [0.81, 0.05, -0.82],
  [-0.25, 0.05, 0.34],
  [0.81, 0.05, 0.34],
  // Station D: Spec plate & Teardown module corners
  [1.24, 0.04, -0.96],
  [4.36, 0.04, -0.96],
  [1.24, 0.04, 0.76],
  [4.36, 0.04, 0.76],
  // Station E: Contact terminal plate corners
  [6.16, 0.044, -0.82],
  [8.24, 0.044, -0.82],
  [6.16, 0.044, 0.62],
  [8.24, 0.044, 0.62],
];

const TICK_COUNT = 73; // -9.0m to +9.0m every 0.25 units

const SLAB_SEAM_XS = [-3.88, -0.44, 1.08, 5.12] as const;

const REAR_WALL_DROPS = [-5.2, -3.1, -0.5, 1.45, 4.2, 6.0] as const;

const BENCH_STATION_TAGS = [
  { x: -6.2, label: "STA-01 // LIGHTBOX" },
  { x: -1.72, label: "STA-02 // MODULES" },
  { x: 0.28, label: "STA-03 // COMPUTE DOCK" },
  { x: 2.8, label: "STA-04 // TEARDOWN & SPEC" },
  { x: 7.2, label: "STA-05 // ACCESS PASS" },
] as const;

function drawWorkbenchMarkingsCanvas(canvas: HTMLCanvasElement): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.clearRect(0, 0, w, h);

  // Bake soft occlusion under the fixed feet into the existing deck decal.
  // Canvas x/y correspond to world x/z on the 22.4 by 2.75 plane.
  ctx.save();
  ctx.scale(w / 22.4, h / 2.75);
  ctx.translate(11.2, 1.375);
  ctx.fillStyle = "#28251f";
  for (const [x, z, width, depth] of [
    [-6.2, -0.2, 3.14, 2.18], [-1.72, 0.03, 2.48, 1.8],
    [0.28, -0.24, 1.28, 1.38], [2.8, -0.1, 3.26, 1.94], [7.2, -0.1, 2.56, 1.72],
  ]) {
    ctx.shadowColor = "rgba(25, 20, 15, 0.62)";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 3;
    ctx.fillRect(x - width / 2 + 0.008, z - depth / 2 + 0.008, width - 0.016, depth - 0.016);
  }
  ctx.restore();

  // Faint metric coordinate grid rules across front & rear work zones
  ctx.strokeStyle = "rgba(42, 42, 40, 0.075)";
  ctx.lineWidth = 1.5;
  for (let gx = 48; gx < w; gx += 64) {
    ctx.beginPath();
    ctx.moveTo(gx, 36);
    ctx.lineTo(gx, h - 36);
    ctx.stroke();
  }
  for (let gy = 48; gy < h; gy += 64) {
    ctx.beginPath();
    ctx.moveTo(36, gy);
    ctx.lineTo(w - 36, gy);
    ctx.stroke();
  }

  // Alignment '+' fiducial crosshairs
  ctx.strokeStyle = "rgba(42, 42, 40, 0.22)";
  ctx.lineWidth = 2;
  for (let gx = 176; gx < w - 120; gx += 256) {
    for (const gy of [112, 412]) {
      ctx.beginPath();
      ctx.moveTo(gx - 10, gy);
      ctx.lineTo(gx + 10, gy);
      ctx.moveTo(gx, gy - 10);
      ctx.lineTo(gx, gy + 10);
      ctx.stroke();
    }
  }

  // Calibration & ESD Warning micro-stamps silkscreened onto tabletop apron
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.font = '700 18px "JetBrains Mono", ui-monospace, monospace';

  const stamps = [
    { x: 240, y: 446, text: "ESD SAFE WORKSURFACE · 10^6–10^9 OHM", warn: false },
    { x: 960, y: 446, text: "CAL-BENCH // REV 4.2 · TOL +/- 0.02MM", warn: false },
    { x: 1620, y: 446, text: "WARNING: CLASS-1 OPTIC & BUS VOLTAGE TEST BED", warn: true },
    { x: 2440, y: 446, text: "STATIC-DISSIPATIVE CERAMIC LAMINATE", warn: false },
    { x: 3260, y: 446, text: "RF ACCESS GATEWAY · 13.56 MHz SHIELDED ZONE", warn: false },
  ];

  for (const s of stamps) {
    if (s.warn) {
      ctx.fillStyle = "rgba(255, 77, 0, 0.72)";
      ctx.fillRect(s.x - 18, s.y - 7, 10, 14);
    }
    ctx.fillStyle = s.warn ? "rgba(180, 56, 12, 0.72)" : "rgba(42, 42, 40, 0.42)";
    ctx.fillText(s.text, s.x, s.y);
  }
}

function drawBenchStationTagCanvas(canvas: HTMLCanvasElement, label: string): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.fillStyle = "#191C1D";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "#4A4E52";
  ctx.lineWidth = 3;
  ctx.strokeRect(3, 3, canvas.width - 6, canvas.height - 6);
  ctx.fillStyle = "#EF632F";
  ctx.fillRect(14, 14, 8, canvas.height - 28);
  ctx.fillStyle = "#E5E3DA";
  ctx.font = '700 28px "JetBrains Mono", ui-monospace, monospace';
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 36, canvas.height / 2 + 1);
}

function BenchStationTag({
  x,
  label,
  materials,
}: {
  x: number;
  label: string;
  materials: BenchMaterialSet;
}): ReactNode {
  const matRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const texRef = useRef<THREE.CanvasTexture | null>(null);

  useEffect(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 76;
    drawBenchStationTagCanvas(canvas, label);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    texRef.current = tex;

    if (matRef.current) {
      matRef.current.map = tex;
      matRef.current.needsUpdate = true;
    }

    return () => {
      tex.dispose();
      texRef.current = null;
    };
  }, [label]);

  return (
    <group position={[x, 0.005, 1.0]}>
      <RoundedBox
        args={[0.56, 0.008, 0.092]}
        radius={0.003}
        smoothness={2}
        material={materials.matteCarbon}
      />
      <mesh position={[0, 0.0046, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.52, 0.078]} />
        <meshStandardMaterial ref={matRef} roughness={0.45} metalness={0.25} />
      </mesh>
    </group>
  );
}

type CableSpec = {
  id: string;
  points: readonly [number, number, number][];
  connectors: readonly { pos: [number, number, number]; rotY: number }[];
};

const INTERCONNECT_CABLES: readonly CableSpec[] = [
  {
    // Lightbox -> Module Tray telemetry trunk
    id: "cable-a-b",
    points: [
      [-4.63, 0.022, -0.58],
      [-4.4, 0.012, -0.68],
      [-3.82, 0.012, -0.82],
      [-3.25, 0.012, -0.72],
      [-2.96, 0.024, -0.52],
    ],
    connectors: [
      { pos: [-4.63, 0.022, -0.58], rotY: Math.PI * 0.5 },
      { pos: [-2.96, 0.024, -0.52], rotY: Math.PI * 0.5 },
    ],
  },
  {
    // Module Tray -> Dock Cradle patch cord
    id: "cable-b-c",
    points: [
      [-0.48, 0.025, -0.52],
      [-0.41, 0.012, -0.62],
      [-0.35, 0.025, -0.54],
    ],
    connectors: [
      { pos: [-0.48, 0.025, -0.52], rotY: Math.PI * 0.5 },
      { pos: [-0.35, 0.025, -0.54], rotY: Math.PI * 0.5 },
    ],
  },
  {
    // Dock Cradle -> Spec Bed telemetry trunk
    id: "cable-c-d",
    points: [
      [0.91, 0.024, -0.56],
      [1.01, 0.012, -0.68],
      [1.1, 0.012, -0.68],
      [1.15, 0.022, -0.62],
    ],
    connectors: [
      { pos: [0.91, 0.024, -0.56], rotY: Math.PI * 0.5 },
      { pos: [1.15, 0.022, -0.62], rotY: Math.PI * 0.5 },
    ],
  },
  {
    // Spec Bed -> Contact Terminal bus lead
    id: "cable-d-e",
    points: [
      [4.45, 0.022, -0.62],
      [4.78, 0.012, -0.82],
      [5.38, 0.012, -0.86],
      [5.92, 0.022, -0.58],
    ],
    connectors: [
      { pos: [4.45, 0.022, -0.62], rotY: Math.PI * 0.5 },
      { pos: [5.92, 0.022, -0.58], rotY: Math.PI * 0.5 },
    ],
  },
];

function createInterconnectTubeGeometries(): THREE.TubeGeometry[] {
  return INTERCONNECT_CABLES.map((spec) => {
    const curve = new THREE.CatmullRomCurve3(
      spec.points.map(([x, y, z]) => new THREE.Vector3(x, y, z))
    );
    return new THREE.TubeGeometry(curve, 32, 0.012, 12, false);
  });
}

const CONTROLLER_KEY_SPECS: ReadonlyArray<{
  id: BenchStationId;
  code: string;
  defaultLabel: string;
  x: number;
}> = [
  { id: "lightbox", code: "A", defaultLabel: "LIGHTBOX", x: -0.72 },
  { id: "tray", code: "B", defaultLabel: "MODULES", x: -0.36 },
  { id: "dock", code: "C", defaultLabel: "DOCK BAY", x: 0 },
  { id: "spec", code: "D", defaultLabel: "SPEC", x: 0.36 },
  { id: "contact", code: "E", defaultLabel: "ACCESS", x: 0.72 },
];

function drawControllerStatusCanvas(
  canvas: HTMLCanvasElement,
  side: "left" | "right",
  targetStation: BenchStationId,
  dockedSlug: Project["slug"] | null,
  cameraInFlight: boolean
): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = "#191C1D";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "rgba(165, 166, 160, 0.35)";
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  if (side === "left") {
    const cx = 56;
    const cy = h / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.fillStyle = cameraInFlight ? "#E8BA65" : "#9EDBC4";
    ctx.fill();
    ctx.strokeStyle = cameraInFlight
      ? "rgba(232, 186, 101, 0.45)"
      : "rgba(158, 219, 196, 0.5)";
    ctx.lineWidth = 6;
    ctx.stroke();

    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillStyle = cameraInFlight ? "#E8BA65" : "#E5E3DA";
    ctx.font = '700 32px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(cameraInFlight ? "IN FLIGHT" : "LOCKED", 96, cy - 16);

    ctx.fillStyle = "#A5A6A0";
    ctx.font = '600 22px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(
      dockedSlug ? `BAY C: ${dockedSlug.toUpperCase()}` : "RAIL GANTRY SYNC",
      96,
      cy + 20
    );
  } else {
    const active = BENCH_STATIONS[targetStation];
    ctx.textBaseline = "middle";
    ctx.textAlign = "right";
    ctx.fillStyle = "#EF632F";
    ctx.font = '700 32px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(active.code, w - 28, h / 2 - 16);

    ctx.fillStyle = "#E5E3DA";
    ctx.font = '600 22px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText(`X ${active.benchX.toFixed(2)}m · A–E`, w - 28, h / 2 + 20);
  }
}

function drawControllerKeyCapCanvas(
  canvas: HTMLCanvasElement,
  code: string,
  label: string,
  isSelected: boolean,
  isHovered: boolean,
  isDockLoaded: boolean
): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // Machined aluminum/graphite tactile keycap contrast
  const bg = isSelected
    ? "#191C1D"
    : isHovered
      ? "#303336"
      : "#E5E3DA";
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = isSelected
    ? "#EF632F"
    : isHovered
      ? "#EF632F"
      : isDockLoaded
        ? "#9EDBC4"
        : "#777B78";
  ctx.lineWidth = isSelected || isHovered ? 6 : 3;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  // Key badge pill
  ctx.fillStyle = isSelected
    ? "#EF632F"
    : isDockLoaded
      ? "#9EDBC4"
      : isHovered
        ? "#EF632F"
        : "#191C1D";
  ctx.beginPath();
  ctx.roundRect(18, 26, 62, h - 52, 8);
  ctx.fill();

  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  ctx.fillStyle = isSelected || isHovered ? "#191C1D" : isDockLoaded ? "#191C1D" : "#E5E3DA";
  ctx.font = '700 40px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(code, 49, h / 2 + 2);

  // Primary station label
  ctx.textAlign = "left";
  ctx.fillStyle = isSelected || isHovered ? "#E5E3DA" : "#191C1D";
  ctx.font = '700 34px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(label, 98, h / 2 + 2);
}

/**
 * High-Detail Chamfered CNC Workbench Surface:
 * - Mineral alabaster studio deck with chamfered aluminum apron & millimeter ticks
 * - Integrated 3D Vernier Drafting Scale Bar carrying interactive station navigation
 * - Chamfered RoundedBox CNC station plinths, braided GX16 cables & titanium fasteners
 */
export function WorkbenchSurface({
  materials,
  targetStation,
  dockedSlug,
  qualityTier,
  pointerRef,
  hoveredScaleStation,
  cameraInFlight,
  onScaleHover,
}: {
  materials: BenchMaterialSet;
  targetStation: BenchStationId;
  dockedSlug: Project["slug"] | null;
  qualityTier: BenchQualityTier;
  pointerRef: MutableRefObject<{ x: number; y: number }>;
  hoveredScaleStation: BenchStationId | null;
  cameraInFlight: boolean;
  onScaleHover: (station: BenchStationId | null) => void;
}): ReactNode {
  const screwCollarsRef = useRef<THREE.InstancedMesh>(null);
  const screwHeadsRef = useRef<THREE.InstancedMesh>(null);
  const screwSocketBoresRef = useRef<THREE.InstancedMesh>(null);
  const ticksRef = useRef<THREE.InstancedMesh>(null);
  const scaleCarriageRef = useRef<THREE.Group>(null);
  const keyGroupRefs = useRef<Array<THREE.Group | null>>([
    null,
    null,
    null,
    null,
    null,
  ]);
  const keyCapMatRefs = useRef<Array<THREE.MeshStandardMaterial | null>>([
    null,
    null,
    null,
    null,
    null,
  ]);
  const keyCapCanvasRefs = useRef<Array<HTMLCanvasElement | null>>([
    null,
    null,
    null,
    null,
    null,
  ]);
  const keyCapTexRefs = useRef<Array<THREE.CanvasTexture | null>>([
    null,
    null,
    null,
    null,
    null,
  ]);
  const leftDispMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const leftDispCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const leftDispTexRef = useRef<THREE.CanvasTexture | null>(null);
  const rightDispMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const rightDispCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rightDispTexRef = useRef<THREE.CanvasTexture | null>(null);
  const progressNeedleRef = useRef<THREE.Mesh>(null);
  const scaleHitRef = useRef<THREE.Mesh>(null);
  const deckMarkMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const deckMarkTexRef = useRef<THREE.CanvasTexture | null>(null);
  const raycaster = useRef(new THREE.Raycaster());
  const ndcVec = useRef(new THREE.Vector2());
  const lastScaleHoverRef = useRef<BenchStationId | null>(null);
  const railAnchorXs = useMemo(
    () => [-10.8, -5.2, 0.28, 5.2, 10.8] as const,
    []
  );

  const trayPocketOffsets = useMemo(
    () => [-0.88, -0.44, 0, 0.44, 0.88] as const,
    []
  );

  const stationDatumXs = useMemo(
    () => [
      BENCH_STATIONS.lightbox.benchX,
      BENCH_STATIONS.tray.benchX,
      BENCH_STATIONS.spec.benchX,
      BENCH_STATIONS.contact.benchX,
    ],
    []
  );

  const cableGeometries = useMemo(() => createInterconnectTubeGeometries(), []);

  useEffect(() => {
    return () => {
      cableGeometries.forEach((g) => g.dispose());
    };
  }, [cableGeometries]);

  useEffect(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 4096;
    canvas.height = 512;
    drawWorkbenchMarkingsCanvas(canvas);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    deckMarkTexRef.current = tex;

    if (deckMarkMatRef.current) {
      deckMarkMatRef.current.map = tex;
      deckMarkMatRef.current.needsUpdate = true;
    }

    return () => {
      tex.dispose();
      deckMarkTexRef.current = null;
    };
  }, []);

  useEffect(() => {
    const disposables: THREE.CanvasTexture[] = [];

    const makePanel = (side: "left" | "right") => {
      const c = document.createElement("canvas");
      c.width = 512;
      c.height = 160;
      drawControllerStatusCanvas(c, side, "lightbox", null, false);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.minFilter = THREE.LinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.anisotropy = 4;
      t.needsUpdate = true;
      disposables.push(t);
      return { c, t };
    };

    const left = makePanel("left");
    leftDispCanvasRef.current = left.c;
    leftDispTexRef.current = left.t;
    if (leftDispMatRef.current) {
      leftDispMatRef.current.map = left.t;
      leftDispMatRef.current.needsUpdate = true;
    }

    const right = makePanel("right");
    rightDispCanvasRef.current = right.c;
    rightDispTexRef.current = right.t;
    if (rightDispMatRef.current) {
      rightDispMatRef.current.map = right.t;
      rightDispMatRef.current.needsUpdate = true;
    }

    CONTROLLER_KEY_SPECS.forEach((spec, idx) => {
      const c = document.createElement("canvas");
      c.width = 384;
      c.height = 128;
      drawControllerKeyCapCanvas(
        c,
        spec.code,
        spec.defaultLabel,
        spec.id === "lightbox",
        false,
        false
      );
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.minFilter = THREE.LinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.anisotropy = 4;
      t.needsUpdate = true;
      disposables.push(t);
      keyCapCanvasRefs.current[idx] = c;
      keyCapTexRefs.current[idx] = t;
      const mat = keyCapMatRefs.current[idx];
      if (mat) {
        mat.map = t;
        mat.needsUpdate = true;
      }
    });

    return () => {
      disposables.forEach((t) => t.dispose());
      leftDispCanvasRef.current = null;
      leftDispTexRef.current = null;
      rightDispCanvasRef.current = null;
      rightDispTexRef.current = null;
      keyCapCanvasRefs.current = [null, null, null, null, null];
      keyCapTexRefs.current = [null, null, null, null, null];
    };
  }, []);

  useEffect(() => {
    if (leftDispCanvasRef.current && leftDispTexRef.current) {
      drawControllerStatusCanvas(
        leftDispCanvasRef.current,
        "left",
        targetStation,
        dockedSlug,
        cameraInFlight
      );
      leftDispTexRef.current.needsUpdate = true;
    }
    if (rightDispCanvasRef.current && rightDispTexRef.current) {
      drawControllerStatusCanvas(
        rightDispCanvasRef.current,
        "right",
        targetStation,
        dockedSlug,
        cameraInFlight
      );
      rightDispTexRef.current.needsUpdate = true;
    }

    CONTROLLER_KEY_SPECS.forEach((spec, idx) => {
      const c = keyCapCanvasRefs.current[idx];
      const t = keyCapTexRefs.current[idx];
      if (!c || !t) return;
      const isSelected = targetStation === spec.id;
      const isHovered = hoveredScaleStation === spec.id;
      const isDockLoaded = spec.id === "dock" && dockedSlug !== null;
      const label =
        spec.id === "dock" && dockedSlug
          ? dockedSlug.toUpperCase()
          : spec.defaultLabel;
      drawControllerKeyCapCanvas(c, spec.code, label, isSelected, isHovered, isDockLoaded);
      t.needsUpdate = true;
    });
  }, [cameraInFlight, dockedSlug, hoveredScaleStation, targetStation]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (scaleCarriageRef.current) {
      scaleCarriageRef.current.position.x = state.camera.position.x;
    }

    if (progressNeedleRef.current) {
      const minX = BENCH_STATIONS.lightbox.benchX;
      const maxX = BENCH_STATIONS.contact.benchX;
      const tNorm = THREE.MathUtils.clamp(
        (state.camera.position.x - minX) / (maxX - minX),
        0,
        1
      );
      progressNeedleRef.current.position.x = THREE.MathUtils.lerp(-1.24, 1.24, tNorm);
    }

    // Physical key travel depression (-4.5mm pressed, +1.2mm hover)
    CONTROLLER_KEY_SPECS.forEach((spec, idx) => {
      const grp = keyGroupRefs.current[idx];
      if (!grp) return;
      const isSelected = targetStation === spec.id;
      const isHovered = hoveredScaleStation === spec.id;
      const goalY = isSelected ? 0.0085 : isHovered ? 0.0142 : 0.013;
      grp.position.y = THREE.MathUtils.damp(grp.position.y, goalY, 16, dt);
    });

    if (qualityTier === "reduced-motion" || !scaleHitRef.current) {
      if (lastScaleHoverRef.current !== null) {
        lastScaleHoverRef.current = null;
        onScaleHover(null);
      }
      return;
    }

    ndcVec.current.set(pointerRef.current.x, pointerRef.current.y);
    raycaster.current.setFromCamera(ndcVec.current, state.camera);
    const hits = raycaster.current.intersectObject(scaleHitRef.current, false);
    let nextHover: BenchStationId | null = null;
    if (hits.length > 0 && hits[0].uv) {
      const keyIdx = Math.min(4, Math.max(0, Math.floor(hits[0].uv.x * 5)));
      nextHover = KEYBOARD_STATION_ORDER[keyIdx] ?? null;
    }

    if (nextHover !== lastScaleHoverRef.current) {
      lastScaleHoverRef.current = nextHover;
      onScaleHover(nextHover);
    }
  });

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D();

    if (scaleCarriageRef.current && !scaleCarriageRef.current.userData.init) {
      scaleCarriageRef.current.position.set(
        BENCH_STATIONS[targetStation].cameraPosition[0],
        0.036,
        1.22
      );
      scaleCarriageRef.current.userData.init = true;
    }

    CONTROLLER_KEY_SPECS.forEach((spec, idx) => {
      const grp = keyGroupRefs.current[idx];
      if (grp && !grp.userData.init) {
        grp.position.set(spec.x, spec.id === targetStation ? 0.0085 : 0.013, -0.01);
        grp.userData.init = true;
      }
    });

    if (progressNeedleRef.current && !progressNeedleRef.current.userData.init) {
      progressNeedleRef.current.position.set(-1.24, 0.012, 0.072);
      progressNeedleRef.current.userData.init = true;
    }

    if (screwCollarsRef.current && screwHeadsRef.current) {
      SCREW_POSITIONS.forEach(([x, y, z], idx) => {
        dummy.position.set(x, y - 0.002, z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        screwCollarsRef.current!.setMatrixAt(idx, dummy.matrix);

        dummy.position.set(x, y + 0.002, z);
        dummy.rotation.set(0, (idx * 0.73) % Math.PI, 0);
        dummy.updateMatrix();
        screwHeadsRef.current!.setMatrixAt(idx, dummy.matrix);

        if (screwSocketBoresRef.current) {
          dummy.position.set(x, y + 0.0054, z);
          dummy.rotation.set(0, (idx * 0.73) % Math.PI, 0);
          dummy.updateMatrix();
          screwSocketBoresRef.current.setMatrixAt(idx, dummy.matrix);
        }
      });
      screwCollarsRef.current.instanceMatrix.needsUpdate = true;
      screwHeadsRef.current.instanceMatrix.needsUpdate = true;
      if (screwSocketBoresRef.current) {
        screwSocketBoresRef.current.instanceMatrix.needsUpdate = true;
      }
    }

    if (ticksRef.current) {
      for (let i = 0; i < TICK_COUNT; i++) {
        const x = -9 + i * 0.25;
        const isMajor = i % 4 === 0;
        dummy.position.set(x, 0.009, 1.24);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(isMajor ? 1.55 : 0.85, 1, isMajor ? 1.85 : 1.0);
        dummy.updateMatrix();
        ticksRef.current.setMatrixAt(i, dummy.matrix);
      }
      ticksRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [targetStation]);

  return (
    <group name="silicon-bench-surface">
      {/* Main Continuous Warm Alabaster Bench Slab */}
      <mesh
        position={[0, -0.11, 0]}
        receiveShadow
        material={materials.alabaster}
      >
        <boxGeometry args={[22.8, 0.22, 5.6]} />
      </mesh>

      {/* Worksurface Calibration Grid, Subtle Wear Patina & Warning Stencils */}
      <mesh position={[0, 0.0012, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[22.4, 2.75]} />
        <meshStandardMaterial
          ref={deckMarkMatRef}
          transparent
          depthWrite={false}
          roughness={0.86}
          metalness={0.02}
        />
      </mesh>

      {/* Precision Modular Bench Slab Expansion Seams Between Stations */}
      {SLAB_SEAM_XS.map((sx) => (
        <group key={sx} position={[sx, 0.002, 0]}>
          <mesh material={materials.recessDark}>
            <boxGeometry args={[0.02, 0.003, 5.5]} />
          </mesh>
          <mesh position={[-0.015, 0.0005, 0]} material={materials.matteCarbon}>
            <boxGeometry args={[0.006, 0.002, 5.5]} />
          </mesh>
          <mesh position={[0.015, 0.0005, 0]} material={materials.matteCarbon}>
            <boxGeometry args={[0.006, 0.002, 5.5]} />
          </mesh>
        </group>
      ))}

      {/* Engraved Recessed Benchtop Station Tags Ahead of Each Bay */}
      {BENCH_STATION_TAGS.map((tag) => (
        <BenchStationTag
          key={tag.label}
          x={tag.x}
          label={tag.label}
          materials={materials}
        />
      ))}

      {/* Rear Benchtop Cable Management Clips (Molded Polymer) + Trunk Drops to Wall Power Sockets */}
      {REAR_WALL_DROPS.map((rx) => (
        <group key={rx} position={[rx, 0.012, -1.96]}>
          {/* Molded Matte Polymer Dual Cable Hold-Down Clamp */}
          <RoundedBox
            args={[0.12, 0.02, 0.08]}
            radius={0.004}
            smoothness={2}
            position={[0, 0.002, 0.56]}
            castShadow
            material={materials.mattePolymer}
          />
          <mesh position={[0, 0, 0.78]} material={materials.titaniumLathe}>
            <cylinderGeometry args={[0.046, 0.05, 0.024, 24]} />
          </mesh>
          <mesh position={[0, 0.014, 0.78]} material={materials.recessDark}>
            <cylinderGeometry args={[0.031, 0.031, 0.008, 24]} />
          </mesh>
          {/* Power/Bus Conduit Link Entering Rear Wall Dado Channel */}
          <mesh position={[0, 0.002, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.braidedCable}>
            <cylinderGeometry args={[0.013, 0.013, 1.56, 12]} />
          </mesh>
        </group>
      ))}

      {/* Chamfered Bead-Blasted Aluminum Front Calibration Apron */}
      <RoundedBox
        args={[21.6, 0.014, 0.24]}
        radius={0.005}
        smoothness={3}
        position={[0, 0.003, 1.22]}
        receiveShadow
        castShadow
        material={materials.beadAluminum}
      />

      {/* Milled Calibration Groove Line */}
      <mesh position={[0, 0.004, 1.08]} material={materials.recessDark}>
        <boxGeometry args={[21.4, 0.004, 0.012]} />
      </mesh>

      {/* Twin Continuous Brushed Steel Linear Camera-Sync Guide Shafts */}
      {([1.13, 1.31] as const).map((rz) => (
        <mesh
          key={rz}
          position={[0, 0.015, rz]}
          rotation={[0, 0, Math.PI / 2]}
          castShadow
          material={materials.titaniumLathe}
        >
          <cylinderGeometry args={[0.0085, 0.0085, 21.4, 14]} />
        </mesh>
      ))}

      {/* Molded Polymer Linear Shaft Stanchion Mounts */}
      {railAnchorXs.map((ax) => (
        <RoundedBox
          key={ax}
          args={[0.06, 0.026, 0.24]}
          radius={0.004}
          smoothness={2}
          position={[ax, 0.013, 1.22]}
          castShadow
          material={materials.mattePolymer}
        />
      ))}

      {/* Instanced Millimeter Graduation Ticks */}
      <instancedMesh
        ref={ticksRef}
        args={[undefined, undefined, TICK_COUNT]}
        material={materials.recessDark}
      >
        <boxGeometry args={[0.008, 0.003, 0.036]} />
      </instancedMesh>

      {/* Signal-Orange Station Zero-Datum Index Markers */}
      {stationDatumXs.map((x) => (
        <mesh
          key={x}
          position={[x, 0.01, 1.18]}
          material={materials.safetyOrangeLed}
        >
          <boxGeometry args={[0.064, 0.004, 0.038]} />
        </mesh>
      ))}

      {/* Physical 5-Key Tactile Station Controller Riding Along Front Linear Shafts */}
      <group
        ref={scaleCarriageRef}
        rotation={[0.3, 0, 0]}
      >
        {/* Chamfered Bead-Aluminum Outer Housing */}
        <RoundedBox
          args={[2.96, 0.018, 0.22]}
          radius={0.005}
          smoothness={3}
          castShadow
          receiveShadow
          material={materials.beadAluminum}
        />

        {/* Recessed Carbon-Twill Key Deck Cavity */}
        <RoundedBox
          args={[2.86, 0.016, 0.195]}
          radius={0.004}
          smoothness={2}
          position={[0, 0.003, 0]}
          receiveShadow
          material={materials.matteCarbon}
        />

        {/* Left Status Telemetry Mini-Screen */}
        <mesh position={[-1.16, 0.0125, -0.012]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.44, 0.125]} />
          <meshStandardMaterial
            ref={leftDispMatRef}
            roughness={0.34}
            metalness={0.18}
            envMapIntensity={0.36}
          />
        </mesh>

        {/* Right Station Datum Mini-Screen */}
        <mesh position={[1.16, 0.0125, -0.012]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.44, 0.125]} />
          <meshStandardMaterial
            ref={rightDispMatRef}
            roughness={0.34}
            metalness={0.18}
            envMapIntensity={0.36}
          />
        </mesh>

        {/* Five Physical Depressing 3D Keycaps (A..E, including explicit C · DOCK BAY) */}
        {CONTROLLER_KEY_SPECS.map((spec, idx) => {
          const isSelected = targetStation === spec.id;
          const isDockLoaded = spec.id === "dock" && dockedSlug !== null;
          return (
            <group
              key={spec.id}
              ref={(el) => {
                keyGroupRefs.current[idx] = el;
              }}
            >
              <RoundedBox
                args={[0.32, 0.014, 0.112]}
                radius={0.004}
                smoothness={2}
                castShadow
                material={materials.mattePolymer}
              />
              <mesh position={[0, 0.0076, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <planeGeometry args={[0.298, 0.098]} />
                <meshStandardMaterial
                  ref={(el) => {
                    keyCapMatRefs.current[idx] = el;
                  }}
                  roughness={0.38}
                  metalness={0.22}
                  envMapIntensity={0.42}
                />
              </mesh>
              <mesh
                position={[0, 0.008, 0.048]}
                material={
                  isSelected
                    ? materials.safetyOrangeLed
                    : isDockLoaded
                      ? materials.sageLed
                      : materials.recessDark
                }
              >
                <boxGeometry args={[0.24, 0.003, 0.009]} />
              </mesh>
            </group>
          );
        })}

        {/* Invisible 5-Key Raycast Hit Plane for Crisp Pointer Hover/Click */}
        <mesh
          ref={scaleHitRef}
          position={[0, 0.022, -0.01]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[1.76, 0.128]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>

        {/* Continuous Camera-Position Rail Progress Track & Gliding Signal Needle */}
        <mesh position={[0, 0.0112, 0.072]} material={materials.recessDark}>
          <boxGeometry args={[2.56, 0.004, 0.016]} />
        </mesh>
        <mesh
          ref={progressNeedleRef}
          material={cameraInFlight ? materials.amberLed : materials.safetyOrangeLed}
        >
          <boxGeometry args={[0.09, 0.007, 0.024]} />
        </mesh>

        {/* Machined Titanium Carriage Lock Thumbscrews */}
        {([-1.44, 1.44] as const).map((kx) => (
          <mesh
            key={kx}
            position={[kx, 0.012, 0]}
            castShadow
            material={materials.titaniumLathe}
          >
            <cylinderGeometry args={[0.016, 0.018, 0.016, 18]} />
          </mesh>
        ))}
      </group>

      {/* =====================================================================
          STATION A BASE (LIGHTBOX CHASSIS)
          ===================================================================== */}
      <group position={[-6.2, 0, -0.2]}>
        <RoundedBox
          args={[3.14, 0.044, 2.18]}
          radius={0.014}
          smoothness={4}
          position={[0, 0.022, 0]}
          castShadow
          receiveShadow
          material={materials.beadAluminum}
        />
        <RoundedBox
          args={[2.84, 0.01, 1.88]}
          radius={0.004}
          smoothness={3}
          position={[0, 0.043, 0]}
          receiveShadow
          material={materials.warmCeramic}
        />
        <RoundedBox
          args={[2.88, 0.024, 0.048]}
          radius={0.006}
          smoothness={3}
          position={[0, 0.056, -0.96]}
          castShadow
          material={materials.brushedAluminum}
        />
        <mesh position={[-1.34, 0.049, 0.88]} material={materials.safetyOrangeLed}>
          <cylinderGeometry args={[0.015, 0.015, 0.008, 16]} />
        </mesh>
      </group>

      {/* =====================================================================
          STATION B BASE (5-POCKET MODULE TRAY WITH COPPER POGO ARRAYS)
          ===================================================================== */}
      <group position={[-1.72, 0, 0.03]}>
        <RoundedBox
          args={[2.48, 0.052, 1.8]}
          radius={0.016}
          smoothness={4}
          position={[0, 0.026, 0]}
          castShadow
          receiveShadow
          material={materials.beadAluminum}
        />

        {/* Shared Rear Backplane Bus Trunk linking all 5 cartridge slots to Station C */}
        <RoundedBox
          args={[2.12, 0.012, 0.11]}
          radius={0.004}
          smoothness={2}
          position={[0, 0.054, -0.785]}
          castShadow
          receiveShadow
          material={materials.matteCarbon}
        />
        <mesh position={[0, 0.061, -0.785]} material={materials.copper}>
          <boxGeometry args={[1.82, 0.003, 0.012]} />
        </mesh>
        <mesh position={[0.98, 0.061, -0.785]} material={materials.foil}>
          <boxGeometry args={[0.14, 0.004, 0.024]} />
        </mesh>

        {trayPocketOffsets.map((px, idx) => (
          <group key={idx} position={[px, 0.05, 0]}>
            {/* Milled Pocket Floor */}
            <RoundedBox
              args={[0.36, 0.01, 1.38]}
              radius={0.004}
              smoothness={2}
              receiveShadow
              material={materials.recessDark}
            />
            {/* Machined Side Guide Channels inside Pocket */}
            <mesh position={[-0.172, 0.006, 0]} material={materials.matteCarbon}>
              <boxGeometry args={[0.012, 0.006, 1.32]} />
            </mesh>
            <mesh position={[0.172, 0.006, 0]} material={materials.matteCarbon}>
              <boxGeometry args={[0.012, 0.006, 1.32]} />
            </mesh>
            {/* Copper Backplane Bus Trace from Pocket to Shared Trunk */}
            <mesh position={[0, 0.005, -0.735]} material={materials.copper}>
              <boxGeometry args={[0.026, 0.003, 0.11]} />
            </mesh>
            {/* Backplane Female Socket & Spring Strike Plate */}
            <mesh position={[0, 0.007, -0.625]} material={materials.matteCarbon}>
              <boxGeometry args={[0.27, 0.008, 0.058]} />
            </mesh>
            {/* Copper Pogo-Pin Bus Strip (Gold/Copper Mate Zone) */}
            <mesh position={[0, 0.011, -0.62]} material={materials.foil}>
              <boxGeometry args={[0.22, 0.004, 0.028]} />
            </mesh>
            {/* Tactile Push-Release Front Bevel Lip */}
            <mesh position={[0, 0.006, 0.66]} material={materials.matteCarbon}>
              <boxGeometry args={[0.28, 0.004, 0.022]} />
            </mesh>
          </group>
        ))}
      </group>

      {/* =====================================================================
          STATION C BASE (DOCK BAY CRADLE AT X=+0.28)
          ===================================================================== */}
      <group position={[0.28, 0, -0.24]}>
        <RoundedBox
          args={[1.28, 0.05, 1.38]}
          radius={0.016}
          smoothness={4}
          position={[0, 0.025, 0]}
          castShadow
          receiveShadow
          material={materials.recessDark}
        />
        {/* Matte Anodized Optical Baffle Deck — eliminates harsh glare near monitor chin */}
        <RoundedBox
          args={[1.2, 0.01, 1.3]}
          radius={0.008}
          smoothness={3}
          position={[0, 0.051, 0]}
          receiveShadow
          material={materials.matteCarbon}
        />
        {/* Inner Cartridge Receiving Bed */}
        <RoundedBox
          args={[0.92, 0.006, 0.98]}
          radius={0.004}
          smoothness={2}
          position={[0, 0.057, 0.14]}
          receiveShadow
          material={materials.recessDark}
        />
        {/* Shielded Precision Alignment Guide Rails */}
        <RoundedBox
          args={[0.036, 0.024, 0.92]}
          radius={0.005}
          smoothness={3}
          position={[-0.445, 0.064, 0.14]}
          castShadow
          material={materials.matteCarbon}
        />
        <mesh position={[-0.432, 0.066, 0.14]} material={materials.titanium}>
          <boxGeometry args={[0.008, 0.01, 0.88]} />
        </mesh>
        <RoundedBox
          args={[0.036, 0.024, 0.92]}
          radius={0.005}
          smoothness={3}
          position={[0.445, 0.064, 0.14]}
          castShadow
          material={materials.matteCarbon}
        />
        <mesh position={[0.432, 0.066, 0.14]} material={materials.titanium}>
          <boxGeometry args={[0.008, 0.01, 0.88]} />
        </mesh>
        {/* Shielded Card-Edge Dock Connector Socket + Gold Spring Fingers */}
        <RoundedBox
          args={[0.44, 0.026, 0.072]}
          radius={0.005}
          smoothness={2}
          position={[0, 0.064, -0.34]}
          castShadow
          material={materials.recessDark}
        />
        <mesh position={[0, 0.072, -0.34]} material={materials.foil}>
          <boxGeometry args={[0.32, 0.006, 0.018]} />
        </mesh>
      </group>

      {/* =====================================================================
          STATION D BASE (CERTIFICATE + TEARDOWN PEDESTAL + CLIPBOARD BED)
          ===================================================================== */}
      <group position={[2.8, 0, -0.1]}>
        <RoundedBox
          args={[3.26, 0.04, 1.94]}
          radius={0.014}
          smoothness={4}
          position={[0, 0.02, 0]}
          castShadow
          receiveShadow
          material={materials.brushedAluminum}
        />
        {/* Left Certificate Bed */}
        <RoundedBox
          args={[1.18, 0.008, 0.96]}
          radius={0.004}
          smoothness={2}
          position={[-0.98, 0.04, 0.06]}
          material={materials.recessDark}
        />
        {/* Center Engineer's Teardown Socket Bay */}
        <RoundedBox
          args={[0.72, 0.012, 0.84]}
          radius={0.005}
          smoothness={2}
          position={[0, 0.042, 0.02]}
          receiveShadow
          material={materials.matteCarbon}
        />
        <mesh position={[0, 0.049, -0.34]} material={materials.copper}>
          <boxGeometry args={[0.38, 0.004, 0.04]} />
        </mesh>
        {/* Right Clipboard Bed */}
        <RoundedBox
          args={[1.08, 0.008, 1.44]}
          radius={0.004}
          smoothness={2}
          position={[0.98, 0.04, 0.06]}
          material={materials.recessDark}
        />
      </group>

      {/* =====================================================================
          STATION E BASE (SILICON BENCH ACCESS PASS DISPENSER & READER DECK)
          ===================================================================== */}
      <group position={[7.2, 0, -0.1]}>
        <RoundedBox
          args={[2.56, 0.044, 1.72]}
          radius={0.014}
          smoothness={4}
          position={[0, 0.022, 0]}
          castShadow
          receiveShadow
          material={materials.beadAluminum}
        />
        <RoundedBox
          args={[2.22, 0.014, 1.42]}
          radius={0.006}
          smoothness={3}
          position={[0, 0.047, 0]}
          castShadow
          receiveShadow
          material={materials.matteCarbon}
        />
        {/* RF Shielding Copper Ground Bus Bars flanking Dispenser/Reader */}
        {([-0.92, 0.92] as const).map((tx) => (
          <mesh
            key={tx}
            position={[tx, 0.056, 0]}
            castShadow
            material={materials.copper}
          >
            <boxGeometry args={[0.045, 0.008, 1.18]} />
          </mesh>
        ))}
      </group>

      {/* Interconnect Braided Desk Cables + Knurled GX16 Aviator Plugs */}
      {INTERCONNECT_CABLES.map((spec, idx) => (
        <group key={spec.id} name={spec.id}>
          <mesh
            geometry={cableGeometries[idx]}
            castShadow
            receiveShadow
            material={materials.braidedCable}
          />
          {spec.connectors.map((conn, cIdx) => (
            <group
              key={cIdx}
              position={conn.pos}
              rotation={[0, conn.rotY, 0]}
            >
              <mesh
                rotation={[Math.PI / 2, 0, 0]}
                castShadow
                material={materials.titaniumLathe}
              >
                <cylinderGeometry args={[0.021, 0.021, 0.056, 20]} />
              </mesh>
              <mesh
                rotation={[Math.PI / 2, 0, 0]}
                material={materials.copper}
              >
                <torusGeometry args={[0.0215, 0.0028, 10, 20]} />
              </mesh>
              <mesh
                position={[0, 0, 0.038]}
                rotation={[Math.PI / 2, 0, 0]}
                material={materials.rubberMatte}
              >
                <cylinderGeometry args={[0.014, 0.019, 0.024, 16]} />
              </mesh>
            </group>
          ))}
        </group>
      ))}

      {/* Instanced Counterbored Fastener Collars, Titanium Socket Heads & Hex Bores */}
      <instancedMesh
        ref={screwCollarsRef}
        args={[undefined, undefined, SCREW_POSITIONS.length]}
        material={materials.recessDark}
      >
        <cylinderGeometry args={[0.033, 0.033, 0.006, 20]} />
      </instancedMesh>
      <instancedMesh
        ref={screwHeadsRef}
        args={[undefined, undefined, SCREW_POSITIONS.length]}
        material={materials.titanium}
      >
        <cylinderGeometry args={[0.022, 0.019, 0.008, 18]} />
      </instancedMesh>
      <instancedMesh
        ref={screwSocketBoresRef}
        args={[undefined, undefined, SCREW_POSITIONS.length]}
        material={materials.recessDark}
      >
        <cylinderGeometry args={[0.0095, 0.0095, 0.004, 6]} />
      </instancedMesh>
    </group>
  );
}
