export type RgbTuple = readonly [number, number, number];

export type SiliconBenchTheme = {
  id: "silicon-bench";
  name: "The Silicon Bench";
  isLight: true;
  // Core Silicon Bench Palette Tokens
  alabaster: string;
  aluminum: string;
  carbon: string;
  safetyOrange: string;
  ceramic: string;
  ink: string;
  inkMuted: string;
  phosphorSage: string;
  phosphorAmber: string;
  // Semantic tokens consumed across canvas/SVG renderers
  bg: string;
  bgRgb: RgbTuple;
  voidBg: string;
  surface: string;
  surfaceRgb: RgbTuple;
  accent: string;
  accentRgb: RgbTuple;
  shaderAccent: string;
  shaderAccentRgb: RgbTuple;
  textOnAccent: string;
  textPrimary: string;
  textBody: string;
  textSecondary: string;
  textMuted: string;
  skyInkBottom: string;
  skyInkTop: string;
  chromaticWeights: RgbTuple;
  xrayDesaturate: number;
  heatmapColors: readonly [string, string, string, string, string];
  pythonLangColor: string;
};

/**
 * Single locked design system for The Silicon Bench:
 * Daylight studio, warm ceramic alabaster, bead-blasted aluminum,
 * matte carbon, and safety orange.
 */
export const SILICON_BENCH_THEME: SiliconBenchTheme = {
  id: "silicon-bench",
  name: "The Silicon Bench",
  isLight: true,
  alabaster: "#F2F0EA",
  aluminum: "#D8D6CF",
  carbon: "#141517",
  safetyOrange: "#FF4D00",
  ceramic: "#FBFAF7",
  ink: "#2A2A28",
  inkMuted: "#6E6D67",
  phosphorSage: "#9AF0C8",
  phosphorAmber: "#FFB35C",
  bg: "#F2F0EA",
  bgRgb: [242, 240, 234],
  voidBg: "#141517",
  surface: "#FBFAF7",
  surfaceRgb: [251, 250, 247],
  accent: "#FF4D00",
  accentRgb: [255, 77, 0],
  shaderAccent: "#FF4D00",
  shaderAccentRgb: [255, 77, 0],
  textOnAccent: "#FBFAF7",
  textPrimary: "#2A2A28",
  textBody: "#3A3A36",
  textSecondary: "#52514C",
  textMuted: "#6E6D67",
  skyInkBottom: "#2A2A28",
  skyInkTop: "#141517",
  chromaticWeights: [1.35, 1.0, 0.82],
  xrayDesaturate: 0.0,
  heatmapColors: [
    "rgba(42, 42, 40, 0.06)",
    "rgba(255, 77, 0, 0.22)",
    "rgba(255, 77, 0, 0.44)",
    "rgba(255, 77, 0, 0.72)",
    "#FF4D00",
  ],
  pythonLangColor: "#FF4D00",
} as const;

export const DEFAULT_THEME = SILICON_BENCH_THEME;
