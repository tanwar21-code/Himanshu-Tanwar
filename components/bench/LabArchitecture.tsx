"use client";

import { RoundedBox } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { type ReactNode, useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import type { BenchMaterialSet } from "@/components/bench/materials";
import { BENCH_STATIONS, type BenchQualityTier } from "@/components/bench/stations";

const WALL_BAY_XS = [-9.2, -6.9, -4.6, -2.3, 0, 2.3, 4.6, 6.9, 9.2] as const;

const SOCKET_BAY_XS = [-7.8, -5.2, -3.1, -0.5, 1.45, 4.2, 6.0, 8.4] as const;

const VENT_BAY_XS = [-8.6, -6.3, -4.0, -1.1, 2.0, 4.9, 7.8, 9.8] as const;

const WALL_STATION_BADGES = [
  { x: BENCH_STATIONS.lightbox.benchX, text: "01 // LIGHTBOX BAY", sub: "1:1 RADIOGRAPHIC OPTICS" },
  { x: BENCH_STATIONS.tray.benchX, text: "02 // MODULE TRAY", sub: "CARTRIDGE STORAGE BUS" },
  { x: BENCH_STATIONS.dock.benchX, text: "03 // COMPUTE DOCK", sub: "WORKSTATION INTERFACE" },
  { x: BENCH_STATIONS.spec.benchX, text: "04 // HARDWARE SKILLS", sub: "TEARDOWN & CREDENTIALS" },
  { x: BENCH_STATIONS.contact.benchX, text: "05 // ACCESS BAY", sub: "CREDENTIAL DISPENSER" },
] as const;

function drawWallInstrumentCanvas(
  canvas: HTMLCanvasElement,
  kind: "optics" | "power" | "access"
): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = "#101318";
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "#29313D";
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  // Subtle graticule grid
  ctx.strokeStyle = "rgba(148, 163, 184, 0.08)";
  ctx.lineWidth = 1;
  for (let x = 32; x < w; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 12);
    ctx.lineTo(x, h - 12);
    ctx.stroke();
  }
  for (let y = 32; y < h; y += 32) {
    ctx.beginPath();
    ctx.moveTo(12, y);
    ctx.lineTo(w - 12, y);
    ctx.stroke();
  }

  ctx.textBaseline = "top";
  ctx.textAlign = "left";
  ctx.font = '700 18px "JetBrains Mono", ui-monospace, monospace';

  if (kind === "optics") {
    ctx.fillStyle = "#9AF0C8";
    ctx.fillText("LAB-MON 01 // OPTICAL & THERMAL", 22, 18);
    ctx.strokeStyle = "#38BDF8";
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let x = 24; x <= w - 24; x += 6) {
      const t = (x - 24) / (w - 48);
      const y = h * 0.56 + Math.sin(t * 16) * 26 * Math.exp(-Math.pow((t - 0.5) * 3, 2));
      if (x === 24) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = "#94A3B8";
    ctx.font = '600 15px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText("TEMP 21.4C   HUM 38%   LOCK OK", 22, h - 34);
  } else if (kind === "power") {
    ctx.fillStyle = "#FFB35C";
    ctx.fillText("LAB-PWR 02 // RAIL TELEMETRY", 22, 18);
    ctx.fillStyle = "#F8FAFC";
    ctx.font = '700 28px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText("12.04V   3.30V   ESD OK", 22, 64);
    ctx.fillStyle = "#34D399";
    ctx.font = '600 15px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText("BUS NOISE: 0.42 mVrms · SHIELD GND", 22, h - 34);
  } else {
    ctx.fillStyle = "#38BDF8";
    ctx.fillText("LAB-SEC 03 // RFID GATEWAY", 22, 18);
    ctx.fillStyle = "#9AF0C8";
    ctx.font = '700 24px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText("ACTIVE · HT-001 PASS READY", 22, 66);
    ctx.fillStyle = "#94A3B8";
    ctx.font = '600 15px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillText("NFC 13.56MHz · TLS LOCAL", 22, h - 34);
  }
}

