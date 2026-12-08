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
import { playClickSound, playHoverSound } from "@/lib/sound";

const EMAIL = "hitanwar@hotmail.com";
const CREDENTIAL_URL =
  "https://www.deeplearning.ai/certificates/670a656f-ff77-4d80-8c19-d05639e821dd?usp=sharing";

const CLI_COMMANDS = [
  "help",
  "whoami",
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

type ActionGroup = "NAVIGATION" | "SYSTEM & AUDIO" | "RESOURCES & LINKS";

type PaletteAction = {
  id: string;
  group: ActionGroup;
  label: string;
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
 * Global Obsidian & Liquid Chrome Command Palette & Native Terminal Overlay
 * activated via Cmd+K / Ctrl+K or the Navbar ⌘K chip.
 */
export function CommandPalette(): ReactNode {
  const pathname = usePathname();
  const lenis = useLenis();
  const { navigateWithWave } = useLiquidTransition();
  const {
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

      const isKnown =
        cmd === "help" ||
        cmd === "whoami" ||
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
          { text: "stack --ai       List AI & ML engineering stack" },
          { text: "stack --all      List full AI, Web & Systems stack" },
          { text: "projects --list  List systems with case study links" },
          { text: "music --toggle   Play or pause Liquid Chrome Capsule" },
          { text: "music --next     Advance to next playlist track" },
          { text: "contact --copy   Copy hitanwar@hotmail.com to clipboard" },
          { text: "resume           Download /resume.pdf" },
          { text: "clear            Clear terminal console output" },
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
          <Check className="h-3.5 w-3.5 text-[#38BDF8]" />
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

    return [...navActions, ...systemActions, ...resourceActions];
  }, [
    copiedEmail,
    currentTrack?.title,
    currentTrackIndex,
    isPlaying,
    playlist,
    recruiterMode,
  ]);

  const executeAction = useCallback(
    async (actionId: string) => {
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
      closeCommandPalette,
      handleCopyEmail,
      handleResume,
      navigateRoute,
      nextTrack,
      pathname,
      prevTrack,
      scrollToSection,
      selectTrack,
      setRecruiterMode,
      togglePlay,
      toggleRecruiterMode,
    ]
  );

  const filteredActions = useMemo(() => {
    if (!query.trim()) return actions;
    return actions.filter((a) =>
      fuzzyMatch(query, `${a.group} ${a.label} ${a.hint ?? ""} ${a.keywords}`)
    );
  }, [actions, query]);

  const clampedActiveIndex =
    filteredActions.length > 0
      ? Math.min(activeIndex, filteredActions.length - 1)
      : 0;

  const groupedActions = useMemo(() => {
    const groups: { group: ActionGroup; items: { action: PaletteAction; flatIndex: number }[] }[] = [];
    const order: ActionGroup[] = [
      "NAVIGATION",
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
        backgroundColor: "rgba(11, 12, 16, 0.72)",
        backdropFilter: "blur(10px)",
        WebkitBackdropFilter: "blur(10px)",
      }}
    >
      <div
        className="relative flex w-[92vw] max-w-2xl flex-col overflow-hidden rounded-2xl"
        style={{
          backgroundColor: "rgba(22, 24, 31, 0.88)",
          backdropFilter: "blur(24px) saturate(160%)",
          WebkitBackdropFilter: "blur(24px) saturate(160%)",
          border: "1px solid rgba(244, 246, 250, 0.14)",
          boxShadow:
            "inset 0 1px 0 rgba(255, 255, 255, 0.1), 0 28px 80px rgba(0, 0, 0, 0.65)",
        }}
      >
        {/* Razor-thin #38BDF8 top accent gradient hairline */}
        <div
          aria-hidden="true"
          className="h-[2px] w-full bg-gradient-to-r from-transparent via-[#38BDF8] to-transparent"
        />

        {/* Terminal Input Row */}
        <div className="flex items-center gap-3 border-b border-[rgba(244,246,250,0.08)] px-4 py-3.5 sm:px-5">
          <Terminal className="h-4 w-4 shrink-0 text-[#38BDF8]" />
          <label htmlFor="cmd-palette-input" className="sr-only">
            Command input
          </label>
          <span className="shrink-0 font-mono text-xs font-medium text-[#38BDF8] drop-shadow-[0_0_8px_rgba(56,189,248,0.45)] sm:text-sm">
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
            placeholder="Type a command (whoami, stack --ai, projects --list) or search..."
            autoComplete="off"
            spellCheck={false}
            className="w-full bg-transparent font-mono text-xs text-[#F4F6FA] placeholder-[#8E95A5]/70 focus:outline-none sm:text-sm"
          />

          {copiedEmail && (
            <span className="shrink-0 rounded-full border border-[#38BDF8]/40 bg-[#38BDF8]/12 px-2.5 py-0.5 font-mono text-[10px] tracking-wider text-[#38BDF8] uppercase">
              COPIED TO CLIPBOARD ✓
            </span>
          )}
        </div>

        {/* Inline Scrollable Terminal Output Console */}
        {terminalEntries.length > 0 && (
          <div
            ref={consoleRef}
            className="max-h-52 overflow-y-auto border-b border-[rgba(244,246,250,0.08)] bg-[#0B0C10]/80 px-4 py-3 font-mono text-xs sm:px-5"
          >
            <div className="flex flex-col gap-3">
              {terminalEntries.map((entry) => (
                <div key={entry.id} className="flex flex-col gap-1">
                  <div className="flex items-center gap-2 text-[#8E95A5]">
                    <span className="text-[#38BDF8]">himanshu@ai:~$</span>
                    <span className="text-[#F4F6FA]">{entry.command}</span>
                  </div>
                  <div className="flex flex-col gap-1 pl-4">
                    {entry.lines.map((line, lineIdx) => (
                      <div
                        key={lineIdx}
                        className="flex flex-wrap items-center justify-between gap-2"
                      >
                        <span
                          className={
                            line.tone === "cyan"
                              ? "text-[#38BDF8]"
                              : line.tone === "error"
                                ? "text-[#F87171]"
                                : line.tone === "muted"
                                  ? "text-[#8E95A5]"
                                  : "text-[#F4F6FA]"
                          }
                        >
                          {line.text}
                        </span>

                        {(line.link || line.secondaryLink) && (
                          <span className="flex items-center gap-3 text-[11px]">
                            {line.link && (
                              <button
                                type="button"
                                onClick={() => navigateRoute(line.link!.href)}
                                className="text-[#38BDF8] underline underline-offset-2 hover:text-white"
                              >
                                {line.link.label}
                              </button>
                            )}
                            {line.secondaryLink && (
                              <a
                                href={line.secondaryLink.href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[#8E95A5] hover:text-[#F4F6FA]"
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
            <div className="px-4 py-8 text-center font-mono text-xs text-[#8E95A5]">
              No matching actions. Press{" "}
              <span className="text-[#38BDF8]">↵</span> to run CLI or type{" "}
              <span className="text-[#38BDF8]">help</span>.
            </div>
          ) : (
            <div className="flex flex-col gap-3 py-1">
              {groupedActions.map((group) => (
                <div key={group.group} className="flex flex-col gap-1">
                  <div className="px-3 py-1 font-mono text-[10px] tracking-[0.2em] text-[#8E95A5] uppercase">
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
                            ? "border-[#38BDF8] bg-[#38BDF8]/10 text-[#F4F6FA]"
                            : "border-transparent bg-transparent text-[#CBD5E1] hover:bg-white/[0.03]"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={
                              isSelected ? "text-[#38BDF8]" : "text-[#8E95A5]"
                            }
                          >
                            {action.icon}
                          </span>
                          <span className="truncate font-sans text-xs font-medium sm:text-sm">
                            {action.label}
                          </span>
                        </span>

                        <span className="flex shrink-0 items-center gap-2">
                          {action.hint && (
                            <span className="hidden font-mono text-[11px] text-[#8E95A5] sm:inline">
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
                                  ? "border-[#38BDF8]/50 bg-[#38BDF8]/15 text-[#38BDF8]"
                                  : "border-[rgba(244,246,250,0.12)] bg-white/[0.04] text-[#8E95A5]"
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
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[rgba(244,246,250,0.08)] bg-[#0B0C10]/55 px-4 py-2.5 font-mono text-[10px] tracking-[0.14em] text-[#8E95A5] uppercase sm:px-5">
          <span>↑↓ NAVIGATE · ↵ RUN · TAB COMPLETE · ESC CLOSE</span>
          <span className="text-[#38BDF8]">CLI READY</span>
        </div>
      </div>
    </div>
  );
}
