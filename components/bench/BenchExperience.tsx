"use client";

import { copyContact } from "./copyContact";

import { useLenis } from "lenis/react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUpRight,
  Layers,
  ShieldAlert,
  X,
} from "lucide-react";
import {
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { BenchCanvas } from "@/components/bench/BenchCanvas";
import type { DockScreenAction } from "@/components/bench/ModuleTrayAndDock";
import type { ContactPassAction } from "@/components/bench/SpecAndContactMeshes";
import { EngravedLabel, MachinedPanel } from "@/components/bench/BenchPrimitives";
import { ContactPlateSection } from "@/components/bench/ContactPlateSection";
import { SpecPlateSection } from "@/components/bench/SpecPlateSection";
import {
  BENCH_STATIONS,
  type BenchQualityTier,
  type BenchStationId,
  KEYBOARD_STATION_ORDER,
  SCROLL_STATION_ORDER,
  type ScrollStationId,
  type SpecInspectMode,
} from "@/components/bench/stations";
import { TransitionLink } from "@/components/LiquidTransition";
import { ProjectSimulator } from "@/components/simulators/ProjectSimulator";
import { PROJECTS, type Project } from "@/data/projects";
import {
  CONTACT_IDENTITY,
  CREDENTIAL_URL,
  TEARDOWN_LAYERS,
} from "@/data/teardown";

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const MOBILE_OR_TOUCH_QUERY = "(max-width: 767px), (pointer: coarse)";

function subscribeMedia(query: string) {
  return (callback: () => void): (() => void) => {
    const mq = window.matchMedia(query);
    mq.addEventListener("change", callback);
    return () => mq.removeEventListener("change", callback);
  };
}

function getMediaSnapshot(query: string): boolean {
  return window.matchMedia(query).matches;
}

function getServerFalseSnapshot(): boolean {
  return false;
}

/**
 * Primary Silicon Bench Studio Experience:
 * - Station A: Lightbox with 1:1 circular X-ray reveal (zero zoom, zero magnifier)
 * - Station B: Unobstructed 5-bay CNC Module Tray with compact top selector strip
 * - Station C: Big 3D Docked Screen with full project specs; clicking Explore opens
 *              explanatory Challenge/Architecture text + playable simulator console
 * - Station D: Spec Plate, Foil Credential, Milestones & Resume Tray
 * - Station E: Contact Terminal Plate
 */
export function BenchExperience(): ReactNode {
  const prefersReducedMotion = useSyncExternalStore(
    subscribeMedia(REDUCED_MOTION_QUERY),
    () => getMediaSnapshot(REDUCED_MOTION_QUERY),
    getServerFalseSnapshot
  );
  const isMobileOrTouch = useSyncExternalStore(
    subscribeMedia(MOBILE_OR_TOUCH_QUERY),
    () => getMediaSnapshot(MOBILE_OR_TOUCH_QUERY),
    getServerFalseSnapshot
  );

  const qualityTier: BenchQualityTier = prefersReducedMotion
    ? "reduced-motion"
    : isMobileOrTouch
      ? "mobile-low"
      : "desktop-high";

  const [scrollStation, setScrollStation] =
    useState<ScrollStationId>("lightbox");
  const [hoveredSlug, setHoveredSlug] = useState<Project["slug"] | null>(null);
  const [dockedSlug, setDockedSlug] = useState<Project["slug"] | null>(null);
  const [exploreOpen, setExploreOpen] = useState(false);
  const [activeQueryIdx, setActiveQueryIdx] = useState(0);
  const [hoveredDockAction, setHoveredDockAction] =
    useState<DockScreenAction | null>(null);
  const [workstationReady, setWorkstationReady] = useState(false);
  const [cameraInFlight, setCameraInFlight] = useState(false);
  const [emailCopied, setEmailCopied] = useState(false);
  const [certHovered, setCertHovered] = useState(false);
  const [clipHovered, setClipHovered] = useState(false);
  const [teardownHovered, setTeardownHovered] = useState(false);
  const [hoveredTeardownLayer, setHoveredTeardownLayer] = useState<number | null>(
    null
  );
  const [selectedTeardownLayer, setSelectedTeardownLayer] = useState(4);
  const [specInspectMode, setSpecInspectMode] =
    useState<SpecInspectMode>("none");
  const [hoveredContactAction, setHoveredContactAction] =
    useState<ContactPassAction | null>(null);
  const [hoveredScaleStation, setHoveredScaleStation] =
    useState<BenchStationId | null>(null);

  const activeTeardownLayer = hoveredTeardownLayer ?? selectedTeardownLayer;

  const sectionRefs = useRef<Partial<Record<ScrollStationId, HTMLElement>>>({});
  const pointerRef = useRef({ x: 0, y: 0 });
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const programmaticScrollUntilRef = useRef(0);
  const targetStationRef = useRef<BenchStationId>("lightbox");
  const lenis = useLenis();

  const targetStation: BenchStationId =
    dockedSlug && scrollStation === "tray" ? "dock" : scrollStation;

  useEffect(() => {
    targetStationRef.current = targetStation;
  }, [targetStation]);

  const dockedProject = useMemo(
    () =>
      dockedSlug ? PROJECTS.find((p) => p.slug === dockedSlug) ?? null : null,
    [dockedSlug]
  );

  const dockProject = useCallback((slug: Project["slug"] | null) => {
    setDockedSlug(slug);
    setExploreOpen(false);
    setHoveredDockAction(null);
    setActiveQueryIdx(0);
    setWorkstationReady(false);
  }, []);

  // Track which station section occupies the center viewport band
  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;

    const ratios = new Map<ScrollStationId, number>();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = entry.target.getAttribute("data-station") as
            | ScrollStationId
            | null;
          if (!id) continue;
          ratios.set(id, entry.isIntersecting ? entry.intersectionRatio : 0);
        }

        let bestId: ScrollStationId | null = null;
        let bestRatio = 0;
        for (const id of SCROLL_STATION_ORDER) {
          const r = ratios.get(id) ?? 0;
          if (r > bestRatio) {
            bestRatio = r;
            bestId = id;
          }
        }

        if (bestId && bestRatio > 0.12) {
          if (performance.now() < programmaticScrollUntilRef.current) {
            return;
          }
          setScrollStation((prev) => {
            if (prev !== bestId && bestId !== "tray") {
              setDockedSlug(null);
              setExploreOpen(false);
              setHoveredDockAction(null);
              setActiveQueryIdx(0);
              setWorkstationReady(false);
            }
            if (prev !== bestId && bestId !== "spec") {
              setSpecInspectMode("none");
            }
            return bestId;
          });
        }
      },
      {
        threshold: [0, 0.15, 0.35, 0.55, 0.75],
        rootMargin: "-14% 0px -14% 0px",
      }
    );

    for (const id of SCROLL_STATION_ORDER) {
      const el = sectionRefs.current[id];
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, []);

  // Lock page scroll only while Explore Console is open
  useEffect(() => {
    if (!exploreOpen) return;
    lenis?.stop();
    return () => {
      lenis?.start();
    };
  }, [exploreOpen, lenis]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const copyEmailToClipboard = useCallback(async () => {
    const copied = await copyContact(CONTACT_IDENTITY.email);
    setEmailCopied(copied);
    if (!copied) return;
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setEmailCopied(false), 12000);
  }, []);

  const focusInspector = useCallback((panel: HTMLElement | null) => {
    if (!panel) return;
    const previous = document.activeElement;
    panel.focus({ preventScroll: true });
    return () => {
      if (panel.contains(document.activeElement) && previous instanceof HTMLElement) {
        previous.focus({ preventScroll: true });
      }
    };
  }, []);

  const handleSpecSectionClick = (e: ReactMouseEvent<HTMLElement>) => {
    if (
      hoveredScaleStation ||
      (e.target as HTMLElement).closest("aside, button, a, input, [role='slider']")
    ) {
      return;
    }
    if (certHovered) {
      window.open(CREDENTIAL_URL, "_blank", "noopener,noreferrer");
      return;
    }
    if (clipHovered) {
      setSpecInspectMode((prev) => (prev === "clipboard" ? "none" : "clipboard"));
      return;
    }
    if (teardownHovered) {
      if (hoveredTeardownLayer !== null) {
        setSelectedTeardownLayer(hoveredTeardownLayer);
      }
      setSpecInspectMode("teardown");
      return;
    }
    if (specInspectMode !== "none") {
      setSpecInspectMode("none");
    }
  };

  const handleContactSectionClick = (e: ReactMouseEvent<HTMLElement>) => {
    if (
      hoveredScaleStation ||
      (e.target as HTMLElement).closest("aside, button, a, input, [role='slider']")
    ) {
      return;
    }
    if (hoveredContactAction === "email") {
      void copyEmailToClipboard();
    } else if (hoveredContactAction === "github") {
      window.open(CONTACT_IDENTITY.githubUrl, "_blank", "noopener,noreferrer");
    } else if (hoveredContactAction === "linkedin") {
      window.open(CONTACT_IDENTITY.linkedinUrl, "_blank", "noopener,noreferrer");
    }
  };

  const scrollToStation = useCallback(
    (stationId: ScrollStationId, options?: { keepDocked?: boolean }) => {
      programmaticScrollUntilRef.current = performance.now() + 1150;
      if (stationId !== "tray" || !options?.keepDocked) {
        dockProject(null);
      }
      if (stationId !== "spec") {
        setSpecInspectMode("none");
      }
      setScrollStation(stationId);
      const targetEl = sectionRefs.current[stationId];
      if (!targetEl) return;

      if (lenis && qualityTier !== "reduced-motion") {
        lenis.scrollTo(targetEl, { duration: 0.95 });
      } else {
        targetEl.scrollIntoView({
          behavior: qualityTier === "reduced-motion" ? "auto" : "smooth",
        });
      }
    },
    [dockProject, lenis, qualityTier]
  );

  const goToBenchStation = useCallback(
    (stationId: BenchStationId) => {
      if (stationId === "dock") {
        if (dockedSlug === null) {
          dockProject("sparc");
        }
        scrollToStation("tray", { keepDocked: true });
        return;
      }
      scrollToStation(stationId);
    },
    [dockProject, dockedSlug, scrollToStation]
  );

  // Global keyboard navigation: A-E stations, Left/Right step, Esc exit inspection
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const active = document.activeElement;
      if (
        active instanceof HTMLElement &&
        (active.tagName === "INPUT" ||
          active.tagName === "TEXTAREA" ||
          active.tagName === "SELECT" ||
          active.isContentEditable)
      ) {
        return;
      }

      if (e.key === "Escape") {
        if (exploreOpen) {
          setExploreOpen(false);
        } else if (specInspectMode !== "none") {
          setSpecInspectMode("none");
        } else if (dockedSlug) {
          dockProject(null);
        }
        return;
      }

      // Skip station jumps while a modal dialog or explore console is foregrounded
      if (exploreOpen || document.querySelector('[role="dialog"]')) {
        return;
      }

      const key = e.key.toLowerCase();
      if (key === "a") {
        goToBenchStation("lightbox");
      } else if (key === "b") {
        goToBenchStation("tray");
      } else if (key === "c") {
        goToBenchStation("dock");
      } else if (key === "d") {
        goToBenchStation("spec");
      } else if (key === "e") {
        goToBenchStation("contact");
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        const idx = KEYBOARD_STATION_ORDER.indexOf(targetStationRef.current);
        const next = KEYBOARD_STATION_ORDER[Math.min(KEYBOARD_STATION_ORDER.length - 1, idx + 1)];
        if (next) goToBenchStation(next);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        const idx = KEYBOARD_STATION_ORDER.indexOf(targetStationRef.current);
        const prev = KEYBOARD_STATION_ORDER[Math.max(0, idx - 1)];
        if (prev) goToBenchStation(prev);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [dockProject, dockedSlug, exploreOpen, goToBenchStation, specInspectMode]);

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (qualityTier === "reduced-motion") return;
    const w = window.innerWidth || 1;
    const h = window.innerHeight || 1;
    pointerRef.current.x = (e.clientX / w - 0.5) * 2;
    pointerRef.current.y = -(e.clientY / h - 0.5) * 2;
  };

  const handlePointerLeave = () => {
    pointerRef.current.x = 0;
    pointerRef.current.y = 0;
  };

  const handleHoverSlug = useCallback((slug: Project["slug"] | null) => {
    setHoveredSlug(slug);
  }, []);

  const handleScaleBarClick = (e: ReactMouseEvent<HTMLDivElement>): boolean => {
    if (
      hoveredScaleStation &&
      !(e.target as HTMLElement).closest("aside, button, a, input, [role='slider']")
    ) {
      goToBenchStation(hoveredScaleStation);
      return true;
    }
    return false;
  };

  const handleTraySectionClick = (e: ReactMouseEvent<HTMLElement>) => {
    if (
      hoveredScaleStation ||
      (e.target as HTMLElement).closest("aside, button, a, input, [role='slider']")
    ) {
      return;
    }
    if (dockedSlug && dockedProject && hoveredDockAction) {
      if (hoveredDockAction === "query-0") {
        setActiveQueryIdx(0);
        return;
      }
      if (hoveredDockAction === "query-1") {
        setActiveQueryIdx(1);
        return;
      }
      if (hoveredDockAction === "query-2") {
        setActiveQueryIdx(2);
        return;
      }
      if (hoveredDockAction === "explore") {
        setExploreOpen(true);
        return;
      }
      if (hoveredDockAction === "github") {
        const extUrl = dockedProject.githubUrl ?? dockedProject.liveUrl;
        if (extUrl) {
          window.open(extUrl, "_blank", "noopener,noreferrer");
        } else {
          setExploreOpen(true);
        }
        return;
      }
      if (hoveredDockAction === "eject" || hoveredDockAction === "physical-eject") {
        dockProject(null);
        return;
      }
    }
    if (hoveredSlug && hoveredSlug !== dockedSlug) {
      dockProject(hoveredSlug);
    }
  };

  const handleFlightChange = useCallback((inFlight: boolean) => {
    setCameraInFlight(inFlight);
  }, []);

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={(e) => {
        handleScaleBarClick(e);
      }}
      className={`relative w-full ${hoveredScaleStation ? "cursor-pointer" : ""}`}
    >
      {/* Persistent Single-Context WebGL Workbench */}
      <BenchCanvas
        scrollStation={scrollStation}
        targetStation={targetStation}
        qualityTier={qualityTier}
        pointerRef={pointerRef}
        hoveredSlug={hoveredSlug}
        dockedSlug={dockedSlug}
        activeQueryIdx={activeQueryIdx}
        hoveredDockAction={hoveredDockAction}
        workstationReady={workstationReady}
        specInspectMode={specInspectMode}
        activeTeardownLayer={activeTeardownLayer}
        teardownHovered={teardownHovered}
        emailCopied={emailCopied}
        certHovered={certHovered}
        clipHovered={clipHovered}
        hoveredContactAction={hoveredContactAction}
        hoveredScaleStation={hoveredScaleStation}
        cameraInFlight={cameraInFlight}
        onHoverSlug={handleHoverSlug}
        onHoverDockAction={setHoveredDockAction}
        onWorkstationReadyChange={setWorkstationReady}
        onCertificateHover={setCertHovered}
        onClipboardHover={setClipHovered}
        onTeardownHover={setTeardownHovered}
        onTeardownLayerHover={setHoveredTeardownLayer}
        onContactActionHover={setHoveredContactAction}
        onScaleHover={setHoveredScaleStation}
        onFlightChange={handleFlightChange}
      />

      {/* Scrollable Station Landmarks Layered Over the Continuous Workbench */}
      <main data-active-station={targetStation} className="relative z-10 flex w-full flex-col">
        {/* ===================================================================
            STATION A — LIGHTBOX (Hero)
            =================================================================== */}
        <section
          id="hero"
          data-station="lightbox"
          ref={(el) => {
            if (el) sectionRefs.current.lightbox = el;
          }}
          className="relative flex min-h-screen w-full flex-col justify-end px-6 pt-24 pb-8 sm:px-[4vw] sm:pb-10"
        >
          {qualityTier === "reduced-motion" ? (
            /* Static Reduced-Motion Lightbox Fallback (1:1 circle, zero zoom) */
            <div className="mx-auto w-full max-w-6xl">
              <MachinedPanel
                surface="ceramic"
                label="STATION A // RADIOGRAPHIC LIGHTBOX"
                serial="STATIC VIEW"
                ledTone="orange"
                className="pointer-events-auto grid grid-cols-1 items-center gap-8 md:grid-cols-12"
              >
                <div className="flex flex-col gap-3 md:col-span-6">
                  <EngravedLabel className="!text-[var(--bench-orange)]">
                    AI ENGINEER
                  </EngravedLabel>
                  <h1 className="font-display text-5xl font-bold tracking-tight text-[var(--bench-ink)] sm:text-6xl">
                    HIMANSHU
                    <br />
                    TANWAR
                  </h1>
                  <p className="font-sans text-sm leading-relaxed text-[var(--text-body)]">
                    Architecting end-to-end machine learning systems—from
                    planetary vision (VYOM) and semantic LLM gateways (SPARC) to
                    C++ TensorRT INT8 edge pipelines (OPTIC).
                  </p>
                  <button
                    type="button"
                    onClick={() => scrollToStation("tray")}
                    className="mt-2 inline-flex w-fit items-center gap-2 rounded-lg border border-[var(--bench-orange)] bg-[var(--bench-orange)] px-4 py-2 font-mono text-[11px] font-semibold tracking-[0.14em] text-[var(--bench-ceramic)] uppercase"
                  >
                    <span>Inspect Module Tray</span>
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="relative aspect-video overflow-hidden rounded-lg border border-[var(--border-chrome-strong)] md:col-span-6">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/portrait-base.webp"
                    alt="Portrait of Himanshu Tanwar"
                    className="h-full w-full object-cover"
                  />
                  {/* Exact 1:1 Unzoomed Circular X-Ray Reveal */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      clipPath: "circle(18% at 58% 48%)",
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/images/portrait-xray.webp"
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
              </MachinedPanel>
            </div>
          ) : (
            <div className="sr-only">
              <button type="button" onClick={() => scrollToStation("tray")}>
                Go to Station B Module Tray
              </button>
            </div>
          )}
        </section>

        {/* ===================================================================
            STATION B (MODULE TRAY) & STATION C (OVERSIZED DOCKED SCREEN)
            Zero floating Tray selector bars or bottom hover cards; 3D engraved labels only
            =================================================================== */}
        <section
          id="work"
          data-station="tray"
          data-docked-slug={dockedSlug ?? ""}
          data-active-query={String(activeQueryIdx)}
          data-workstation-ready={workstationReady ? "true" : "false"}
          onClick={handleTraySectionClick}
          ref={(el) => {
            if (el) sectionRefs.current.tray = el;
          }}
          className={`relative flex min-h-screen w-full flex-col justify-between px-6 pt-24 pb-10 sm:px-[4vw] ${
            (hoveredSlug && hoveredSlug !== dockedSlug) ||
            (dockedSlug && hoveredDockAction)
              ? "cursor-pointer"
              : ""
          }`}
        >
          {targetStation === "tray" && (
            <p className="pointer-events-none mx-auto rounded-sm border border-white/20 bg-[#191c1d] px-4 py-2 font-mono text-xs tracking-wider text-white uppercase">
              Select a cartridge to dock
            </p>
          )}
          {workstationReady && dockedProject && targetStation === "dock" && (
            <aside className="my-auto hidden max-h-[62vh] w-[19vw] max-w-xs overflow-auto rounded-md border border-black/20 bg-[#f5f3ec] p-4 text-[#191c1d] shadow-lg [@media(min-width:1100px)_and_(min-aspect-ratio:3/2)]:block">
              <p className="font-mono text-xs">{dockedProject.number} {"//"} {dockedProject.status}</p>
              <h2 className="mt-3 text-lg font-bold leading-tight">{dockedProject.subtitle}</h2>
              <p className="my-3 text-sm leading-snug">{dockedProject.summary}</p>
              <div className="flex flex-wrap gap-3 font-mono text-xs font-bold underline underline-offset-4">
                <button type="button" className="cursor-pointer" onClick={() => setExploreOpen(true)}>Inspect {dockedProject.title}</button>
                {(dockedProject.githubUrl || dockedProject.liveUrl) && (
                  <a href={dockedProject.githubUrl || dockedProject.liveUrl || undefined} target="_blank" rel="noopener noreferrer">
                    {dockedProject.githubUrl ? "GitHub" : "Demo"}
                  </a>
                )}
                <button type="button" className="cursor-pointer" onClick={() => dockProject(null)}>Eject</button>
              </div>
            </aside>
          )}
          {/* Screen-reader accessible Tray module & Dock workstation controls */}
          <div className="sr-only">
            {PROJECTS.map((project) => (
              <button
                key={project.slug}
                type="button"
                onClick={() => { if (project.slug !== dockedSlug) dockProject(project.slug); }}
              >
                Dock {project.number} {project.title}
              </button>
            ))}
            {dockedProject && (
              <>
                <button type="button" onClick={() => setExploreOpen(true)}>
                  Explore {dockedProject.title}
                </button>
                <button type="button" onClick={() => dockProject(null)}>
                  Eject Module
                </button>
              </>
            )}
          </div>
        </section>

        {/* ===================================================================
            STATION D — CERTIFICATE + 6-LAYER HARDWARE TEARDOWN + INSPECTABLE CLIPBOARD
            Zero overlay text while scrolling; click Clipboard or Teardown to inspect
            =================================================================== */}
        <section
          id="about"
          data-station="spec"
          data-spec-mode={specInspectMode}
          ref={(el) => {
            if (el) sectionRefs.current.spec = el;
          }}
          onClick={handleSpecSectionClick}
          className={`relative flex min-h-screen w-full flex-col justify-center px-6 pt-24 pb-24 sm:px-[4vw] ${
            certHovered || clipHovered || teardownHovered ? "cursor-pointer" : ""
          }`}
        >
          {qualityTier === "reduced-motion" ? (
            <div className="mx-auto w-full max-w-7xl">
              <SpecPlateSection />
            </div>
          ) : (
            <>
              {/* Clean Accessible HTML Inspection Reader Panel (visible ONLY after clicking Clipboard) */}
              {scrollStation === "spec" && specInspectMode === "clipboard" && (
                <aside
                  tabIndex={-1}
                  ref={focusInspector}
                  aria-label="Inspectable Candidate Specification Sheet"
                  className="pointer-events-auto my-auto flex max-h-[76vh] w-full max-w-md flex-col gap-3 overflow-y-auto rounded-xl border border-[#D8D0C0] bg-[#FCFBF7]/96 p-5 text-[#0F172A] shadow-2xl backdrop-blur-md"
                >
                  <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-3">
                    <div>
                      <p className="font-mono text-[10px] font-bold tracking-[0.14em] text-[var(--bench-orange)] uppercase">
                        STATION D // ACCESSIBLE SPEC SHEET
                      </p>
                      <h2 className="mt-0.5 font-display text-xl font-bold text-[#0F172A]">
                        Himanshu Tanwar
                      </h2>
                      <p className="font-mono text-xs text-slate-600">
                        AI Systems Engineer · New Delhi, India
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSpecInspectMode("none")}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 font-mono text-[10px] font-semibold uppercase hover:border-[var(--bench-orange)] hover:text-[var(--bench-orange)]"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Close (Esc)</span>
                    </button>
                  </div>

                  <div className="space-y-3 text-xs leading-relaxed">
                    <div>
                      <h3 className="font-mono text-[11px] font-bold text-[var(--bench-orange)] uppercase">
                        01 // Core Stack
                      </h3>
                      <ul className="mt-1 space-y-1 font-sans text-slate-800">
                        <li>
                          <strong className="font-mono">AI / ML:</strong> Python, PyTorch,
                          TensorRT (INT8), CUDA, ONNX, Scikit-Learn
                        </li>
                        <li>
                          <strong className="font-mono">LLM Systems:</strong> Semantic
                          Routing, FAISS, RAG, FastAPI, Tool Agents
                        </li>
                        <li>
                          <strong className="font-mono">Data &amp; CV:</strong> NumPy,
                          Pandas, OpenCV, Scikit-Image, SIFT, RANSAC
                        </li>
                        <li>
                          <strong className="font-mono">Software:</strong> Next.js,
                          TypeScript, React Native, Node.js, C++, Docker
                        </li>
                      </ul>
                    </div>

                    <div>
                      <h3 className="font-mono text-[11px] font-bold text-[var(--bench-orange)] uppercase">
                        02 // Shipped Systems
                      </h3>
                      <ul className="mt-1 space-y-1 text-slate-800">
                        <li>
                          <strong className="font-mono">01 VYOM:</strong> Multi-Modal Lunar
                          Image Registration (TMC-2 / OHRC)
                        </li>
                        <li>
                          <strong className="font-mono">02 SPARC:</strong> Semantic Proxy
                          for Adaptive Routing &amp; Caching
                        </li>
                        <li>
                          <strong className="font-mono">03 OPTIC:</strong> TensorRT INT8
                          Vision Pipeline (~12 FPS -&gt; 60+ FPS goal)
                        </li>
                        <li>
                          <strong className="font-mono">04 SANCTUARY:</strong> Student AI
                          Companion &amp; 4-7-8 Breathing PWA
                        </li>
                        <li>
                          <strong className="font-mono">05 SAKSHAM:</strong> Digital
                          Disaster Preparedness &amp; Readiness Platform
                        </li>
                      </ul>
                    </div>

                    <div>
                      <h3 className="font-mono text-[11px] font-bold text-[var(--bench-orange)] uppercase">
                        03 // Verified Credential
                      </h3>
                      <p className="mt-1 text-slate-700">
                        DeepLearning.AI × Stanford Online Machine Learning Specialization.
                      </p>
                    </div>
                  </div>

                  <div className="mt-1 flex flex-wrap gap-2 border-t border-slate-200 pt-3">
                    <button
                      type="button"
                      onClick={() => setSpecInspectMode("teardown")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--bench-orange)] bg-[var(--bench-orange)] px-3 py-1.5 font-mono text-[10px] font-semibold text-white uppercase hover:bg-[var(--hero-light-hover)]"
                    >
                      <Layers className="h-3.5 w-3.5" />
                      <span>Explode 6-Layer Stack →</span>
                    </button>
                    <a
                      href={CREDENTIAL_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-[10px] font-semibold uppercase hover:border-[var(--bench-orange)]"
                    >
                      <span>Certificate</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                    <TransitionLink
                      href="/explore"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-mono text-[10px] font-semibold uppercase hover:border-[var(--bench-orange)]"
                    >
                      <span>GitHub Telemetry</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </TransitionLink>
                  </div>
                </aside>
              )}

              {/* Exploded 6-Layer Engineer's Teardown Panel (visible ONLY when Inspecting Teardown) */}
              {scrollStation === "spec" && specInspectMode === "teardown" && (
                <aside
                  tabIndex={-1}
                  ref={focusInspector}
                  aria-label="Engineer Hardware Teardown Layer Inspector"
                  className="pointer-events-auto my-auto flex w-full max-w-md flex-col gap-3 rounded-xl border border-white/15 bg-[#101318]/94 p-5 text-[#F8FAFC] shadow-2xl backdrop-blur-md"
                >
                  <div className="flex items-start justify-between gap-2 border-b border-white/10 pb-3">
                    <div>
                      <p className="font-mono text-[10px] font-bold tracking-[0.16em] text-[var(--bench-orange)] uppercase">
                        STATION D // 6-LAYER HARDWARE TEARDOWN
                      </p>
                      <h2 className="mt-0.5 font-display text-lg font-bold">
                        Interactive Architecture Stack
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSpecInspectMode("none")}
                      className="inline-flex items-center gap-1 rounded-md border border-white/15 bg-white/5 px-2.5 py-1 font-mono text-[10px] font-semibold uppercase hover:border-[var(--bench-orange)] hover:text-[var(--bench-orange)]"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Close (Esc)</span>
                    </button>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    {[...TEARDOWN_LAYERS].reverse().map((layer) => {
                      const origIdx = TEARDOWN_LAYERS.findIndex(
                        (l) => l.id === layer.id
                      );
                      const isSel = activeTeardownLayer === origIdx;
                      return (
                        <button
                          key={layer.id}
                          type="button"
                          aria-pressed={isSel}
                          onMouseEnter={() => setHoveredTeardownLayer(origIdx)}
                          onMouseLeave={() => setHoveredTeardownLayer(null)}
                          onClick={() => setSelectedTeardownLayer(origIdx)}
                          className={`flex items-center justify-between rounded-lg border px-3 py-2 text-left transition-colors ${
                            isSel
                              ? "border-[var(--bench-orange)] bg-white/10"
                              : "border-white/10 bg-black/25 hover:border-white/25"
                          }`}
                        >
                          <div>
                            <p
                              className="font-mono text-[10px] font-bold"
                              style={{ color: layer.accentColor }}
                            >
                              {layer.layerNumber} · {layer.hardwarePart.toUpperCase()}
                            </p>
                            <p className="text-xs font-semibold text-white">
                              {layer.discipline}
                            </p>
                          </div>
                          <span className="font-mono text-[10px] text-white/55">
                            {layer.skills.slice(0, 2).join(" / ")}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Selected Hardware Stratum Specs */}
                  <div className="rounded-lg border border-white/10 bg-black/35 p-3.5">
                    <p
                      className="font-mono text-[11px] font-bold uppercase"
                      style={{
                        color:
                          TEARDOWN_LAYERS[activeTeardownLayer]?.accentColor ??
                          "#34D399",
                      }}
                    >
                      {TEARDOWN_LAYERS[activeTeardownLayer]?.hardwarePart} {"//"}{" "}
                      {TEARDOWN_LAYERS[activeTeardownLayer]?.discipline}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      {TEARDOWN_LAYERS[activeTeardownLayer]?.summary}
                    </p>
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {TEARDOWN_LAYERS[activeTeardownLayer]?.skills.map((sk) => (
                        <span
                          key={sk}
                          className="rounded border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-slate-100"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setSpecInspectMode("clipboard")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--bench-orange)] bg-[var(--bench-orange)] px-3 py-1.5 font-mono text-[10px] font-semibold text-white uppercase hover:bg-[var(--hero-light-hover)]"
                    >
                      <span>Inspect Spec Clipboard →</span>
                    </button>
                  </div>
                </aside>
              )}

              {/* Screen-reader & keyboard inspection hooks */}
              <div className="sr-only">
                <button
                  type="button"
                  onClick={() => setSpecInspectMode("teardown")}
                >
                  Open 6-Layer Engineer Teardown
                </button>
                <button
                  type="button"
                  onClick={() => setSpecInspectMode("clipboard")}
                >
                  Inspect Technical Specification Clipboard
                </button>
                <a
                  href={CREDENTIAL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Verify Machine Learning Specialization Certificate
                </a>
                <TransitionLink href="/explore">
                  Open Candidate Dossier and GitHub Probe Report
                </TransitionLink>
              </div>
            </>
          )}
        </section>

        {/* ===================================================================
            STATION E — SILICON BENCH ENGINEERING ACCESS PASS & DISPENSER/READER
            Pass slides from dispenser into reader slot; click Email/GitHub/LinkedIn
            =================================================================== */}
        <section
          id="contact"
          data-station="contact"
          data-email-copied={emailCopied ? "true" : "false"}
          ref={(el) => {
            if (el) sectionRefs.current.contact = el;
          }}
          onClick={handleContactSectionClick}
          className={`relative flex min-h-screen w-full flex-col justify-end px-6 pt-28 pb-24 sm:px-[4vw] ${
            hoveredContactAction ? "cursor-pointer" : ""
          }`}
        >
          {qualityTier === "reduced-motion" ? (
            <div className="mx-auto w-full max-w-7xl">
              <ContactPlateSection
                onBackToTop={() => scrollToStation("lightbox")}
                onCopiedChange={setEmailCopied}
              />
            </div>
          ) : (
            <div className="sr-only">
              <button type="button" onClick={() => void copyEmailToClipboard()}>
                {emailCopied
                  ? "CONTACT COPIED: hitanwar@hotmail.com"
                  : "Copy hitanwar@hotmail.com to clipboard"}
              </button>
              <a
                href={CONTACT_IDENTITY.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open GitHub Profile
              </a>
              <a
                href={CONTACT_IDENTITY.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open LinkedIn Profile
              </a>
            </div>
          )}
        </section>
      </main>

      {/* =====================================================================
          EXPLORE LAB CONSOLE — Opened ONLY when clicking EXPLORE on Docked Screen
          Displays Explanatory Text (Challenge & Architecture) + Playable Simulator
          ===================================================================== */}
      {dockedProject && exploreOpen && (
        <div
          ref={focusInspector}
          tabIndex={-1}
          role="dialog"
          aria-modal="true"
          aria-label={`${dockedProject.title} Explanatory Console and Simulator`}
          className="fixed inset-0 z-[9200] overflow-y-auto bg-[var(--overlay-backdrop)] px-4 pt-20 pb-12 backdrop-blur-md sm:px-6"
        >
          <div className="mx-auto flex w-full max-w-5xl flex-col gap-5">
            {/* Console Header Bar */}
            <div className="bench-surface-aluminum flex flex-wrap items-center justify-between gap-3 rounded-xl px-4 py-3">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setExploreOpen(false)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-chrome-strong)] bg-[var(--bench-ceramic)] px-3 py-1.5 font-mono text-[11px] font-semibold tracking-[0.12em] text-[var(--bench-ink)] uppercase transition-colors hover:border-[var(--bench-orange)] hover:text-[var(--bench-orange)]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Back to Dock Screen</span>
                </button>
                <span className="font-mono text-xs font-semibold text-[var(--bench-ink)] uppercase">
                  {dockedProject.number} {"//"} {dockedProject.title} —{" "}
                  {dockedProject.subtitle}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <TransitionLink
                  href={`/work/${dockedProject.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--bench-orange)] bg-[var(--bench-orange)] px-3 py-1.5 font-mono text-[10px] font-semibold tracking-[0.14em] text-[var(--bench-ceramic)] uppercase transition-colors hover:bg-[var(--hero-light-hover)]"
                >
                  <span>Full Blueprint Page</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </TransitionLink>
                <button
                  type="button"
                  onClick={() => dockProject(null)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-chrome-strong)] bg-[var(--bench-carbon)] px-3 py-1.5 font-mono text-[10px] font-semibold text-[#FBFAF7] uppercase hover:text-[var(--bench-orange)]"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>Eject</span>
                </button>
              </div>
            </div>

            {/* Explanatory Text: Core Challenge & System Architecture */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <MachinedPanel
                surface="ceramic"
                label="01 // CORE CHALLENGE"
                serial="PROBLEM SPACE"
                ledTone="orange"
                className="flex flex-col gap-2"
              >
                <div className="flex items-center gap-2 text-[var(--bench-orange)]">
                  <ShieldAlert className="h-4 w-4" />
                  <span className="font-mono text-[11px] font-semibold uppercase">
                    Engineering Constraints
                  </span>
                </div>
                <p className="font-sans text-xs leading-relaxed text-[var(--text-body)] sm:text-sm">
                  {dockedProject.challenge}
                </p>
              </MachinedPanel>

              <MachinedPanel
                surface="ceramic"
                label="02 // SYSTEM ARCHITECTURE"
                serial="PIPELINE"
                ledTone="sage"
                className="flex flex-col gap-2"
              >
                <div className="flex items-center gap-2 text-[var(--bench-orange)]">
                  <Layers className="h-4 w-4" />
                  <span className="font-mono text-[11px] font-semibold uppercase">
                    How It Works
                  </span>
                </div>
                <p className="font-sans text-xs leading-relaxed text-[var(--text-body)] sm:text-sm">
                  {dockedProject.architecture}
                </p>
              </MachinedPanel>
            </div>

            {/* Playable Graphics Simulator Console */}
            <ProjectSimulator project={dockedProject} />
          </div>
        </div>
      )}

      {/* Screen-reader & reduced-motion fallback station nav (replaces floating bottom-right pill) */}
      {qualityTier === "reduced-motion" ? (
        <aside
          aria-label="Workbench station selector"
          className="pointer-events-none fixed right-4 bottom-4 z-[8500] hidden sm:right-[4vw] sm:bottom-5 md:block"
        >
          <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-[var(--border-chrome-strong)] bg-[var(--bench-ceramic)]/94 px-3 py-2 shadow-[var(--shadow-bench)] backdrop-blur-md">
            {SCROLL_STATION_ORDER.map((id) => {
              const pose = BENCH_STATIONS[id];
              const isActive = scrollStation === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => scrollToStation(id)}
                  className={`rounded-md px-2.5 py-1 font-mono text-[10px] font-medium tracking-[0.14em] uppercase transition-colors duration-150 ${
                    isActive
                      ? "bg-[var(--bench-orange)] text-[var(--bench-ceramic)]"
                      : "text-[var(--bench-ink-muted)] hover:bg-[var(--bench-aluminum)]/60 hover:text-[var(--bench-ink)]"
                  }`}
                >
                  {pose.code.replace("STATION ", "")} · {pose.title.split(" ")[0]}
                </button>
              );
            })}
          </div>
        </aside>
      ) : (
        <nav aria-label="Workbench stations" className="sr-only">
          {SCROLL_STATION_ORDER.map((id) => {
            const pose = BENCH_STATIONS[id];
            return (
              <button
                key={id}
                type="button"
                onClick={() => scrollToStation(id)}
              >
                Go to {pose.code} {pose.title}
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
}
