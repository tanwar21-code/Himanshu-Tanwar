"use client";

import { useLenis } from "lenis/react";
import { ArrowUpRight } from "lucide-react";
import {
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { CipherText } from "@/components/CipherText";
import { TransitionLink } from "@/components/LiquidTransition";
import { Magnetic } from "@/components/Magnetic";
import { useSystem } from "@/context/SystemContext";
import { PROJECTS, type Project } from "@/data/projects";
import { playClickSound, playHoverSound } from "@/lib/sound";

const DESKTOP_POINTER_QUERY = "(hover: hover) and (pointer: fine)";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeMedia(query: string) {
  return (callback: () => void): (() => void) => {
    const mq = window.matchMedia(query);
    mq.addEventListener("change", callback);
    return () => mq.removeEventListener("change", callback);
  };
}

function getDesktopSnapshot(): boolean {
  return window.matchMedia(DESKTOP_POINTER_QUERY).matches;
}

function getReducedMotionSnapshot(): boolean {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function getServerFalseSnapshot(): boolean {
  return false;
}

/**
 * Procedural 2D canvas preview tailored to each AI engineering project,
 * rendered only while a row is actively hovered.
 */
function ProjectPreviewVisual({ project }: { project: Project }): ReactNode {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { telemetryRef } = useSystem();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    const width = 340;
    const height = 212;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    const startTime = performance.now();

    const draw = (now: number) => {
      const t = (now - startTime) * 0.001;
      const activeTheme = telemetryRef.current.theme;
      const [ar, ag, ab] = activeTheme.accentRgb;
      const accentRgba = (a: number) => `rgba(${ar}, ${ag}, ${ab}, ${a})`;
      const accentHex = activeTheme.accent;

      ctx.clearRect(0, 0, width, height);

      // Framed dark void monitor base
      ctx.fillStyle = activeTheme.voidBg;
      ctx.fillRect(0, 0, width, height);

      // Subtle architectural grid
      ctx.strokeStyle = "rgba(244, 246, 250, 0.05)";
      ctx.lineWidth = 1;
      for (let x = 0; x <= width; x += 28) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y <= height; y += 28) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      if (project.slug === "vyom") {
        // Lunar orbital crater contours + phase-congruency registration crosshairs
        const cx = width * 0.52;
        const cy = height * 0.52;

        for (let r = 18; r <= 96; r += 16) {
          ctx.beginPath();
          for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.12) {
            const wobble =
              Math.sin(a * 4 + t * 1.4 + r * 0.08) * 3.5 +
              Math.cos(a * 7 - t * 0.9) * 2.0;
            const px = cx + Math.cos(a) * (r + wobble);
            const py = cy + Math.sin(a) * (r * 0.72 + wobble * 0.7);
            if (a === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.strokeStyle =
            r === 50 ? accentRgba(0.75) : "rgba(244, 246, 250, 0.18)";
          ctx.lineWidth = r === 50 ? 1.4 : 1;
          ctx.stroke();
        }

        // Sub-pixel registration scan sweep
        const sweepX = ((t * 55) % (width + 40)) - 20;
        const grad = ctx.createLinearGradient(sweepX - 30, 0, sweepX + 10, 0);
        grad.addColorStop(0, accentRgba(0));
        grad.addColorStop(1, accentRgba(0.22));
        ctx.fillStyle = grad;
        ctx.fillRect(sweepX - 30, 0, 40, height);

        // Reticle
        ctx.strokeStyle = accentHex;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(cx - 12, cy);
        ctx.lineTo(cx + 12, cy);
        ctx.moveTo(cx, cy - 12);
        ctx.lineTo(cx, cy + 12);
        ctx.stroke();
      } else if (project.slug === "sparc") {
        // Semantic proxy routing graph: prompt -> cache/local/frontier nodes
        const source = { x: 54, y: height * 0.52 };
        const router = { x: 146, y: height * 0.52 };
        const targets = [
          { x: 274, y: 54, label: "CACHE", accent: true },
          { x: 274, y: 112, label: "LOCAL", accent: false },
          { x: 274, y: 168, label: "FRONTIER", accent: true },
        ];

        // Edges & animated data pulses
        targets.forEach((node, idx) => {
          ctx.beginPath();
          ctx.moveTo(router.x, router.y);
          ctx.bezierCurveTo(
            router.x + 54,
            router.y,
            node.x - 54,
            node.y,
            node.x,
            node.y
          );
          ctx.strokeStyle = node.accent
            ? accentRgba(0.45)
            : "rgba(244, 246, 250, 0.2)";
          ctx.lineWidth = 1.4;
          ctx.stroke();

          const p = (t * 0.85 + idx * 0.33) % 1;
          const u = 1 - p;
          const px =
            u * u * u * router.x +
            3 * u * u * p * (router.x + 54) +
            3 * u * p * p * (node.x - 54) +
            p * p * p * node.x;
          const py =
            u * u * u * router.y +
            3 * u * u * p * router.y +
            3 * u * p * p * node.y +
            p * p * p * node.y;

          ctx.beginPath();
          ctx.arc(px, py, 3, 0, Math.PI * 2);
          ctx.fillStyle = accentHex;
          ctx.fill();
        });

        // Input line
        ctx.beginPath();
        ctx.moveTo(source.x, source.y);
        ctx.lineTo(router.x, router.y);
        ctx.strokeStyle = "rgba(244, 246, 250, 0.38)";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Nodes
        [source, router, ...targets].forEach((n, idx) => {
          ctx.beginPath();
          ctx.arc(n.x, n.y, idx === 1 ? 8 : 5, 0, Math.PI * 2);
          ctx.fillStyle = idx === 1 ? accentHex : "#16181F";
          ctx.fill();
          ctx.strokeStyle = idx === 1 ? "#F4F6FA" : accentHex;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        });
      } else if (project.slug === "optic") {
        const cols = 10;
        const rows = 4;
        const cellW = 22;
        const cellH = 18;
        const startX = 48;
        const startY = 44;

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const val =
              0.5 + 0.5 * Math.sin(t * 2.6 + c * 0.55 + r * 1.15);
            const x = startX + c * (cellW + 4);
            const y = startY + r * (cellH + 4);
            ctx.fillStyle =
              val > 0.72
                ? accentRgba(0.25 + val * 0.45)
                : `rgba(244, 246, 250, ${0.04 + val * 0.1})`;
            ctx.fillRect(x, y, cellW, cellH);
          }
        }

        // Throughput comparison bars (FP32 / FP16 / INT8)
        const bars = [
          { y: 146, w: 68, color: "rgba(142, 149, 165, 0.5)" },
          { y: 160, w: 148, color: "rgba(244, 246, 250, 0.75)" },
          {
            y: 174,
            w: 220 + Math.sin(t * 3.0) * 12,
            color: accentHex,
          },
        ];
        bars.forEach((b) => {
          ctx.fillStyle = "rgba(244, 246, 250, 0.06)";
          ctx.fillRect(48, b.y, 244, 6);
          ctx.fillStyle = b.color;
          ctx.fillRect(48, b.y, b.w, 6);
        });
      } else if (project.slug === "sanctuary") {
        // SANCTUARY: Calming 4-7-8 concentric breathing cadence + 30-day mood waveform
        const cx = width * 0.5;
        const cy = height * 0.46;
        const breath = 0.5 + 0.5 * Math.sin(t * 1.1);

        for (let ring = 0; ring < 4; ring++) {
          const r = 18 + ring * 16 + breath * 8;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.strokeStyle =
            ring === 0 ? accentRgba(0.72) : accentRgba(0.38 - ring * 0.08);
          ctx.lineWidth = ring === 0 ? 1.8 : 1.1;
          ctx.stroke();
        }

        ctx.beginPath();
        ctx.arc(cx, cy, 5 + breath * 2.5, 0, Math.PI * 2);
        ctx.fillStyle = accentHex;
        ctx.fill();

        // 30-day mood spline at bottom
        ctx.beginPath();
        for (let x = 28; x <= width - 28; x += 6) {
          const norm = (x - 28) / (width - 56);
          const y =
            height * 0.8 +
            Math.sin(norm * 6.5 + t * 0.9) * 8 +
            Math.cos(norm * 11 - t * 0.6) * 4;
          if (x === 28) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = "rgba(244, 246, 250, 0.55)";
        ctx.lineWidth = 1.4;
        ctx.stroke();
      } else {
        // SAKSHAM: Institutional readiness radar sweep + 6-stage telemetry bars
        const cx = width * 0.34;
        const cy = height * 0.52;

        [24, 46, 68].forEach((r, idx) => {
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.strokeStyle =
            idx === 2 ? accentRgba(0.4) : "rgba(244, 246, 250, 0.14)";
          ctx.lineWidth = 1;
          ctx.stroke();
        });

        const sweepAngle = t * 1.8;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(
          cx + Math.cos(sweepAngle) * 68,
          cy + Math.sin(sweepAngle) * 68
        );
        ctx.strokeStyle = accentHex;
        ctx.lineWidth = 1.8;
        ctx.stroke();

        // 6-stage learning progression bars on right
        for (let i = 0; i < 6; i++) {
          const y = 46 + i * 21;
          const active = Math.floor(t * 2) % 6 === i;
          ctx.fillStyle = "rgba(244, 246, 250, 0.06)";
          ctx.fillRect(198, y, 108, 10);
          ctx.fillStyle = active
            ? accentHex
            : i < 4
              ? accentRgba(0.42)
              : "rgba(244, 246, 250, 0.25)";
          ctx.fillRect(198, y, active ? 102 : 76 + ((i * 11) % 24), 10);
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [project.slug, telemetryRef]);

  return (
    <canvas
      ref={canvasRef}
      className="h-full w-full block"
      aria-hidden="true"
    />
  );
}

/**
 * Reusable Obsidian & Liquid Chrome project catalog rows with velocity-driven
 * kinetic titles and floating 2D canvas hover preview.
 */
export function ProjectCatalogList({
  projects,
}: {
  projects: readonly Project[];
}): ReactNode {
  const isDesktopPointer = useSyncExternalStore(
    subscribeMedia(DESKTOP_POINTER_QUERY),
    getDesktopSnapshot,
    getServerFalseSnapshot
  );

  const prefersReducedMotion = useSyncExternalStore(
    subscribeMedia(REDUCED_MOTION_QUERY),
    getReducedMotionSnapshot,
    getServerFalseSnapshot
  );

  const [hoveredProject, setHoveredProject] = useState<Project | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const titleRefs = useRef<(HTMLHeadingElement | null)[]>([]);
  const targetVelocityRef = useRef(0);
  const currentVelocityRef = useRef(0);

  const previewRef = useRef<HTMLDivElement>(null);
  const pointerPosRef = useRef({
    targetX: 0,
    targetY: 0,
    currentX: 0,
    currentY: 0,
    lastX: 0,
    lastY: 0,
    skewX: 0,
    skewY: 0,
    initialized: false,
  });

  // Track Lenis scroll velocity for kinetic typography
  useLenis(
    (lenis) => {
      if (prefersReducedMotion) {
        targetVelocityRef.current = 0;
        return;
      }
      targetVelocityRef.current = lenis.velocity;
    },
    [prefersReducedMotion]
  );

  // Smooth spring return for velocity-driven kinetic title skew & tracking
  useEffect(() => {
    if (prefersReducedMotion) {
      titleRefs.current.forEach((el) => {
        if (!el) return;
        el.style.transform = "";
        el.style.letterSpacing = "";
      });
      return;
    }

    let rafId = 0;

    const tick = () => {
      const target = targetVelocityRef.current;
      // Decay target gently so it settles even when Lenis finishes
      targetVelocityRef.current *= 0.9;
      currentVelocityRef.current +=
        (target - currentVelocityRef.current) * 0.16;

      const v = currentVelocityRef.current;
      const skewDeg = Math.max(-4, Math.min(4, v * 0.14));
      const trackingEm = Math.min(0.055, Math.abs(v) * 0.0022);

      const shouldReset = Math.abs(skewDeg) < 0.02 && trackingEm < 0.0005;

      titleRefs.current.forEach((el) => {
        if (!el) return;
        if (shouldReset) {
          el.style.transform = "skewX(0deg)";
          el.style.letterSpacing = "-0.03em";
        } else {
          el.style.transform = `skewX(${skewDeg.toFixed(3)}deg)`;
          el.style.letterSpacing = `${(-0.03 + trackingEm).toFixed(4)}em`;
        }
      });

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [prefersReducedMotion]);

  // Smooth magnetic lag & liquid velocity skew for the floating preview card
  useEffect(() => {
    if (!isDesktopPointer || prefersReducedMotion || !hoveredProject) return;

    let rafId = 0;

    const tick = () => {
      const p = pointerPosRef.current;
      p.currentX += (p.targetX - p.currentX) * 0.14;
      p.currentY += (p.targetY - p.currentY) * 0.14;

      const vx = p.targetX - p.lastX;
      const vy = p.targetY - p.lastY;
      p.lastX = p.targetX;
      p.lastY = p.targetY;

      const targetSkewX = Math.max(-6, Math.min(6, vx * -0.18));
      const targetSkewY = Math.max(-4, Math.min(4, vy * 0.12));
      p.skewX += (targetSkewX - p.skewX) * 0.18;
      p.skewY += (targetSkewY - p.skewY) * 0.18;

      if (previewRef.current) {
        const clampedX = Math.min(window.innerWidth - 360, p.currentX + 28);
        const clampedY = Math.max(
          24,
          Math.min(window.innerHeight - 240, p.currentY - 106)
        );
        previewRef.current.style.transform = `translate3d(${clampedX}px, ${clampedY}px, 0) skew(${p.skewX.toFixed(2)}deg, ${p.skewY.toFixed(2)}deg)`;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [hoveredProject, isDesktopPointer, prefersReducedMotion]);

  const handleContainerPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || prefersReducedMotion) return;
    const p = pointerPosRef.current;
    if (!p.initialized) {
      p.currentX = e.clientX;
      p.currentY = e.clientY;
      p.lastX = e.clientX;
      p.lastY = e.clientY;
      p.initialized = true;
    }
    p.targetX = e.clientX;
    p.targetY = e.clientY;
  };

  return (
    <div onPointerMove={handleContainerPointerMove}>
      <ul className="border-b border-[var(--border-chrome)]">
        {projects.map((project, idx) => {
          const isInProgress = project.status === "IN PROGRESS";
          const isRowHovered = hoveredId === project.slug;

          return (
            <li
              key={project.slug}
              data-cursor="VIEW"
              onMouseEnter={() => {
                setHoveredProject(project);
                setHoveredId(project.slug);
                playHoverSound();
              }}
              onMouseLeave={() => {
                setHoveredProject((prev) =>
                  prev?.slug === project.slug ? null : prev
                );
                setHoveredId((prev) => (prev === project.slug ? null : prev));
              }}
              className="group relative border-t border-[var(--border-chrome)] py-8 transition-colors duration-300 hover:bg-[var(--surface-subtle)] sm:py-11"
            >
              <div className="flex flex-col gap-6 lg:grid lg:grid-cols-12 lg:items-center lg:gap-6">
                {/* Stretched Case Study Link across primary row content */}
                <TransitionLink
                  href={`/work/${project.slug}`}
                  aria-label={`View ${project.title} case study`}
                  className="flex flex-col gap-4 lg:col-span-9 lg:grid lg:grid-cols-9 lg:items-center lg:gap-6 after:absolute after:inset-0"
                >
                  {/* Index Number */}
                  <div className="flex items-center gap-3 lg:col-span-1">
                    <CipherText
                      text={project.number}
                      active={isRowHovered}
                      className="text-xs tracking-[0.22em] text-[var(--text-slate)] transition-colors duration-300 group-hover:text-[var(--accent)]"
                    />
                  </div>

                  {/* Oversized Kinetic Title + Status Pill */}
                  <div className="flex flex-wrap items-center gap-4 lg:col-span-4">
                    <h3
                      ref={(el) => {
                        titleRefs.current[idx] = el;
                      }}
                      className="font-display text-4xl font-semibold tracking-tight text-[var(--text-ice)] transition-colors duration-300 group-hover:text-[var(--text-hover)] sm:text-5xl md:text-6xl will-change-transform"
                    >
                      {project.title}
                    </h3>

                    {isInProgress && (
                      <span className="inline-flex items-center gap-2 rounded-full border border-[var(--accent)]/30 bg-[var(--accent)]/10 px-3 py-1 font-mono text-[10px] tracking-[0.18em] text-[var(--accent)] uppercase">
                        <span className="relative flex h-2 w-2">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--accent)] opacity-75" />
                          <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--accent)]" />
                        </span>
                        <CipherText
                          text="IN PROGRESS // LAB"
                          active={isRowHovered}
                        />
                      </span>
                    )}
                  </div>

                  {/* Category / Subtitle + Role */}
                  <div className="flex flex-col gap-1 lg:col-span-4">
                    <span className="font-sans text-sm font-medium text-[var(--text-body)] transition-colors duration-300 group-hover:text-[var(--text-ice)] sm:text-base">
                      {project.subtitle}
                    </span>
                    <span className="font-mono text-[11px] tracking-[0.12em] text-[var(--text-slate)]">
                      {project.role}
                    </span>
                  </div>
                </TransitionLink>

                {/* Year & GitHub / Live Demo / Status Column */}
                <div className="relative z-10 flex items-center justify-between gap-4 lg:col-span-3 lg:justify-end">
                  <CipherText
                    text={project.year}
                    active={isRowHovered}
                    className="text-xs tracking-[0.2em] text-[var(--text-slate)]"
                  />

                  {project.githubUrl ? (
                    <Magnetic strength={0.28}>
                      <a
                        href={project.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        data-cursor="OPEN"
                        onClick={(e) => {
                          e.stopPropagation();
                          playClickSound();
                        }}
                        onMouseEnter={() => playHoverSound()}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-chrome)] bg-[var(--surface-charcoal)]/70 px-4 py-2 font-mono text-[11px] tracking-[0.16em] text-[var(--text-ice)] uppercase transition-all duration-300 hover:border-[var(--accent)]/60 hover:bg-[var(--accent)]/10 hover:text-[var(--accent)]"
                      >
                        <CipherText text="GITHUB" />
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    </Magnetic>
                  ) : project.liveUrl ? (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      data-cursor="OPEN"
                      onClick={(e) => {
                        e.stopPropagation();
                        playClickSound();
                      }}
                      onMouseEnter={() => playHoverSound()}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent)]/40 bg-[var(--accent)]/10 px-4 py-2 font-mono text-[11px] tracking-[0.16em] text-[var(--accent)] uppercase transition-all duration-300 hover:border-[var(--accent)] hover:bg-[var(--accent)]/20"
                    >
                      <span>LIVE</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  ) : isInProgress ? (
                    <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border-chrome)] bg-[var(--surface-charcoal)]/40 px-4 py-2 font-mono text-[11px] tracking-[0.16em] text-[var(--text-slate)] uppercase">
                      IN PROGRESS
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border-chrome)] bg-[var(--surface-charcoal)]/40 px-4 py-2 font-mono text-[11px] tracking-[0.16em] text-[var(--text-slate)] uppercase">
                      {project.status}
                    </span>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {/* Floating Shader-Distorted Preview Card (Desktop Hover Only) */}
      {isDesktopPointer && !prefersReducedMotion && hoveredProject && (
        <div
          ref={previewRef}
          aria-hidden="true"
          className="pointer-events-none fixed top-0 left-0 z-40 w-[320px] overflow-hidden rounded-2xl border border-[var(--border-chrome-strong)] bg-[var(--surface-modal)] will-change-transform"
          style={{
            boxShadow:
              "0 24px 64px var(--shadow-ambient), 0 0 28px rgba(var(--accent-rgb), 0.14)",
          }}
        >
          <div className="relative aspect-[16/10] w-full overflow-hidden">
            <ProjectPreviewVisual project={hoveredProject} />
            <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between border-b border-[var(--border-chrome)] bg-[var(--surface-glass-strong)] px-3.5 py-2 backdrop-blur-md">
              <span className="font-mono text-[10px] tracking-[0.2em] text-[var(--text-ice)] uppercase">
                {hoveredProject.number} {"//"} {hoveredProject.title}
              </span>
              <span className="font-mono text-[10px] tracking-[0.18em] text-[var(--accent)]">
                {hoveredProject.year}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/**
 * Selected Work section (#work) with:
 * - Seamless Hero-to-Canvas architectural top bridge
 * - 3 flagship featured project rows separated by 1px --border-chrome hairlines
 * - Floating velocity-skewed preview card + Mercury cursor "VIEW" / "OPEN" states
 * - Lenis velocity-driven kinetic typography on project titles
 * - "Explore More" Liquid Wave transition CTA to /explore
 */
export function SelectedWork(): ReactNode {
  const featuredProjects = PROJECTS.filter((p) => p.featured !== false);

  return (
    <section
      id="work"
      className="relative z-20 -mt-28 w-full bg-transparent text-[var(--text-ice)] sm:-mt-36"
    >
      {/* Seamless Hero-to-Canvas Architectural Transition */}
      <div
        aria-hidden="true"
        className="pointer-events-none relative h-28 w-full overflow-hidden sm:h-36"
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to bottom, rgba(var(--bg-obsidian-rgb), 0) 0%, rgba(var(--bg-obsidian-rgb), 0.72) 56%, var(--bg-obsidian) 100%)",
          }}
        />
        <svg
          viewBox="0 0 1440 120"
          preserveAspectRatio="none"
          className="absolute bottom-0 left-0 h-16 w-full sm:h-20"
        >
          <path
            d="M 0 120 L 0 72 Q 720 0 1440 72 L 1440 120 Z"
            fill="var(--bg-obsidian)"
          />
          <path
            d="M 0 72 Q 720 0 1440 72"
            fill="none"
            stroke="var(--border-chrome)"
            strokeWidth="1.2"
          />
        </svg>
      </div>

      {/* Primary Section Body */}
      <div className="bg-[var(--bg-obsidian)] px-6 pt-10 pb-28 sm:px-[4vw] sm:pt-14 sm:pb-36">
        <div className="mx-auto w-full max-w-7xl">
          {/* Header Row */}
          <div className="mb-12 flex flex-col justify-between gap-4 sm:mb-16 sm:flex-row sm:items-end">
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="h-[2px] w-6 rounded-full bg-[var(--accent)]"
                />
                <span className="font-mono text-xs tracking-[0.22em] text-[var(--text-slate)] uppercase">
                  {"// SELECTED WORK"}
                </span>
              </div>
              <h2 className="font-display text-3xl font-semibold tracking-tight text-[var(--text-ice)] sm:text-4xl md:text-5xl">
                Engineered Systems
              </h2>
            </div>

            <span className="font-mono text-xs tracking-[0.2em] text-[var(--text-slate)] uppercase">
              03 FLAGSHIP SYSTEMS
            </span>
          </div>

          <ProjectCatalogList projects={featuredProjects} />

          {/* Explore More CTA */}
          <div className="mt-14 flex justify-center sm:mt-16">
            <TransitionLink
              href="/explore"
              data-cursor="OPEN"
              className="group inline-flex items-center gap-3 rounded-full border border-[var(--border-chrome-strong)] bg-[var(--surface-glass)] px-7 py-3.5 font-mono text-xs font-medium tracking-[0.18em] text-[var(--text-ice)] uppercase shadow-[inset_0_1px_0_var(--inset-specular)] backdrop-blur-md transition-all duration-300 hover:border-[var(--accent)]/70 hover:bg-[var(--surface-glass-strong)] hover:text-[var(--accent)] hover:shadow-[0_0_28px_rgba(var(--accent-rgb),0.22)]"
            >
              <span>Explore More</span>
              <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </TransitionLink>
          </div>
        </div>
      </div>
    </section>
  );
}
