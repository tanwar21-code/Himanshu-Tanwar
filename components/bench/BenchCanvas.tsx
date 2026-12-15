"use client";

import { useSystem } from "@/context/SystemContext";
import { Canvas } from "@react-three/fiber";
import {
  type MutableRefObject,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import * as THREE from "three";
import { BenchEnvironment } from "@/components/bench/BenchEnvironment";
import { BenchPostProcessing } from "@/components/bench/BenchPostProcessing";
import { CameraRig } from "@/components/bench/CameraRig";
import { LabArchitecture } from "@/components/bench/LabArchitecture";
import { Lightbox } from "@/components/bench/Lightbox";
import {
  createBenchMaterialSet,
  disposeBenchMaterialSet,
} from "@/components/bench/materials";
import {
  type DockScreenAction,
  type DockTrackingState,
  ModuleTrayAndDock,
} from "@/components/bench/ModuleTrayAndDock";
import {
  type ContactPassAction,
  SpecAndContactMeshes,
} from "@/components/bench/SpecAndContactMeshes";
import {
  BENCH_STATIONS,
  type BenchQualityTier,
  type BenchStationId,
  type ScrollStationId,
  type SpecInspectMode,
} from "@/components/bench/stations";
import { WorkbenchSurface } from "@/components/bench/WorkbenchSurface";
import type { Project } from "@/data/projects";

/**
 * Persistent WebGL canvas for The Silicon Bench:
 * - Single WebGL context across the entire home scroll journey
 * - Caps canvas DPR at 1.5 on desktop and 1.25 on fallback profiles
 * - Pauses R3F frameloop automatically when offscreen (IntersectionObserver) or tab hidden
 * - Cleanly disposes procedural PBR textures and materials on unmount
 */
export function BenchCanvas({
  scrollStation: _scrollStation,
  targetStation,
  qualityTier,
  pointerRef,
  hoveredSlug,
  dockedSlug,
  activeQueryIdx,
  hoveredDockAction,
  workstationReady: _workstationReady,
  specInspectMode,
  activeTeardownLayer,
  teardownHovered,
  emailCopied,
  certHovered,
  clipHovered,
  hoveredContactAction,
  hoveredScaleStation,
  cameraInFlight,
  onHoverSlug,
  onHoverDockAction,
  onWorkstationReadyChange,
  onCertificateHover,
  onClipboardHover,
  onTeardownHover,
  onTeardownLayerHover,
  onContactActionHover,
  onScaleHover,
  onFlightChange,
}: {
  scrollStation: ScrollStationId;
  targetStation: BenchStationId;
  qualityTier: BenchQualityTier;
  pointerRef: MutableRefObject<{ x: number; y: number }>;
  hoveredSlug: Project["slug"] | null;
  dockedSlug: Project["slug"] | null;
  activeQueryIdx: number;
  hoveredDockAction: DockScreenAction | null;
  workstationReady?: boolean;
  specInspectMode: SpecInspectMode;
  activeTeardownLayer: number;
  teardownHovered: boolean;
  emailCopied: boolean;
  certHovered: boolean;
  clipHovered: boolean;
  hoveredContactAction: ContactPassAction | null;
  hoveredScaleStation: BenchStationId | null;
  cameraInFlight: boolean;
  onHoverSlug: (slug: Project["slug"] | null) => void;
  onHoverDockAction: (action: DockScreenAction | null) => void;
  onWorkstationReadyChange?: (ready: boolean) => void;
  onCertificateHover: (hovered: boolean) => void;
  onClipboardHover: (hovered: boolean) => void;
  onTeardownHover: (hovered: boolean) => void;
  onTeardownLayerHover: (layerIdx: number | null) => void;
  onContactActionHover: (action: ContactPassAction | null) => void;
  onScaleHover: (station: BenchStationId | null) => void;
  onFlightChange: (inFlight: boolean) => void;
}): ReactNode {
  void _scrollStation;
  void _workstationReady;
  const { setRecruiterMode } = useSystem();
  const containerRef = useRef<HTMLDivElement>(null);
  const dockTrackingRef = useRef<DockTrackingState>({
    weight: 0,
    x: 0,
    y: 0,
    z: 0,
  });
  const [isVisibleInViewport, setIsVisibleInViewport] = useState(true);
  const [isTabActive, setIsTabActive] = useState(true);

  const materials = useMemo(
    () => createBenchMaterialSet(qualityTier),
    [qualityTier]
  );

  useEffect(() => {
    return () => {
      disposeBenchMaterialSet(materials);
    };
  }, [materials]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsVisibleInViewport(entry.isIntersecting);
        }
      },
      { threshold: 0.01 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const handleVisibility = () => {
      setIsTabActive(document.visibilityState === "visible");
    };
    handleVisibility();
    document.addEventListener("visibilitychange", handleVisibility);
    return () =>
      document.removeEventListener("visibilitychange", handleVisibility);
  }, []);

  useEffect(() => {
    const host = containerRef.current;
    if (!host) return;
    const fallback = () => setRecruiterMode(true);
    host.addEventListener("webglcontextlost", fallback, true);
    return () => host.removeEventListener("webglcontextlost", fallback, true);
  }, [setRecruiterMode]);

  const isPaused = !isVisibleInViewport || !isTabActive;
  const frameloop: "always" | "demand" | "never" = isPaused
    ? "never"
    : qualityTier === "reduced-motion"
      ? "demand"
      : "always";

  const initialPose = BENCH_STATIONS.lightbox;

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-screen w-screen overflow-hidden bg-[var(--bench-alabaster)]"
    >
      <Canvas
        dpr={qualityTier === "desktop-high" ? [1, 1.5] : [1, 1.25]}
        shadows={qualityTier === "desktop-high" ? "percentage" : false}
        frameloop={frameloop}
        camera={{
          position: [...initialPose.cameraPosition],
          fov: initialPose.fov,
          near: 0.1,
          far: 60,
        }}
        gl={{
          antialias: qualityTier !== "desktop-high",
          alpha: false,
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.04,
        }}
      >
        <BenchEnvironment qualityTier={qualityTier} />
        <LabArchitecture materials={materials} qualityTier={qualityTier} />
        <WorkbenchSurface
          materials={materials}
          targetStation={targetStation}
          dockedSlug={dockedSlug}
          qualityTier={qualityTier}
          pointerRef={pointerRef}
          hoveredScaleStation={hoveredScaleStation}
          cameraInFlight={cameraInFlight}
          onScaleHover={onScaleHover}
        />

        {/* Station A: Backlit Radiographic Lightbox + 1:1 Circular X-Ray Reveal */}
        <Lightbox
          materials={materials}
          qualityTier={qualityTier}
          pointerRef={pointerRef}
          isStationActive={targetStation === "lightbox"}
        />

        {/* Stations B & C: 5-Bay Module Tray + Central Dock Bay + Oversized OLED Workstation */}
        <ModuleTrayAndDock
          materials={materials}
          qualityTier={qualityTier}
          pointerRef={pointerRef}
          activeStation={targetStation}
          hoveredSlug={hoveredSlug}
          dockedSlug={dockedSlug}
          activeQueryIdx={activeQueryIdx}
          hoveredDockAction={hoveredDockAction}
          dockTrackingRef={dockTrackingRef}
          onHoverSlug={onHoverSlug}
          onHoverDockAction={onHoverDockAction}
          onWorkstationReadyChange={onWorkstationReadyChange}
        />

        {/* Stations D & E: Certificate + 6-Layer Teardown + Inspectable Clipboard + Access Pass */}
        <SpecAndContactMeshes
          materials={materials}
          qualityTier={qualityTier}
          pointerRef={pointerRef}
          isSpecActive={targetStation === "spec"}
          specInspectMode={specInspectMode}
          isContactActive={targetStation === "contact"}
          emailCopied={emailCopied}
          certHovered={certHovered}
          clipHovered={clipHovered}
          teardownHovered={teardownHovered}
          activeTeardownLayer={activeTeardownLayer}
          hoveredContactAction={hoveredContactAction}
          onCertificateHover={onCertificateHover}
          onClipboardHover={onClipboardHover}
          onTeardownHover={onTeardownHover}
          onTeardownLayerHover={onTeardownLayerHover}
          onContactActionHover={onContactActionHover}
        />

        <CameraRig
          targetStation={targetStation}
          specInspectMode={specInspectMode}
          qualityTier={qualityTier}
          pointerRef={pointerRef}
          dockTrackingRef={dockTrackingRef}
          onFlightChange={onFlightChange}
        />

        {qualityTier === "desktop-high" && <BenchPostProcessing />}
      </Canvas>
    </div>
  );
}