function drawWallStationBadgeCanvas(
  canvas: HTMLCanvasElement,
  title: string,
  sub: string
): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = "#1E2025";
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = "#484C56";
  ctx.lineWidth = 3;
  ctx.strokeRect(3, 3, w - 6, h - 6);

  ctx.fillStyle = "#FF4D00";
  ctx.fillRect(16, 16, 10, h - 32);

  ctx.textAlign = "left";
  ctx.textBaseline = "top";
  ctx.fillStyle = "#F4F2EC";
  ctx.font = '700 28px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(title, 40, 16);

  ctx.fillStyle = "#9A9890";
  ctx.font = '600 16px "JetBrains Mono", ui-monospace, monospace';
  ctx.fillText(sub, 40, 56);
}

function WallInstrumentMonitor({
  position,
  kind,
  materials,
}: {
  position: [number, number, number];
  kind: "optics" | "power" | "access";
  materials: BenchMaterialSet;
}): ReactNode {
  const matRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const texRef = useRef<THREE.CanvasTexture | null>(null);

  useEffect(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 192;
    drawWallInstrumentCanvas(canvas, kind);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    texRef.current = tex;

    if (matRef.current) {
      matRef.current.map = tex;
      matRef.current.emissiveMap = tex;
      matRef.current.needsUpdate = true;
    }

    return () => {
      tex.dispose();
      texRef.current = null;
    };
  }, [kind]);

  return (
    <group position={position}>
      <RoundedBox
        args={[0.96, 0.38, 0.045]}
        radius={0.01}
        smoothness={2}
        castShadow
        receiveShadow
        material={materials.matteCarbon}
      />
      <mesh position={[0, 0, 0.025]}>
        <planeGeometry args={[0.88, 0.31]} />
        <meshStandardMaterial
          ref={matRef}
          color="#101318"
          emissive="#FFFFFF"
          emissiveIntensity={0.72}
          roughness={0.55}
          metalness={0.05}
        />
      </mesh>
    </group>
  );
}

function WallStationBadge({
  position,
  title,
  sub,
  materials,
}: {
  position: [number, number, number];
  title: string;
  sub: string;
  materials: BenchMaterialSet;
}): ReactNode {
  const matRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const texRef = useRef<THREE.CanvasTexture | null>(null);

  useEffect(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 96;
    drawWallStationBadgeCanvas(canvas, title, sub);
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
  }, [sub, title]);

  return (
    <group position={position}>
      <RoundedBox
        args={[0.78, 0.145, 0.024]}
        radius={0.005}
        smoothness={2}
        material={materials.titanium}
      />
      <mesh position={[0, 0, 0.013]}>
        <planeGeometry args={[0.74, 0.125]} />
        <meshStandardMaterial
          ref={matRef}
          roughness={0.48}
          metalness={0.2}
          envMapIntensity={0.35}
        />
      </mesh>
    </group>
  );
}

/**
 * Controlled Cleanroom Laboratory Architecture behind the Continuous Workbench:
 * - Recessed limestone acoustic wall bays with dark shadow reveal seams
 * - Architectural rear canopy baffle & recessed warm linear strip fixtures
 * - Continuous rear power dado channel, IEC/DC wall sockets & vent grilles
 * - Wall-mounted telemetry displays, engraved station numbers & distant equipment silhouettes
 */
