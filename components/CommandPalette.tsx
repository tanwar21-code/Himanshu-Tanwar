"use client";

import { useLenis } from "lenis/react";
import {
  ArrowUpRight,
  Award,
  Check,
  Code2,
  Compass,
  Copy,
  FileDown,
  Globe,
  Music2,
  Palette,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Terminal,
} from "lucide-react";
import { usePathname } from "next/navigation";
import {
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useLiquidTransition } from "@/components/LiquidTransition";
import { useSystem } from "@/context/SystemContext";
import { PROJECTS } from "@/data/projects";
import {
  getNextThemeId,
  resolveThemeInput,
  THEME_MAP,
  THEMES,
} from "@/data/themes";
import { playClickSound, playHoverSound } from "@/lib/sound";

const EMAIL = "hitanwar@hotmail.com";
const CREDENTIAL_URL =
  "https://www.deeplearning.ai/certificates/670a656f-ff77-4d80-8c19-d05639e821dd?usp=sharing";

const CLI_COMMANDS = [
  "help",
  "whoami",
  "theme",
  "theme --list",
  "theme --chrome",
  "theme --amber",
  "theme --mint",
  "theme --mercury",
  "theme --crimson",
  "theme --daylight",
  "theme --next",
  "theme --random",
  "stack --ai",
  "stack --all",
  "projects --list",
  "music --toggle",
  "music --next",
  "music --prev",
  "contact --copy",
  "resume",
  "clear",
] as const;

type ActionGroup =
  | "NAVIGATION"
  | "APPEARANCE // THEMES"
  | "SYSTEM & AUDIO"
  | "RESOURCES & LINKS";

type PaletteAction = {
  id: string;
  group: ActionGroup;
  label: string;
  subtitle?: string;
  hint?: string;
  badge?: string;
  keywords: string;
  icon: ReactNode;
};

type TerminalEntry = {
  id: number;
  command: string;
  lines: {
    text: string;
    tone?: "default" | "cyan" | "muted" | "error";
    link?: { label: string; href: string; external?: boolean };
    secondaryLink?: { label: string; href: string };
  }[];
};

function fuzzyMatch(query: string, target: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const t = target.toLowerCase();
  if (t.includes(q)) return true;

  let qi = 0;
  for (let ti = 0; ti < t.length && qi < q.length; ti++) {
    if (t[ti] === q[qi]) qi++;
  }
  return qi === q.length;
}

/**
 * Global Command Palette & Native Terminal Overlay
 * activated via Cmd+K / Ctrl+K or the Navbar ⌘K chip.
 */
