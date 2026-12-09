export type ThemeId =
  | "chrome"
  | "amber"
  | "mint"
  | "mercury"
  | "crimson"
  | "daylight";

export type RgbTuple = readonly [number, number, number];

export type ThemeDefinition = {
  id: ThemeId;
  name: string;
  cliFlag: `--${ThemeId}`;
  aliases: readonly string[];
  tagline: string;
  isLight: boolean;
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

export const DEFAULT_THEME: ThemeId = "chrome";

export const THEMES: readonly ThemeDefinition[] = [
  {
    id: "chrome",
    name: "Obsidian & Liquid Chrome",
    cliFlag: "--chrome",
    aliases: ["chrome", "obsidian", "cyan", "default"],
    tagline: "Deep Obsidian · Electric Cyan",
    isLight: false,
    bg: "#0B0C10",
    bgRgb: [11, 12, 16],
    voidBg: "#08090D",
    surface: "#16181F",
    surfaceRgb: [22, 24, 31],
    accent: "#38BDF8",
    accentRgb: [56, 189, 248],
    shaderAccent: "#38BDF8",
    shaderAccentRgb: [56, 189, 248],
    textOnAccent: "#0B0C10",
    textPrimary: "#F4F6FA",
    textBody: "#CBD5E1",
    textSecondary: "#A1A8B8",
    textMuted: "#8E95A5",
    skyInkBottom: "#0B1220",
    skyInkTop: "#0F172A",
    chromaticWeights: [0.8, 1.0, 1.65],
    xrayDesaturate: 0.0,
    heatmapColors: [
      "rgba(244, 246, 250, 0.05)",
      "rgba(56, 189, 248, 0.24)",
      "rgba(56, 189, 248, 0.45)",
      "rgba(56, 189, 248, 0.72)",
      "#38BDF8",
    ],
    pythonLangColor: "#38BDF8",
  },
  {
    id: "amber",
    name: "Lunar Telemetry",
    cliFlag: "--amber",
    aliases: ["amber", "lunar", "solar", "orange"],
    tagline: "Warm Carbon · Solar Amber",
    isLight: false,
    bg: "#09090B",
    bgRgb: [9, 9, 11],
    voidBg: "#070709",
    surface: "#141417",
    surfaceRgb: [20, 20, 23],
    accent: "#FF7A1A",
    accentRgb: [255, 122, 26],
    shaderAccent: "#FF7A1A",
    shaderAccentRgb: [255, 122, 26],
    textOnAccent: "#09090B",
    textPrimary: "#F5F5F0",
    textBody: "#D4D4D8",
    textSecondary: "#A1A1AA",
    textMuted: "#8E8E93",
    skyInkBottom: "#121216",
    skyInkTop: "#18181B",
    chromaticWeights: [1.65, 1.08, 0.78],
    xrayDesaturate: 0.0,
    heatmapColors: [
      "rgba(245, 245, 240, 0.05)",
      "rgba(255, 122, 26, 0.22)",
      "rgba(255, 122, 26, 0.45)",
      "rgba(255, 122, 26, 0.72)",
      "#FF7A1A",
    ],
    pythonLangColor: "#FF7A1A",
  },
  {
    id: "mint",
    name: "Precision Optics",
    cliFlag: "--mint",
    aliases: ["mint", "optics", "cryo", "green"],
    tagline: "Cryo-Carbon · Signal Mint",
    isLight: false,
    bg: "#060A09",
    bgRgb: [6, 10, 9],
    voidBg: "#040706",
    surface: "#101715",
    surfaceRgb: [16, 23, 21],
    accent: "#2EE59D",
    accentRgb: [46, 229, 157],
    shaderAccent: "#2EE59D",
    shaderAccentRgb: [46, 229, 157],
    textOnAccent: "#060A09",
    textPrimary: "#EEF4F2",
    textBody: "#C7D6D1",
    textSecondary: "#9BB0A9",
    textMuted: "#7E8F8A",
    skyInkBottom: "#061410",
    skyInkTop: "#0D201A",
    chromaticWeights: [0.82, 1.55, 1.15],
    xrayDesaturate: 0.0,
    heatmapColors: [
      "rgba(238, 244, 242, 0.05)",
      "rgba(46, 229, 157, 0.22)",
      "rgba(46, 229, 157, 0.45)",
      "rgba(46, 229, 157, 0.72)",
      "#2EE59D",
    ],
    pythonLangColor: "#2EE59D",
  },
  {
    id: "mercury",
    name: "Iridescent Mercury",
    cliFlag: "--mercury",
    aliases: ["mercury", "violet", "indigo", "iridescent", "purple"],
    tagline: "Abyssal Indigo · Spectral Violet & Prism Cyan",
    isLight: false,
    bg: "#08070F",
    bgRgb: [8, 7, 15],
    voidBg: "#06050B",
    surface: "#13111E",
    surfaceRgb: [19, 17, 30],
    accent: "#8B7CFF",
    accentRgb: [139, 124, 255],
    shaderAccent: "#67E8F9",
    shaderAccentRgb: [103, 232, 249],
    textOnAccent: "#08070F",
    textPrimary: "#F4F3FF",
    textBody: "#D5D2EB",
    textSecondary: "#ACA7C7",
    textMuted: "#908CA8",
    skyInkBottom: "#100E24",
    skyInkTop: "#1A1736",
    chromaticWeights: [1.38, 0.95, 1.68],
    xrayDesaturate: 0.0,
    heatmapColors: [
      "rgba(244, 243, 255, 0.05)",
      "rgba(139, 124, 255, 0.24)",
      "rgba(139, 124, 255, 0.48)",
      "rgba(139, 124, 255, 0.74)",
      "#8B7CFF",
    ],
    pythonLangColor: "#8B7CFF",
  },
  {
    id: "crimson",
    name: "Leica Monochrome",
    cliFlag: "--crimson",
    aliases: ["crimson", "leica", "nothing", "mono", "red"],
    tagline: "Matte Carbon · Brushed Silver & Laser Crimson",
    isLight: false,
    bg: "#0A0A0B",
    bgRgb: [10, 10, 11],
    voidBg: "#060607",
    surface: "#151517",
    surfaceRgb: [21, 21, 23],
    accent: "#FF3B30",
    accentRgb: [255, 59, 48],
    shaderAccent: "#FF3B30",
    shaderAccentRgb: [255, 59, 48],
    textOnAccent: "#0A0A0B",
    textPrimary: "#F5F5F3",
    textBody: "#D4D4D8",
    textSecondary: "#A1A1AA",
    textMuted: "#8A8A8F",
    skyInkBottom: "#111113",
    skyInkTop: "#18181B",
    chromaticWeights: [1.7, 0.95, 0.85],
    xrayDesaturate: 0.72,
    heatmapColors: [
      "rgba(255, 255, 255, 0.05)",
      "rgba(228, 228, 231, 0.20)",
      "rgba(228, 228, 231, 0.44)",
      "rgba(228, 228, 231, 0.72)",
      "#FF3B30",
    ],
    pythonLangColor: "#E4E4E7",
  },
  {
    id: "daylight",
    name: "Architectural Daylight",
    cliFlag: "--daylight",
    aliases: ["daylight", "light", "alabaster", "cobalt", "swiss"],
    tagline: "Warm Alabaster · Aerospace Cobalt (Light)",
    isLight: true,
    bg: "#F4F2EC",
    bgRgb: [244, 242, 236],
    voidBg: "#0B0C10",
    surface: "#FFFFFF",
    surfaceRgb: [255, 255, 255],
    accent: "#1D4ED8",
    accentRgb: [29, 78, 216],
    shaderAccent: "#1D4ED8",
    shaderAccentRgb: [29, 78, 216],
    textOnAccent: "#FFFFFF",
    textPrimary: "#0F1115",
    textBody: "#272B36",
    textSecondary: "#4B505E",
    textMuted: "#5C616E",
    skyInkBottom: "#0F1115",
    skyInkTop: "#1E2433",
    chromaticWeights: [0.78, 1.0, 1.65],
    xrayDesaturate: 0.0,
    heatmapColors: [
      "rgba(15, 17, 21, 0.06)",
      "rgba(29, 78, 216, 0.22)",
      "rgba(29, 78, 216, 0.45)",
      "rgba(29, 78, 216, 0.72)",
      "#1D4ED8",
    ],
    pythonLangColor: "#1D4ED8",
  },
] as const;

export const THEME_MAP: Record<ThemeId, ThemeDefinition> = {
  chrome: THEMES[0],
  amber: THEMES[1],
  mint: THEMES[2],
  mercury: THEMES[3],
  crimson: THEMES[4],
  daylight: THEMES[5],
};

export const THEME_IDS: readonly ThemeId[] = THEMES.map((t) => t.id);

export function isValidThemeId(
  value: string | null | undefined
): value is ThemeId {
  if (!value) return false;
  return Object.prototype.hasOwnProperty.call(THEME_MAP, value);
}

export function resolveThemeInput(input: string): ThemeId | null {
  const normalized = input.trim().toLowerCase().replace(/^--+/, "");
  if (!normalized) return null;
  if (isValidThemeId(normalized)) return normalized;
  for (const theme of THEMES) {
    if (theme.aliases.includes(normalized)) {
      return theme.id;
    }
  }
  return null;
}

export function getNextThemeId(current: ThemeId): ThemeId {
  const idx = THEMES.findIndex((t) => t.id === current);
  if (idx === -1) return DEFAULT_THEME;
  return THEMES[(idx + 1) % THEMES.length].id;
}