export function LabArchitecture({
  materials,
  qualityTier,
}: {
  materials: BenchMaterialSet;
  qualityTier: BenchQualityTier;
}): ReactNode {
  const isHigh = qualityTier === "desktop-high";

  const labMats = useMemo(() => {
    const wallBayOuter = new THREE.MeshStandardMaterial({
      color: "#E5E3DA",
      roughness: 0.9,
      metalness: 0.02,
      envMapIntensity: 0.25,
    });
    const wallPanelRecess = new THREE.MeshStandardMaterial({
      color: "#DAD8CE",
      roughness: 0.92,
      metalness: 0.02,
      envMapIntensity: 0.2,
    });
    const linearLightEmit = new THREE.MeshStandardMaterial({
      color: "#FFFBF4",
      emissive: new THREE.Color("#FFF4E2"),
      emissiveIntensity: 1.45,
      roughness: 0.25,
      metalness: 0.0,
    });
    const rackSilhouette = new THREE.MeshStandardMaterial({
      color: "#C4C2B9",
      roughness: 0.78,
      metalness: 0.16,
      envMapIntensity: 0.28,
    });
    return { wallBayOuter, wallPanelRecess, linearLightEmit, rackSilhouette };
  }, []);

  const gantryShuttleRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (gantryShuttleRef.current) {
      gantryShuttleRef.current.position.x = THREE.MathUtils.clamp(
        state.camera.position.x,
        -7.2,
        8.2
      );
    }
  });

  useEffect(() => {
    return () => {
      labMats.wallBayOuter.dispose();
      labMats.wallPanelRecess.dispose();
      labMats.linearLightEmit.dispose();
      labMats.rackSilhouette.dispose();
    };
  }, [labMats]);

  return (
    <group name="cleanroom-lab-architecture">
      {/* Continuous Back Wall Base Backing behind reveal joints (z = -2.90) */}
      <mesh position={[0, 1.35, -2.92]} receiveShadow material={materials.recessDark}>
        <boxGeometry args={[24.4, 3.4, 0.08]} />
      </mesh>

      {/* Architectural Modular Recessed Acoustic Wall Panels */}
      {WALL_BAY_XS.map((bx) => (
        <group key={bx} position={[bx, 1.18, -2.84]}>
          {/* Outer Limestone Framing Panel */}
          <mesh receiveShadow material={labMats.wallBayOuter}>
            <boxGeometry args={[2.24, 2.72, 0.06]} />
          </mesh>
          {/* Inset Acoustic Inner Sub-Panel */}
          <mesh position={[0, 0.08, -0.015]} receiveShadow material={labMats.wallPanelRecess}>
            <boxGeometry args={[1.92, 2.1, 0.04]} />
          </mesh>
          {/* Precision Horizontal Wall Calibration Rail */}
          <mesh position={[0, -0.58, 0.036]} material={materials.titanium}>
            <boxGeometry args={[2.22, 0.02, 0.014]} />
          </mesh>
        </group>
      ))}

      {/* Upper Architectural Wall Valance & Physical Overhead Camera Gantry Rail */}
      <group position={[0, 1.72, -2.56]}>
        <RoundedBox
          args={[22.4, 0.11, 0.56]}
          radius={0.016}
          smoothness={3}
          castShadow={isHigh}
          material={materials.brushedAluminum}
        />
        {/* Recessed Matte Light Diffuser Chute */}
        <mesh position={[0, -0.056, 0.1]} material={materials.recessDark}>
          <boxGeometry args={[21.8, 0.012, 0.16]} />
        </mesh>
        {/* Linear Overhead Diffused LED Strip Fixtures */}
        {[-7.2, -3.6, 0, 3.6, 7.2].map((lx) => (
          <mesh key={lx} position={[lx, -0.064, 0.1]} material={labMats.linearLightEmit}>
            <boxGeometry args={[3.1, 0.008, 0.075]} />
          </mesh>
        ))}

        {/* Continuous Brushed-Titanium Gantry Track Rail Below Canopy Front Edge */}
        <mesh position={[0, -0.062, 0.24]} rotation={[0, 0, Math.PI / 2]} material={materials.titanium}>
          <cylinderGeometry args={[0.014, 0.014, 21.8, 16]} />
        </mesh>
        <mesh position={[0, -0.09, 0.24]} material={materials.recessDark}>
          <boxGeometry args={[21.8, 0.012, 0.022]} />
        </mesh>

        {/* Live Camera-Synced Overhead Optical Shuttle Riding the Rail */}
        <group ref={gantryShuttleRef} position={[-6.2, -0.078, 0.24]}>
          <RoundedBox
            args={[0.42, 0.056, 0.095]}
            radius={0.01}
            smoothness={3}
            castShadow={isHigh}
            material={materials.matteCarbon}
          />
          <mesh position={[0, -0.024, 0.048]} material={materials.sageLed}>
            <boxGeometry args={[0.16, 0.008, 0.008]} />
          </mesh>
          <mesh position={[-0.14, 0, 0.048]} material={materials.safetyOrange}>
            <boxGeometry args={[0.04, 0.026, 0.01]} />
          </mesh>
        </group>
      </group>

      {/* Lower Rear Utility Power & Cable Management Dado Trunk (z = -2.76, y = 0.15) */}
      <group position={[0, 0.15, -2.76]}>
        <RoundedBox
          args={[22.2, 0.3, 0.12]}
          radius={0.01}
          smoothness={2}
          receiveShadow
          castShadow={isHigh}
          material={materials.matteCarbon}
        />
        {/* Brushed Titanium Top Trim Channel */}
        <mesh position={[0, 0.156, 0.01]} material={materials.titanium}>
          <boxGeometry args={[22.2, 0.018, 0.11]} />
        </mesh>

        {/* Flush Lab Power Socket Modules & Breakers */}
        {SOCKET_BAY_XS.map((sx) => (
          <group key={sx} position={[sx, 0.01, 0.064]}>
            <RoundedBox
              args={[0.28, 0.17, 0.02]}
              radius={0.004}
              smoothness={2}
              material={materials.beadAluminum}
            />
            {/* Dual Socket Receptacle Wells */}
            <mesh position={[-0.055, 0, 0.011]} material={materials.recessDark}>
              <boxGeometry args={[0.075, 0.075, 0.006]} />
            </mesh>
            <mesh position={[0.035, 0, 0.011]} material={materials.recessDark}>
              <boxGeometry args={[0.075, 0.075, 0.006]} />
            </mesh>
            {/* Illuminated Rocker Switch */}
            <mesh position={[0.105, 0.02, 0.012]} material={materials.safetyOrangeLed}>
              <boxGeometry args={[0.022, 0.036, 0.008]} />
            </mesh>
          </group>
        ))}

        {/* Slotted Ventilation Louver Grilles along Lower Dado */}
        {VENT_BAY_XS.map((vx) => (
          <group key={vx} position={[vx, -0.02, 0.064]}>
            <mesh material={materials.recessDark}>
              <boxGeometry args={[0.42, 0.15, 0.01]} />
            </mesh>
            {[-0.045, -0.015, 0.015, 0.045].map((ly) => (
              <mesh key={ly} position={[0, ly, 0.007]} material={materials.titanium}>
                <boxGeometry args={[0.38, 0.012, 0.006]} />
              </mesh>
            ))}
          </group>
        ))}
      </group>

      {/* Wall-Mounted Laboratory Instrumentation Panels */}
      <WallInstrumentMonitor position={[-3.95, 0.88, -2.79]} kind="optics" materials={materials} />
      <WallInstrumentMonitor position={[1.45, 0.96, -2.79]} kind="power" materials={materials} />
      <WallInstrumentMonitor position={[5.25, 0.88, -2.79]} kind="access" materials={materials} />

      {/* Engraved Architectural Station Plaques Mounted on Rear Wall */}
      {WALL_STATION_BADGES.map((badge) => (
        <WallStationBadge
          key={badge.text}
          position={[badge.x, 1.38, -2.8]}
          title={badge.text}
          sub={badge.sub}
          materials={materials}
        />
      ))}

      {/* Distant Peripheral Lab Equipment Silhouettes framing extreme Left & Right */}
      <group position={[-12.2, 0.85, -2.1]} rotation={[0, 0.22, 0]}>
        <RoundedBox
          args={[1.1, 2.9, 0.95]}
          radius={0.03}
          smoothness={2}
          material={labMats.rackSilhouette}
        />
        {[-0.6, -0.1, 0.4, 0.9].map((ry) => (
          <mesh key={ry} position={[0, ry, 0.48]} material={materials.recessDark}>
            <boxGeometry args={[0.92, 0.34, 0.02]} />
          </mesh>
        ))}
        <mesh position={[0.36, 1.15, 0.49]} material={materials.sageLed}>
          <boxGeometry args={[0.08, 0.018, 0.01]} />
        </mesh>
      </group>

      <group position={[12.4, 0.85, -2.1]} rotation={[0, -0.24, 0]}>
        <RoundedBox
          args={[1.15, 2.9, 0.98]}
          radius={0.03}
          smoothness={2}
          material={labMats.rackSilhouette}
        />
        {[-0.55, 0.0, 0.55].map((ry) => (
          <mesh key={ry} position={[0, ry, 0.5]} material={materials.recessDark}>
            <boxGeometry args={[0.96, 0.42, 0.02]} />
          </mesh>
        ))}
        <mesh position={[-0.36, 1.15, 0.51]} material={materials.safetyOrangeLed}>
          <boxGeometry args={[0.08, 0.018, 0.01]} />
        </mesh>
      </group>
    </group>
  );
}