export function CommandPalette(): ReactNode {
  const pathname = usePathname();
  const lenis = useLenis();
  const { navigateWithWave } = useLiquidTransition();
  const {
    theme,
    setTheme,
    cycleTheme,
    commandPaletteOpen,
    closeCommandPalette,
    toggleCommandPalette,
    recruiterMode,
    setRecruiterMode,
    toggleRecruiterMode,
    isPlaying,
    currentTrackIndex,
    currentTrack,
    playlist,
    togglePlay,
    nextTrack,
    prevTrack,
    selectTrack,
  } = useSystem();

  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [terminalEntries, setTerminalEntries] = useState<TerminalEntry[]>([]);
  const [commandHistory, setCommandHistory] = useState<string[]>([]);
  const [historyCursor, setHistoryCursor] = useState(-1);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const consoleRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Global Cmd+K / Ctrl+K shortcut + Escape close
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        toggleCommandPalette();
        return;
      }
      if (e.key === "Escape" && commandPaletteOpen) {
        e.preventDefault();
        closeCommandPalette();
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [closeCommandPalette, commandPaletteOpen, toggleCommandPalette]);

  // Lock Lenis + body scroll and auto-focus input when open
  useEffect(() => {
    if (!commandPaletteOpen) return;

    lenis?.stop();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = requestAnimationFrame(() => {
      inputRef.current?.focus();
    });

    return () => {
      cancelAnimationFrame(focusTimer);
      document.body.style.overflow = prevOverflow;
      lenis?.start();
    };
  }, [commandPaletteOpen, lenis]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  // Scroll inline terminal console to latest output
  useEffect(() => {
    if (consoleRef.current && terminalEntries.length > 0) {
      consoleRef.current.scrollTop = consoleRef.current.scrollHeight;
    }
  }, [terminalEntries]);

  // Keep keyboard-selected action visible inside scroll container
  useEffect(() => {
    if (!commandPaletteOpen || !listRef.current) return;
    const activeEl = listRef.current.querySelector<HTMLElement>(
      `[data-action-index="${activeIndex}"]`
    );
    activeEl?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, commandPaletteOpen]);

  const appendTerminalOutput = useCallback(
    (command: string, lines: TerminalEntry["lines"]) => {
      setTerminalEntries((prev) => [
        ...prev,
        { id: (prev[prev.length - 1]?.id ?? 0) + 1, command, lines },
      ]);
    },
    []
  );

  const scrollToSection = useCallback(
    (hash: string) => {
      closeCommandPalette();
      const prefersReducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      if (pathname === "/") {
        const target = document.querySelector(hash);
        if (target) {
          if (lenis && !prefersReducedMotion) {
            lenis.scrollTo(target as HTMLElement, { duration: 1.1 });
          } else {
            target.scrollIntoView({
              behavior: prefersReducedMotion ? "auto" : "smooth",
            });
          }
        } else if (hash === "#hero") {
          if (lenis && !prefersReducedMotion) {
            lenis.scrollTo(0, { duration: 1.1 });
          } else {
            window.scrollTo({
              top: 0,
              behavior: prefersReducedMotion ? "auto" : "smooth",
            });
          }
        }
      } else {
        navigateWithWave(hash === "#hero" ? "/" : `/${hash}`);
      }
    },
    [closeCommandPalette, lenis, navigateWithWave, pathname]
  );

  const navigateRoute = useCallback(
    (href: string) => {
      closeCommandPalette();
      navigateWithWave(href);
    },
    [closeCommandPalette, navigateWithWave]
  );

  const handleCopyEmail = useCallback(async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(EMAIL);
      } else {
        const temp = document.createElement("textarea");
        temp.value = EMAIL;
        temp.style.position = "fixed";
        temp.style.opacity = "0";
        document.body.appendChild(temp);
        temp.select();
        document.execCommand("copy");
        document.body.removeChild(temp);
      }
    } catch {
      // Ignore if clipboard blocked
    }

    setCopiedEmail(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopiedEmail(false), 2500);
  }, []);

  const handleResume = useCallback(
    async (fromCli = false) => {
      try {
        const res = await fetch("/resume.pdf", { method: "HEAD" });
        if (res.ok) {
          const link = document.createElement("a");
          link.href = "/resume.pdf";
          link.download = "Himanshu-Tanwar-Resume.pdf";
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);

          appendTerminalOutput(fromCli ? "resume" : "Download Resume", [
            { text: "[OK] Initiating /resume.pdf download...", tone: "cyan" },
          ]);
          return;
        }
      } catch {
        // Fall through to missing resume notice
      }

      appendTerminalOutput(fromCli ? "resume" : "Download Resume", [
        {
          text: `Resume PDF not yet uploaded — email ${EMAIL}`,
          tone: "muted",
        },
      ]);
    },
    [appendTerminalOutput]
  );

  const executeCliCommand = useCallback(
    async (rawCmd: string): Promise<boolean> => {
      const trimmed = rawCmd.trim();
      const cmd = trimmed.toLowerCase();
      if (!cmd) return false;

      const isThemeCmd = cmd === "theme" || cmd.startsWith("theme ");
      const isKnown =
        cmd === "help" ||
        cmd === "whoami" ||
        isThemeCmd ||
        cmd === "stack" ||
        cmd === "stack --ai" ||
        cmd === "stack --all" ||
        cmd === "projects" ||
        cmd === "projects --list" ||
        cmd === "music --toggle" ||
        cmd === "music --next" ||
        cmd === "music --prev" ||
        cmd === "contact --copy" ||
        cmd === "resume" ||
        cmd === "clear";

      if (!isKnown) return false;

      playClickSound();
      setCommandHistory((prev) =>
        prev[prev.length - 1] === trimmed ? prev : [...prev, trimmed]
      );
      setHistoryCursor(-1);
      setQuery("");

      if (cmd === "clear") {
        setTerminalEntries([]);
        return true;
      }

      if (cmd === "help") {
        appendTerminalOutput(trimmed, [
          { text: "help             Show available CLI commands", tone: "cyan" },
          { text: "whoami           Display engineer dossier & status" },
          { text: "theme --list     List all 6 portfolio themes & flags", tone: "cyan" },
          { text: "theme --<name>   Switch theme (chrome|amber|mint|mercury|crimson|daylight)" },
          { text: "theme --next     Cycle to next theme (--random also supported)" },
          { text: "stack --ai       List AI & ML engineering stack" },
          { text: "stack --all      List full AI, Web & Systems stack" },
          { text: "projects --list  List systems with case study links" },
          { text: "music --toggle   Play or pause audio capsule" },
          { text: "music --next     Advance to next playlist track" },
          { text: "contact --copy   Copy hitanwar@hotmail.com to clipboard" },
          { text: "resume           Download /resume.pdf" },
          { text: "clear            Clear terminal console output" },
        ]);
        return true;
      }

      if (isThemeCmd) {
        const arg = cmd.slice(5).trim();
        if (!arg || arg === "--list" || arg === "list") {
          appendTerminalOutput(
            trimmed,
            THEMES.map((t) => {
              const marker = t.id === theme ? "*" : " ";
              const mode = t.isLight ? "LIGHT" : "DARK ";
              const flagCol = t.cliFlag.padEnd(11, " ");
              const nameCol = t.name.padEnd(25, " ");
              return {
                text: `${marker} ${flagCol} ${nameCol} ${t.accent}  [${mode}]`,
                tone: t.id === theme ? ("cyan" as const) : ("default" as const),
              };
            })
          );
          return true;
        }

        if (arg === "--next" || arg === "next") {
          const nextId = getNextThemeId(theme);
          const nextConfig = THEME_MAP[nextId];
          setTheme(nextId);
          appendTerminalOutput(trimmed, [
            {
              text: `[THEME] Active palette -> ${nextConfig.name} (${nextConfig.cliFlag})`,
              tone: "cyan",
            },
          ]);
          return true;
        }

        if (arg === "--random" || arg === "random") {
          const candidates = THEMES.filter((t) => t.id !== theme);
          const picked =
            candidates[Math.floor(Math.random() * candidates.length)] ??
            THEMES[0];
          setTheme(picked.id);
          appendTerminalOutput(trimmed, [
            {
              text: `[THEME] Active palette -> ${picked.name} (${picked.cliFlag})`,
              tone: "cyan",
            },
          ]);
          return true;
        }

        const resolvedId = resolveThemeInput(arg);
        if (resolvedId) {
          const resolvedConfig = THEME_MAP[resolvedId];
          setTheme(resolvedId);
          appendTerminalOutput(trimmed, [
            {
              text: `[THEME] Active palette -> ${resolvedConfig.name} (${resolvedConfig.cliFlag})`,
              tone: "cyan",
            },
          ]);
          return true;
        }

        appendTerminalOutput(trimmed, [
          {
            text: `[ERR] Unknown theme flag "${arg}".`,
            tone: "error",
          },
          {
            text: "Valid flags: --chrome, --amber, --mint, --mercury, --crimson, --daylight, --next, --random, --list",
            tone: "muted",
          },
        ]);
        return true;
      }

      if (cmd === "whoami") {
        appendTerminalOutput(trimmed, [
          {
            text: "Himanshu Tanwar · AI Engineer · India (IST)",
            tone: "cyan",
          },
          {
            text: "DeepLearning.AI × Stanford Online ML Specialization",
          },
          {
            text: "Building planetary CV (VYOM), LLM gateways (SPARC), and C++ TensorRT INT8 pipelines (OPTIC)",
            tone: "muted",
          },
          { text: "Status: AVAILABLE", tone: "cyan" },
        ]);
        return true;
      }

      if (cmd === "stack" || cmd === "stack --ai") {
        appendTerminalOutput(trimmed, [
          {
            text: "AI & ML: Python, PyTorch, Scikit-Learn, NumPy, Pandas, Matplotlib, Plotly, Anaconda",
            tone: "cyan",
          },
          {
            text: "Tip: run `stack --all` for Full-Stack & Systems layers.",
            tone: "muted",
          },
        ]);
        return true;
      }

      if (cmd === "stack --all") {
        appendTerminalOutput(trimmed, [
          {
            text: "AI & ML:         Python, PyTorch, Scikit-Learn, NumPy, Pandas, Matplotlib, Plotly, Anaconda",
            tone: "cyan",
          },
          {
            text: "Full-Stack:      Next.js, React, React Native, Node.js, Streamlit, HTML5, CSS3",
          },
          {
            text: "Systems & Cloud: Firebase, Supabase, SQLite, Docker, Git, GitHub Actions, Vercel, Figma, Framer",
            tone: "muted",
          },
        ]);
        return true;
      }

      if (cmd === "projects" || cmd === "projects --list") {
        appendTerminalOutput(
          trimmed,
          PROJECTS.map((p) => ({
            text: `${p.number} ${p.title} [${
              p.slug === "vyom"
                ? "ISRO / SIH 2026"
                : p.slug === "sparc"
                  ? "LLM Gateway"
                  : p.slug === "sanctuary"
                    ? "Wellness AI"
                    : p.slug === "saksham"
                      ? "Safety EdTech"
                      : "TensorRT INT8 · IN PROGRESS"
            }]`,
            tone: p.status === "IN PROGRESS" ? "cyan" : "default",
            link: { label: `/work/${p.slug}`, href: `/work/${p.slug}` },
            secondaryLink: p.githubUrl
              ? { label: "GitHub ↗", href: p.githubUrl }
              : undefined,
          }))
        );
        return true;
      }

      if (cmd === "music --toggle") {
        const nextState = !isPlaying;
        togglePlay();
        appendTerminalOutput(trimmed, [
          {
            text: `[AUDIO] ${nextState ? "PLAYING" : "PAUSED"}: ${
              currentTrack?.title ?? "No tracks loaded"
            }`,
            tone: "cyan",
          },
        ]);
        return true;
      }

      if (cmd === "music --next") {
        const nextIdx =
          playlist.length > 0 ? (currentTrackIndex + 1) % playlist.length : 0;
        const nextTitle = playlist[nextIdx]?.title ?? "Track";
        nextTrack();
        appendTerminalOutput(trimmed, [
          { text: `[AUDIO] NEXT -> ${nextTitle}`, tone: "cyan" },
        ]);
        return true;
      }

      if (cmd === "music --prev") {
        const prevIdx =
          playlist.length > 0
            ? (currentTrackIndex - 1 + playlist.length) % playlist.length
            : 0;
        const prevTitle = playlist[prevIdx]?.title ?? "Track";
        prevTrack();
        appendTerminalOutput(trimmed, [
          { text: `[AUDIO] PREV -> ${prevTitle}`, tone: "cyan" },
        ]);
        return true;
      }

      if (cmd === "contact --copy") {
        await handleCopyEmail();
        appendTerminalOutput(trimmed, [
          { text: `[OK] ${EMAIL} copied to clipboard`, tone: "cyan" },
        ]);
        return true;
      }

      if (cmd === "resume") {
        await handleResume(true);
        return true;
      }

      return false;
    },
    [
      appendTerminalOutput,
      currentTrack?.title,
      currentTrackIndex,
      handleCopyEmail,
      handleResume,
      isPlaying,
      nextTrack,
      playlist,
      prevTrack,
      setTheme,
      theme,
      togglePlay,
    ]
  );

  const actions = useMemo<PaletteAction[]>(() => {
    const navActions: PaletteAction[] = [
      {
        id: "nav-hero",
        group: "NAVIGATION",
        label: "Jump to Top / Hero",
        hint: "#hero",
        keywords: "hero top portrait home",
        icon: <Compass className="h-3.5 w-3.5" />,
      },
      {
        id: "nav-work",
        group: "NAVIGATION",
        label: "Selected Work",
        hint: "#work",
        keywords: "work projects portfolio vyom sparc optic",
        icon: <Compass className="h-3.5 w-3.5" />,
      },
      {
        id: "nav-about",
        group: "NAVIGATION",
        label: "About & Capabilities",
        hint: "#about",
        keywords: "about skills dossier bio capabilities ist",
        icon: <Compass className="h-3.5 w-3.5" />,
      },
      {
        id: "nav-contact",
        group: "NAVIGATION",
        label: "Contact / Liquid Footer",
        hint: "#contact",
        keywords: "contact footer email talk",
        icon: <Compass className="h-3.5 w-3.5" />,
      },
      {
        id: "nav-explore",
        group: "NAVIGATION",
        label: "Explore / GitHub Profile",
        hint: "/explore",
        badge: "PROFILE",
        keywords: "explore github profile contributions stats sanctuary saksham",
        icon: <ArrowUpRight className="h-3.5 w-3.5" />,
      },
      ...PROJECTS.map((p) => ({
        id: `case-${p.slug}`,
        group: "NAVIGATION" as const,
        label: `Open Case Study: ${p.title}`,
        hint: `/work/${p.slug}`,
        badge: p.status === "IN PROGRESS" ? "LAB" : p.number,
        keywords: `${p.title} ${p.subtitle} ${p.tags.join(" ")} case study`,
        icon: <ArrowUpRight className="h-3.5 w-3.5" />,
      })),
    ];

    const themeActions: PaletteAction[] = [
      ...THEMES.map((t) => ({
        id: `theme-${t.id}`,
        group: "APPEARANCE // THEMES" as const,
        label: t.name,
        subtitle: t.tagline,
        hint: `theme ${t.cliFlag}`,
        badge: t.id === theme ? "ACTIVE" : t.isLight ? "LIGHT" : undefined,
        keywords: `theme appearance color palette ${t.id} ${t.name} ${t.tagline} ${t.aliases.join(" ")}`,
        icon: (
          <span
            aria-hidden="true"
            className="inline-flex items-center -space-x-1"
          >
            <span
              className="h-2.5 w-2.5 rounded-full border border-[var(--border-chrome-strong)]"
              style={{ backgroundColor: t.bg }}
            />
            <span
              className="h-2.5 w-2.5 rounded-full border border-[var(--border-chrome-strong)]"
              style={{ backgroundColor: t.surface }}
            />
            <span
              className="h-2.5 w-2.5 rounded-full border border-[var(--border-chrome-strong)]"
              style={{ backgroundColor: t.accent }}
            />
          </span>
        ),
      })),
      {
        id: "theme-cycle",
        group: "APPEARANCE // THEMES",
        label: "Cycle Next Theme",
        subtitle: "Step through all 6 curated palettes",
        hint: "theme --next",
        keywords: "theme cycle next switch palette appearance",
        icon: <Palette className="h-3.5 w-3.5" />,
      },
    ];

    const systemActions: PaletteAction[] = [
      {
        id: "system-recruiter",
        group: "SYSTEM & AUDIO",
        label: "Toggle Recruiter Mode",
        hint: recruiterMode ? "Switch to Studio View" : "Executive Resume View",
        badge: recruiterMode ? "ACTIVE" : "OFF",
        keywords: "recruiter resume executive mode studio cv view",
        icon: <Compass className="h-3.5 w-3.5" />,
      },
      {
        id: "audio-toggle",
        group: "SYSTEM & AUDIO",
        label: isPlaying ? "Pause Music" : "Play Music",
        hint: currentTrack?.title,
        badge: isPlaying ? "PLAYING" : "PAUSED",
        keywords: "music play pause audio track song capsule",
        icon: isPlaying ? (
          <Pause className="h-3.5 w-3.5" />
        ) : (
          <Play className="h-3.5 w-3.5" />
        ),
      },
      {
        id: "audio-next",
        group: "SYSTEM & AUDIO",
        label: "Next Track",
        keywords: "music next track skip forward",
        icon: <SkipForward className="h-3.5 w-3.5" />,
      },
      {
        id: "audio-prev",
        group: "SYSTEM & AUDIO",
        label: "Previous Track",
        keywords: "music previous track back",
        icon: <SkipBack className="h-3.5 w-3.5" />,
      },
      ...playlist.map((track, idx) => ({
        id: `track-${idx}`,
        group: "SYSTEM & AUDIO" as const,
        label: `Play Track: ${track.title}`,
        hint: track.artist,
        badge:
          idx === currentTrackIndex
            ? isPlaying
              ? "ACTIVE"
              : "SELECTED"
            : String(idx + 1).padStart(2, "0"),
        keywords: `music track play ${track.title} ${track.artist}`,
        icon: <Music2 className="h-3.5 w-3.5" />,
      })),
    ];

    const resourceActions: PaletteAction[] = [
      {
        id: "res-resume",
        group: "RESOURCES & LINKS",
        label: "Download Resume",
        hint: "/resume.pdf",
        keywords: "resume cv pdf download",
        icon: <FileDown className="h-3.5 w-3.5" />,
      },
      {
        id: "res-copy-email",
        group: "RESOURCES & LINKS",
        label: `Copy Email (${EMAIL})`,
        badge: copiedEmail ? "COPIED ✓" : "COPY",
        keywords: "email copy contact hitanwar hotmail",
        icon: copiedEmail ? (
          <Check className="h-3.5 w-3.5 text-[var(--accent)]" />
        ) : (
          <Copy className="h-3.5 w-3.5" />
        ),
      },
      {
        id: "res-credential",
        group: "RESOURCES & LINKS",
        label: "Verify DeepLearning.AI × Stanford Online Credential",
        hint: "Certificate",
        keywords: "credential certificate stanford deeplearning andrew ng ml",
        icon: <Award className="h-3.5 w-3.5" />,
      },
      {
        id: "res-github",
        group: "RESOURCES & LINKS",
        label: "Open GitHub",
        hint: "tanwar21-code",
        keywords: "github code repos open",
        icon: <Code2 className="h-3.5 w-3.5" />,
      },
      {
        id: "res-linkedin",
        group: "RESOURCES & LINKS",
        label: "Open LinkedIn",
        hint: "himanshu-tanwar-ai",
        keywords: "linkedin profile social open",
        icon: <Globe className="h-3.5 w-3.5" />,
      },
      {
        id: "res-instagram",
        group: "RESOURCES & LINKS",
        label: "Open Instagram",
        hint: "@hi_tanwar",
        keywords: "instagram social open",
        icon: <ArrowUpRight className="h-3.5 w-3.5" />,
      },
    ];

    return [...navActions, ...themeActions, ...systemActions, ...resourceActions];
  }, [
    copiedEmail,
    currentTrack?.title,
    currentTrackIndex,
    isPlaying,
    playlist,
    recruiterMode,
    theme,
  ]);

  const executeAction = useCallback(
    async (actionId: string) => {
      if (actionId === "theme-cycle") {
        const nextId = getNextThemeId(theme);
        const nextConfig = THEME_MAP[nextId];
        cycleTheme();
        appendTerminalOutput("theme --next", [
          {
            text: `[THEME] Active palette -> ${nextConfig.name}`,
            tone: "cyan",
          },
        ]);
        return;
      }

      if (actionId.startsWith("theme-")) {
        const targetId = resolveThemeInput(actionId.slice(6));
        if (targetId) {
          const targetConfig = THEME_MAP[targetId];
          setTheme(targetId);
          appendTerminalOutput(`theme ${targetConfig.cliFlag}`, [
            {
              text: `[THEME] Active palette -> ${targetConfig.name}`,
              tone: "cyan",
            },
          ]);
        }
        return;
      }

      if (actionId === "system-recruiter") {
        if (pathname !== "/") {
          setRecruiterMode(true);
          return navigateRoute("/");
        }
        toggleRecruiterMode();
        closeCommandPalette();
        return;
      }
      if (actionId === "nav-hero") {
        setRecruiterMode(false);
        return scrollToSection("#hero");
      }
      if (actionId === "nav-work") {
        setRecruiterMode(false);
        return scrollToSection("#work");
      }
      if (actionId === "nav-about") {
        setRecruiterMode(false);
        return scrollToSection("#about");
      }
      if (actionId === "nav-contact") {
        setRecruiterMode(false);
        return scrollToSection("#contact");
      }
      if (actionId === "nav-explore") return navigateRoute("/explore");

      if (actionId.startsWith("case-")) {
        const slug = actionId.slice(5);
        return navigateRoute(`/work/${slug}`);
      }

      if (actionId === "audio-toggle") return togglePlay();
      if (actionId === "audio-next") return nextTrack();
      if (actionId === "audio-prev") return prevTrack();

      if (actionId.startsWith("track-")) {
        const idx = Number.parseInt(actionId.slice(6), 10);
        if (Number.isFinite(idx)) selectTrack(idx);
        return;
      }

      if (actionId === "res-resume") return handleResume(false);
      if (actionId === "res-copy-email") return handleCopyEmail();

      if (actionId === "res-credential") {
        window.open(CREDENTIAL_URL, "_blank", "noopener,noreferrer");
        closeCommandPalette();
        return;
      }
      if (actionId === "res-github") {
        window.open(
          "https://github.com/tanwar21-code",
          "_blank",
          "noopener,noreferrer"
        );
        closeCommandPalette();
        return;
      }
      if (actionId === "res-linkedin") {
        window.open(
          "https://www.linkedin.com/in/himanshu-tanwar-ai",
          "_blank",
          "noopener,noreferrer"
        );
        closeCommandPalette();
        return;
      }
      if (actionId === "res-instagram") {
        window.open(
          "https://www.instagram.com/hi_tanwar",
          "_blank",
          "noopener,noreferrer"
        );
        closeCommandPalette();
      }
    },
    [
      appendTerminalOutput,
      closeCommandPalette,
      cycleTheme,
      handleCopyEmail,
      handleResume,
      navigateRoute,
      nextTrack,
      pathname,
      prevTrack,
      scrollToSection,
      selectTrack,
      setRecruiterMode,
      setTheme,
      theme,
      togglePlay,
      toggleRecruiterMode,
    ]
  );

  const filteredActions = useMemo(() => {
    if (!query.trim()) return actions;
    return actions.filter((a) =>
      fuzzyMatch(
        query,
        `${a.group} ${a.label} ${a.subtitle ?? ""} ${a.hint ?? ""} ${a.keywords}`
      )
    );
  }, [actions, query]);

  const clampedActiveIndex =
    filteredActions.length > 0
      ? Math.min(activeIndex, filteredActions.length - 1)
      : 0;

  const groupedActions = useMemo(() => {
    const groups: {
      group: ActionGroup;
      items: { action: PaletteAction; flatIndex: number }[];
    }[] = [];
    const order: ActionGroup[] = [
      "NAVIGATION",
      "APPEARANCE // THEMES",
      "SYSTEM & AUDIO",
      "RESOURCES & LINKS",
    ];
    let idxCounter = 0;
    for (const g of order) {
      const matching = filteredActions.filter((a) => a.group === g);
      if (matching.length > 0) {
        groups.push({
          group: g,
          items: matching.map((action) => ({
            action,
            flatIndex: idxCounter++,
          })),
        });
      }
    }
    return groups;
  }, [filteredActions]);

  const handleInputKeyDown = async (
    e: ReactKeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const trimmed = query.trim().toLowerCase();
      if (!trimmed) {
        setQuery("help");
        return;
      }
      const exactIdx = CLI_COMMANDS.findIndex((cmd) => cmd === trimmed);
      if (exactIdx >= 0) {
        const prefix = trimmed.split(" ")[0];
        const groupMatches = CLI_COMMANDS.filter((c) => c.startsWith(prefix));
        if (groupMatches.length > 1) {
          const curGroupIdx = groupMatches.indexOf(
            CLI_COMMANDS[exactIdx]
          );
          setQuery(groupMatches[(curGroupIdx + 1) % groupMatches.length]);
          return;
        }
      }
      const match = CLI_COMMANDS.find((cmd) => cmd.startsWith(trimmed));
      if (match) {
        setQuery(match);
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHistoryCursor(-1);
      if (filteredActions.length > 0) {
        setActiveIndex((prev) => (prev + 1) % filteredActions.length);
      }
      return;
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (
        (!query.trim() && clampedActiveIndex === 0 && commandHistory.length > 0) ||
        historyCursor >= 0
      ) {
        const nextCursor =
          historyCursor < 0
            ? commandHistory.length - 1
            : Math.max(0, historyCursor - 1);
        setHistoryCursor(nextCursor);
        setQuery(commandHistory[nextCursor] ?? "");
        return;
      }
      if (filteredActions.length > 0) {
        setActiveIndex(
          (prev) =>
            (prev - 1 + filteredActions.length) % filteredActions.length
        );
      }
      return;
    }

    if (e.key === "Enter") {
      e.preventDefault();
      const trimmed = query.trim();

      if (trimmed) {
        const ranCli = await executeCliCommand(trimmed);
        if (ranCli) return;
      }

      if (filteredActions.length > 0) {
        const selected = filteredActions[clampedActiveIndex];
        if (selected) {
          playClickSound();
          await executeAction(selected.id);
          return;
        }
      }

      if (trimmed) {
        setCommandHistory((prev) => [...prev, trimmed]);
        setQuery("");
        appendTerminalOutput(trimmed, [
          {
            text: `[ERR] Unknown command "${trimmed}". Type "help" for available commands.`,
            tone: "error",
          },
        ]);
      }
    }
  };

  if (!commandPaletteOpen) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette and Terminal"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          closeCommandPalette();
        }
      }}
      className="animate-palette-fade fixed inset-0 z-[9970] flex items-start justify-center px-4 pt-[8vh] sm:pt-[12vh]"
      style={{
        backgroundColor: "var(--overlay-backdrop)",
        backdropFilter: "blur(10px)",
        WebkitBackdropFilter: "blur(10px)",
      }}
    >
      <div
        className="relative flex w-[92vw] max-w-2xl flex-col overflow-hidden rounded-2xl"
        style={{
          backgroundColor: "var(--surface-modal)",
          backdropFilter: "blur(24px) saturate(160%)",
          WebkitBackdropFilter: "blur(24px) saturate(160%)",
          border: "1px solid var(--border-chrome-strong)",
          boxShadow:
            "inset 0 1px 0 var(--inset-specular), 0 28px 80px var(--shadow-ambient)",
        }}
      >
        {/* Razor-thin theme-accent top gradient hairline */}
        <div
          aria-hidden="true"
          className="h-[2px] w-full bg-gradient-to-r from-transparent via-[var(--accent)] to-transparent"
        />

        {/* Terminal Input Row */}
        <div className="flex items-center gap-3 border-b border-[var(--border-chrome)] px-4 py-3.5 sm:px-5">
          <Terminal className="h-4 w-4 shrink-0 text-[var(--accent)]" />
          <label htmlFor="cmd-palette-input" className="sr-only">
            Command input
          </label>
          <span className="shrink-0 font-mono text-xs font-medium text-[var(--accent)] drop-shadow-[0_0_8px_rgba(var(--accent-rgb),0.45)] sm:text-sm">
            himanshu@ai:~$
          </span>
          <input
            id="cmd-palette-input"
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
              setHistoryCursor(-1);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder="Type a command (theme --list, whoami, stack --ai) or search..."
            autoComplete="off"
            spellCheck={false}
            className="w-full bg-transparent font-mono text-xs text-[var(--text-ice)] placeholder-[var(--text-slate)]/70 focus:outline-none sm:text-sm"
          />

          {copiedEmail && (
            <span className="shrink-0 rounded-full border border-[var(--accent)]/40 bg-[var(--accent)]/12 px-2.5 py-0.5 font-mono text-[10px] tracking-wider text-[var(--accent)] uppercase">
              COPIED TO CLIPBOARD ✓
            </span>
          )}
        </div>

        {/* Inline Scrollable Terminal Output Console */}
        {terminalEntries.length > 0 && (
          <div
            ref={consoleRef}
            className="max-h-52 overflow-y-auto border-b border-[var(--border-chrome)] bg-[var(--bg-obsidian)]/80 px-4 py-3 font-mono text-xs sm:px-5"
          >
            <div className="flex flex-col gap-3">
              {terminalEntries.map((entry) => (
                <div key={entry.id} className="flex flex-col gap-1">
                  <div className="flex items-center gap-2 text-[var(--text-slate)]">
                    <span className="text-[var(--accent)]">himanshu@ai:~$</span>
                    <span className="text-[var(--text-ice)]">{entry.command}</span>
                  </div>
                  <div className="flex flex-col gap-1 pl-4">
                    {entry.lines.map((line, lineIdx) => (
                      <div
                        key={lineIdx}
                        className="flex flex-wrap items-center justify-between gap-2"
                      >
                        <span
                          className={`whitespace-pre-wrap ${
                            line.tone === "cyan"
                              ? "text-[var(--accent)]"
                              : line.tone === "error"
                                ? "text-[var(--status-error-text)]"
                                : line.tone === "muted"
                                  ? "text-[var(--text-slate)]"
                                  : "text-[var(--text-ice)]"
                          }`}
                        >
                          {line.text}
                        </span>

                        {(line.link || line.secondaryLink) && (
                          <span className="flex items-center gap-3 text-[11px]">
                            {line.link && (
                              <button
                                type="button"
                                onClick={() => navigateRoute(line.link!.href)}
                                className="text-[var(--accent)] underline underline-offset-2 hover:text-[var(--text-hover)]"
                              >
                                {line.link.label}
                              </button>
                            )}
                            {line.secondaryLink && (
                              <a
                                href={line.secondaryLink.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[var(--text-slate)] hover:text-[var(--text-ice)]"
                              >
                                {line.secondaryLink.label}
                              </a>
                            )}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Grouped Quick Actions List */}
        <div
          ref={listRef}
          className="max-h-[48vh] overflow-y-auto px-2 py-2 sm:px-3"
        >
          {groupedActions.length === 0 ? (
            <div className="px-4 py-8 text-center font-mono text-xs text-[var(--text-slate)]">
              No matching actions. Press{" "}
              <span className="text-[var(--accent)]">↵</span> to run CLI or type{" "}
              <span className="text-[var(--accent)]">help</span>.
            </div>
          ) : (
            <div className="flex flex-col gap-3 py-1">
              {groupedActions.map((group) => (
                <div key={group.group} className="flex flex-col gap-1">
                  <div className="px-3 py-1 font-mono text-[10px] tracking-[0.2em] text-[var(--text-slate)] uppercase">
                    {group.group}
                  </div>
                  {group.items.map(({ action, flatIndex }) => {
                    const isSelected = flatIndex === clampedActiveIndex;
                    return (
                      <button
                        key={action.id}
                        type="button"
                        data-action-index={flatIndex}
                        onMouseEnter={() => {
                          setActiveIndex(flatIndex);
                          playHoverSound();
                        }}
                        onClick={() => {
                          playClickSound();
                          void executeAction(action.id);
                        }}
                        className={`flex w-full items-center justify-between gap-3 rounded-lg border-l-2 px-3 py-2 text-left transition-colors duration-150 ${
                          isSelected
                            ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--text-ice)]"
                            : "border-transparent bg-transparent text-[var(--text-body)] hover:bg-[var(--surface-subtle)]"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={
                              isSelected
                                ? "text-[var(--accent)]"
                                : "text-[var(--text-slate)]"
                            }
                          >
                            {action.icon}
                          </span>
                          <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
                            <span className="truncate font-sans text-xs font-medium sm:text-sm">
                              {action.label}
                            </span>
                            {action.subtitle && (
                              <span className="truncate font-mono text-[10px] text-[var(--text-slate)]">
                                {action.subtitle}
                              </span>
                            )}
                          </span>
                        </span>

                        <span className="flex shrink-0 items-center gap-2">
                          {action.hint && (
                            <span className="hidden font-mono text-[11px] text-[var(--text-slate)] sm:inline">
                              {action.hint}
                            </span>
                          )}
                          {action.badge && (
                            <span
                              className={`rounded-full border px-2 py-0.5 font-mono text-[10px] tracking-wider uppercase ${
                                action.badge === "ON" ||
                                action.badge === "ACTIVE" ||
                                action.badge === "PLAYING" ||
                                action.badge === "COPIED ✓"
                                  ? "border-[var(--accent)]/50 bg-[var(--accent)]/15 text-[var(--accent)] shadow-[0_0_10px_rgba(var(--accent-rgb),0.2)]"
                                  : "border-[var(--border-chrome-strong)] bg-[var(--surface-subtle)] text-[var(--text-slate)]"
                              }`}
                            >
                              {action.badge}
                            </span>
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer Legend */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-chrome)] bg-[var(--bg-obsidian)]/55 px-4 py-2.5 font-mono text-[10px] tracking-[0.14em] text-[var(--text-slate)] uppercase sm:px-5">
          <span>↑↓ NAVIGATE · ↵ RUN · TAB COMPLETE · ESC CLOSE</span>
          <span className="text-[var(--accent)]">CLI READY</span>
        </div>
      </div>
    </div>
  );
}
