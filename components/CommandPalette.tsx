"use client";

import { useLenis } from "lenis/react";
import {
  ArrowUpRight,
  Check,
  Compass,
  Copy,
  FileDown,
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
import { BenchLed } from "@/components/bench/BenchPrimitives";
import { useLiquidTransition } from "@/components/LiquidTransition";
import { useSystem } from "@/context/SystemContext";
import { PROJECTS } from "@/data/projects";
import { playClickSound } from "@/lib/sound";

const EMAIL = "hitanwar@hotmail.com";

const CLI_COMMANDS = [
  "help",
  "goto --lightbox",
  "goto --tray",
  "goto --spec",
  "goto --contact",
  "goto --explore",
  "contact --copy",
  "resume",
  "clear",
] as const;

type ActionGroup = "STATION & ROUTE NAVIGATION" | "UTILITIES";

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
    tone?: "default" | "accent" | "muted" | "error";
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
 * Hardware Bench Terminal (Cmd+K / Ctrl+K):
 * Strictly scoped to station/route navigation, resume download, and copy email.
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

  useEffect(() => {
    if (consoleRef.current && terminalEntries.length > 0) {
      consoleRef.current.scrollTop = consoleRef.current.scrollHeight;
    }
  }, [terminalEntries]);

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
            lenis.scrollTo(target as HTMLElement, { duration: 0.95 });
          } else {
            target.scrollIntoView({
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
            { text: "[OK] Initiating /resume.pdf download...", tone: "accent" },
          ]);
          return;
        }
      } catch {
        // Fall through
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

      const isKnown = (CLI_COMMANDS as readonly string[]).includes(cmd);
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
          { text: "goto --lightbox  Jump to Station A (Lightbox)", tone: "accent" },
          { text: "goto --tray      Jump to Station B (Module Tray)" },
          { text: "goto --spec      Jump to Station D (Spec Plate)" },
          { text: "goto --contact   Jump to Station E (Contact Plate)" },
          { text: "goto --explore   Open /explore Probe Report" },
          { text: "contact --copy   Copy hitanwar@hotmail.com" },
          { text: "resume           Download /resume.pdf" },
          { text: "clear            Clear terminal output" },
        ]);
        return true;
      }

      if (cmd === "goto --lightbox") {
        setRecruiterMode(false);
        scrollToSection("#hero");
        return true;
      }
      if (cmd === "goto --tray") {
        setRecruiterMode(false);
        scrollToSection("#work");
        return true;
      }
      if (cmd === "goto --spec") {
        setRecruiterMode(false);
        scrollToSection("#about");
        return true;
      }
      if (cmd === "goto --contact") {
        setRecruiterMode(false);
        scrollToSection("#contact");
        return true;
      }
      if (cmd === "goto --explore") {
        navigateRoute("/explore");
        return true;
      }

      if (cmd === "contact --copy") {
        await handleCopyEmail();
        appendTerminalOutput(trimmed, [
          { text: `[OK] ${EMAIL} copied to clipboard`, tone: "accent" },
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
      handleCopyEmail,
      handleResume,
      navigateRoute,
      scrollToSection,
      setRecruiterMode,
    ]
  );

  const actions = useMemo<PaletteAction[]>(() => {
    const navActions: PaletteAction[] = [
      {
        id: "nav-hero",
        group: "STATION & ROUTE NAVIGATION",
        label: "Station A — Lightbox",
        hint: "#hero",
        keywords: "station a lightbox hero top",
        icon: <Compass className="h-3.5 w-3.5" />,
      },
      {
        id: "nav-work",
        group: "STATION & ROUTE NAVIGATION",
        label: "Station B — Module Tray & Dock Bay",
        hint: "#work",
        keywords: "station b c module tray dock work",
        icon: <Compass className="h-3.5 w-3.5" />,
      },
      {
        id: "nav-about",
        group: "STATION & ROUTE NAVIGATION",
        label: "Station D — Spec Plate & Credential",
        hint: "#about",
        keywords: "station d spec plate credential skills",
        icon: <Compass className="h-3.5 w-3.5" />,
      },
      {
        id: "nav-contact",
        group: "STATION & ROUTE NAVIGATION",
        label: "Station E — Contact Terminal",
        hint: "#contact",
        keywords: "station e contact email",
        icon: <Compass className="h-3.5 w-3.5" />,
      },
      {
        id: "nav-explore",
        group: "STATION & ROUTE NAVIGATION",
        label: "Explore / Probe Report",
        hint: "/explore",
        badge: "PROBE",
        keywords: "explore probe report github catalog",
        icon: <ArrowUpRight className="h-3.5 w-3.5" />,
      },
      ...PROJECTS.map((p) => ({
        id: `case-${p.slug}`,
        group: "STATION & ROUTE NAVIGATION" as const,
        label: `Case Study: ${p.title}`,
        hint: `/work/${p.slug}`,
        badge: p.number,
        keywords: `${p.title} ${p.subtitle} case study`,
        icon: <ArrowUpRight className="h-3.5 w-3.5" />,
      })),
    ];

    const utilityActions: PaletteAction[] = [
      {
        id: "system-recruiter",
        group: "UTILITIES",
        label: recruiterMode
          ? "Switch to Bench Studio View"
          : "Switch to Recruiter Datasheet",
        hint: "?mode=recruiter",
        badge: recruiterMode ? "ACTIVE" : "FLAT",
        keywords: "recruiter datasheet mode flat bench",
        icon: <Compass className="h-3.5 w-3.5" />,
      },
      {
        id: "res-resume",
        group: "UTILITIES",
        label: "Download Resume PDF",
        hint: "/resume.pdf",
        keywords: "resume cv pdf download",
        icon: <FileDown className="h-3.5 w-3.5" />,
      },
      {
        id: "res-copy-email",
        group: "UTILITIES",
        label: `Copy Email (${EMAIL})`,
        badge: copiedEmail ? "COPIED ✓" : "COPY",
        keywords: "email copy contact hitanwar",
        icon: copiedEmail ? (
          <Check className="h-3.5 w-3.5 text-[var(--bench-orange)]" />
        ) : (
          <Copy className="h-3.5 w-3.5" />
        ),
      },
    ];

    return [...navActions, ...utilityActions];
  }, [copiedEmail, recruiterMode]);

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
        return navigateRoute(`/work/${actionId.slice(5)}`);
      }
      if (actionId === "res-resume") return handleResume(false);
      if (actionId === "res-copy-email") return handleCopyEmail();
    },
    [
      closeCommandPalette,
      handleCopyEmail,
      handleResume,
      navigateRoute,
      pathname,
      scrollToSection,
      setRecruiterMode,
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
    const groups: {
      group: ActionGroup;
      items: { action: PaletteAction; flatIndex: number }[];
    }[] = [];
    const order: ActionGroup[] = ["STATION & ROUTE NAVIGATION", "UTILITIES"];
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
      const match = CLI_COMMANDS.find((cmd) => cmd.startsWith(trimmed));
      if (match) setQuery(match);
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
          (prev) => (prev - 1 + filteredActions.length) % filteredActions.length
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
            text: `[ERR] Unknown command "${trimmed}". Type "help".`,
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
      aria-label="Bench Hardware Terminal"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          closeCommandPalette();
        }
      }}
      className="animate-palette-fade fixed inset-0 z-[9970] flex items-start justify-center px-4 pt-[8vh] sm:pt-[12vh]"
      style={{
        backgroundColor: "var(--overlay-backdrop)",
        backdropFilter: "blur(6px)",
        WebkitBackdropFilter: "blur(6px)",
      }}
    >
      <div className="bench-surface-aluminum relative flex w-[92vw] max-w-2xl flex-col overflow-hidden rounded-xl border border-[var(--border-chrome-strong)]">
        {/* Hardware Terminal Header Bezel */}
        <div className="flex items-center justify-between border-b border-[var(--border-chrome)] bg-[var(--bench-carbon)] px-4 py-2 text-[#FBFAF7] sm:px-5">
          <div className="flex items-center gap-2.5">
            <BenchLed tone="orange" />
            <span className="font-mono text-[10px] font-semibold tracking-[0.18em] uppercase">
              HARDWARE TERMINAL // NAV · RESUME · EMAIL
            </span>
          </div>
          <span className="font-mono text-[10px] text-[#9E9C94]">ESC</span>
        </div>

        {/* Input Slot */}
        <div className="flex items-center gap-3 border-b border-[var(--border-chrome)] bg-[var(--bench-ceramic)] px-4 py-3 sm:px-5">
          <Terminal className="h-4 w-4 shrink-0 text-[var(--bench-orange)]" />
          <label htmlFor="cmd-palette-input" className="sr-only">
            Bench terminal command input
          </label>
          <span className="shrink-0 font-mono text-xs font-semibold text-[var(--bench-ink)] sm:text-sm">
            bench://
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
            placeholder="Navigate stations, download resume, or copy email (help)..."
            autoComplete="off"
            spellCheck={false}
            className="w-full bg-transparent font-mono text-xs text-[var(--bench-ink)] placeholder-[var(--bench-ink-muted)] focus:outline-none sm:text-sm"
          />

          {copiedEmail && (
            <span className="shrink-0 rounded border border-[var(--bench-orange)]/40 bg-[var(--bench-orange)]/12 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-[var(--bench-orange)] uppercase">
              COPIED ✓
            </span>
          )}
        </div>

        {/* Inline Output Console */}
        {terminalEntries.length > 0 && (
          <div
            ref={consoleRef}
            className="max-h-48 overflow-y-auto border-b border-[var(--border-chrome-strong)] bg-[var(--bench-carbon)] px-4 py-3 font-mono text-xs text-[#F2F0EA] sm:px-5"
          >
            <div className="flex flex-col gap-2.5">
              {terminalEntries.map((entry) => (
                <div key={entry.id} className="flex flex-col gap-1">
                  <div className="flex items-center gap-2 text-[#A8A69E]">
                    <span className="text-[var(--bench-orange)]">bench://</span>
                    <span className="text-[#FBFAF7]">{entry.command}</span>
                  </div>
                  <div className="flex flex-col gap-0.5 pl-4">
                    {entry.lines.map((line, lineIdx) => (
                      <span
                        key={lineIdx}
                        className={`whitespace-pre-wrap ${
                          line.tone === "accent"
                            ? "text-[var(--bench-phosphor-sage)]"
                            : line.tone === "error"
                              ? "text-[#FCA5A5]"
                              : line.tone === "muted"
                                ? "text-[#9E9C94]"
                                : "text-[#F2F0EA]"
                        }`}
                      >
                        {line.text}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quick Action Slots */}
        <div
          ref={listRef}
          className="max-h-[46vh] overflow-y-auto bg-[var(--bench-ceramic)] px-2 py-2 sm:px-3"
        >
          {groupedActions.length === 0 ? (
            <div className="px-4 py-6 text-center font-mono text-xs text-[var(--bench-ink-muted)]">
              No matching command. Press{" "}
              <span className="text-[var(--bench-orange)]">↵</span> or type{" "}
              <span className="text-[var(--bench-orange)]">help</span>.
            </div>
          ) : (
            <div className="flex flex-col gap-2.5 py-1">
              {groupedActions.map((group) => (
                <div key={group.group} className="flex flex-col gap-1">
                  <div className="px-3 py-1 font-mono text-[10px] tracking-[0.2em] text-[var(--bench-ink-muted)] uppercase">
                    {group.group}
                  </div>
                  {group.items.map(({ action, flatIndex }) => {
                    const isSelected = flatIndex === clampedActiveIndex;
                    return (
                      <button
                        key={action.id}
                        type="button"
                        data-action-index={flatIndex}
                        onMouseEnter={() => setActiveIndex(flatIndex)}
                        onClick={() => {
                          playClickSound();
                          void executeAction(action.id);
                        }}
                        className={`flex w-full items-center justify-between gap-3 rounded-lg border-l-2 px-3 py-2 text-left transition-colors duration-100 ${
                          isSelected
                            ? "border-[var(--bench-orange)] bg-[var(--bench-aluminum)]/60 text-[var(--bench-ink)]"
                            : "border-transparent bg-transparent text-[var(--text-body)] hover:bg-[var(--surface-subtle)]"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span
                            className={
                              isSelected
                                ? "text-[var(--bench-orange)]"
                                : "text-[var(--bench-ink-muted)]"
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
                            <span className="hidden font-mono text-[11px] text-[var(--bench-ink-muted)] sm:inline">
                              {action.hint}
                            </span>
                          )}
                          {action.badge && (
                            <span className="rounded border border-[var(--border-chrome-strong)] bg-[var(--bench-aluminum)]/55 px-2 py-0.5 font-mono text-[10px] tracking-wider text-[var(--bench-ink)] uppercase">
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

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-chrome)] bg-[var(--bench-aluminum)]/65 px-4 py-2 font-mono text-[10px] tracking-[0.14em] text-[var(--bench-ink-muted)] uppercase sm:px-5">
          <span>↑↓ SELECT · ↵ EXECUTE · A–E STATIONS · ←/→ STEP · ESC EXIT</span>
          <span className="font-semibold text-[var(--bench-orange)]">
            READY
          </span>
        </div>
      </div>
    </div>
  );
}
