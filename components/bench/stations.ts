export type BenchStationId = "lightbox" | "tray" | "dock" | "spec" | "contact";

export type ScrollStationId = "lightbox" | "tray" | "spec" | "contact";

export type BenchQualityTier = "desktop-high" | "mobile-low" | "reduced-motion";

export type SpecInspectMode = "none" | "clipboard" | "teardown";

export const SPEC_INSPECT_POSES: Record<
  Exclude<SpecInspectMode, "none">,
  {
    cameraPosition: readonly [number, number, number];
    cameraTarget: readonly [number, number, number];
  }
> = {
  clipboard: {
    cameraPosition: [3.34, 0.74, 2.12],
    cameraTarget: [3.34, 0.6, -0.02],
  },
  teardown: {
    cameraPosition: [2.42, 0.86, 2.08],
    cameraTarget: [2.42, 0.4, -0.02],
  },
};

export type StationPose = {
  id: BenchStationId;
  code: string;
  title: string;
  subtitle: string;
  anchorId: string;
  benchX: number;
  cameraPosition: readonly [number, number, number];
  cameraTarget: readonly [number, number, number];
  fov: number;
};

export const BENCH_STATIONS: Record<BenchStationId, StationPose> = {
  lightbox: {
    id: "lightbox",
    code: "STATION A",
    title: "LIGHTBOX",
    subtitle: "Optical slide bay & 1:1 radiographic reveal",
    anchorId: "hero",
    benchX: -6.2,
    // Final resting target after gentle initial cinematic push-in
    cameraPosition: [-6.2, 1.46, 3.62],
    cameraTarget: [-6.2, 0.26, -0.22],
    fov: 36,
  },
  tray: {
    id: "tray",
    code: "STATION B",
    title: "MODULE TRAY",
    subtitle: "Five machined artifact pockets & elevated overhead selection",
    anchorId: "work",
    benchX: -1.72,
    // Slightly elevated overhead inspection over all 5 cartridges
    cameraPosition: [-1.42, 2.38, 3.24],
    cameraTarget: [-1.52, 0.08, -0.02],
    fov: 36,
  },
  dock: {
    id: "dock",
    code: "STATION C",
    title: "DOCK BAY",
    subtitle: "Frontal project terminal & active hardware interface",
    anchorId: "work",
    benchX: 0.28,
    // Controlled frontal engineering workstation view (frames rear OLED + bottom rail controller)
    cameraPosition: [0.28, 1.32, 3.58],
    cameraTarget: [0.28, 0.44, -0.35],
    fov: 36,
  },
  spec: {
    id: "spec",
    code: "STATION D",
    title: "SPEC & TEARDOWN",
    subtitle: "6-layer hardware teardown, ML credential & inspectable spec",
    anchorId: "about",
    benchX: 2.8,
    // Gentle balanced approach toward spec & teardown bench
    cameraPosition: [2.8, 1.24, 3.56],
    cameraTarget: [2.8, 0.48, -0.04],
    fov: 36,
  },
  contact: {
    id: "contact",
    code: "STATION E",
    title: "ACCESS PASS",
    subtitle: "Controlled close-up of Silicon Bench credential reader bay",
    anchorId: "contact",
    benchX: 7.2,
    // Intimate controlled close-up of the metallic access credential (with bottom controller visible)
    cameraPosition: [7.2, 1.22, 3.38],
    cameraTarget: [7.2, 0.4, -0.05],
    fov: 36,
  },
};

export const KEYBOARD_STATION_ORDER: readonly BenchStationId[] = [
  "lightbox",
  "tray",
  "dock",
  "spec",
  "contact",
] as const;

export const SCROLL_STATION_ORDER: readonly ScrollStationId[] = [
  "lightbox",
  "tray",
  "spec",
  "contact",
] as const;
