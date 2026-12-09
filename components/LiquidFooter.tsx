"use client";

import { useLenis } from "lenis/react";
import { ArrowUp, ArrowUpRight, Check, Copy } from "lucide-react";
import {
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { CipherText } from "@/components/CipherText";
import { Magnetic } from "@/components/Magnetic";
import { useSystem } from "@/context/SystemContext";
import { playClickSound, playHoverSound } from "@/lib/sound";

const EMAIL = "hitanwar@hotmail.com";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

const SOCIAL_LINKS = [
  { label: "GitHub", href: "https://github.com/tanwar21-code" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/himanshu-tanwar-ai" },
  { label: "Instagram", href: "https://www.instagram.com/hi_tanwar" },
] as const;

function subscribeReducedMotion(callback: () => void): () => void {
  const mq = window.matchMedia(REDUCED_MOTION_QUERY);
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getReducedMotionSnapshot(): boolean {
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function getServerFalseSnapshot(): boolean {
  return false;
}

type Ripple = {
  x: number;
  y: number;
  age: number;
  maxRadius: number;
  strength: number;
};

/**
 * Full-viewport Liquid Footer CTA (#contact) echoing the Hero's 2-second
 * self-healing liquid physics, with copy-to-clipboard micro-interaction,
 * direct mailto trigger, magnetic cipher social links, and Lenis Back-to-Top.
 */
export function LiquidFooter(): ReactNode {
  const prefersReducedMotion = useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    getServerFalseSnapshot
  );

  const { telemetryRef } = useSystem();
  const lenis = useLenis();
  const footerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isFooterVisible, setIsFooterVisible] = useState(false);

  const [copied, setCopied] = useState(false);
  const [hoveredTarget, setHoveredTarget] = useState<string | null>(null);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const liquidRef = useRef({
    targetX: 0.5,
    targetY: 0.5,
    blobX: 0.5,
    blobY: 0.5,
    lastMoveX: 0.5,
    lastMoveY: 0.5,
    energy: 0,
    ambientBassEnergy: 0,
    lastMoveTime: 0,
    lastRippleTime: 0,
    isHoveringCta: false,
    ripples: [] as Ripple[],
  });

  // Pause canvas loop when footer is outside the viewport
  useEffect(() => {
    const el = footerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsFooterVisible(entry.isIntersecting);
        }
      },
      { threshold: 0.01 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // 2-second self-healing liquid blob & ripple simulation
  useEffect(() => {
    if (prefersReducedMotion || !isFooterVisible) return;

    const canvas = canvasRef.current;
    const container = footerRef.current;
    const telemetry = telemetryRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);

    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const state = liquidRef.current;
      const recentlyMoved = now - state.lastMoveTime < 90;

      // Smoothly follow pointer
      state.blobX += (state.targetX - state.blobX) * (1 - Math.exp(-dt * 8));
      state.blobY += (state.targetY - state.blobY) * (1 - Math.exp(-dt * 8));

      // 2.0-second self-healing decay when cursor stops moving or leaves trigger
      if (state.isHoveringCta && recentlyMoved) {
        state.energy = Math.min(1, state.energy + dt * 5.5);
      } else {
        state.energy = Math.max(
          0,
          state.energy * Math.exp(-dt * 1.75) - dt * 0.014
        );
      }

      // Bass-reactive radial blob energy settling over ~2.0 seconds when paused
      const audioBass = telemetry.audioBass;
      if (audioBass > 0.002) {
        state.ambientBassEnergy = Math.max(
          state.ambientBassEnergy,
          Math.min(1, audioBass * 0.72)
        );
      } else {
        state.ambientBassEnergy = Math.max(
          0,
          state.ambientBassEnergy * Math.exp(-dt * 1.75) - dt * 0.012
        );
      }

      ctx.clearRect(0, 0, width, height);

      const [sr, sg, sb] = telemetry.theme.shaderAccentRgb;

      // Fluid theme-accent radial glow blob modulated by cursor + bass energy
      const combinedEnergy = Math.max(state.energy, state.ambientBassEnergy);
      if (combinedEnergy > 0.002) {
        const cx = state.blobX * width;
        const cy = state.blobY * height;
        const bassScale = 1 + audioBass * 0.12;
        const radius =
          Math.max(width, height) *
          (0.28 + combinedEnergy * 0.16) *
          bassScale;
        const alphaBoost = 1 + audioBass * 0.55;
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
        grad.addColorStop(
          0,
          `rgba(${sr}, ${sg}, ${sb}, ${(0.18 * combinedEnergy * alphaBoost).toFixed(4)})`
        );
        grad.addColorStop(
          0.45,
          `rgba(${sr}, ${sg}, ${sb}, ${(0.07 * combinedEnergy * alphaBoost).toFixed(4)})`
        );
        grad.addColorStop(1, `rgba(${sr}, ${sg}, ${sb}, 0)`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      // Advance & draw self-healing concentric ripples (2.0s lifespan)
      const nextRipples: Ripple[] = [];
      let maxRippleRemaining = 0;
      for (let i = 0; i < state.ripples.length; i++) {
        const r = state.ripples[i];
        r.age += dt / 2.0;
        if (r.age < 1) {
          nextRipples.push(r);
          maxRippleRemaining = Math.max(maxRippleRemaining, 1 - r.age);
          const eased = 1 - Math.pow(1 - r.age, 2.4);
          const currentRadius = 18 + eased * r.maxRadius;
          const alpha = Math.pow(1 - r.age, 1.8) * 0.34 * r.strength;

          ctx.beginPath();
          ctx.arc(r.x * width, r.y * height, currentRadius, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(${sr}, ${sg}, ${sb}, ${alpha.toFixed(4)})`;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }
      state.ripples = nextRipples;
      telemetry.footerDecay = Math.max(
        0,
        Math.min(1, Math.max(state.energy, maxRippleRemaining))
      );

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      telemetry.footerDecay = 0;
    };
  }, [isFooterVisible, prefersReducedMotion, telemetryRef]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    };
  }, []);

  const emitRipple = (
    normX: number,
    normY: number,
    maxRadius: number,
    strength: number
  ) => {
    const state = liquidRef.current;
    if (state.ripples.length >= 10) {
      state.ripples.shift();
    }
    state.ripples.push({
      x: normX,
      y: normY,
      age: 0,
      maxRadius,
      strength,
    });
  };

  const handleCtaPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion) return;
    const container = footerRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));

    const state = liquidRef.current;
    const dist = Math.hypot(nx - state.lastMoveX, ny - state.lastMoveY);
    state.targetX = nx;
    state.targetY = ny;
    state.isHoveringCta = true;

    if (dist > 0.001) {
      const now = performance.now();
      state.lastMoveX = nx;
      state.lastMoveY = ny;
      state.lastMoveTime = now;

      if (now - state.lastRippleTime > 110) {
        state.lastRippleTime = now;
        emitRipple(nx, ny, 220, 0.75);
      }
    }
  };

  const handleCtaPointerLeave = () => {
    liquidRef.current.isHoveringCta = false;
  };

  const handleCopyEmail = async (e: React.MouseEvent<HTMLButtonElement>) => {
    playClickSound();

    // Emit liquid confirmation pulse from click location
    const container = footerRef.current;
    if (container && !prefersReducedMotion) {
      const rect = container.getBoundingClientRect();
      const nx = Math.max(
        0,
        Math.min(1, (e.clientX - rect.left) / Math.max(rect.width, 1))
      );
      const ny = Math.max(
        0,
        Math.min(1, (e.clientY - rect.top) / Math.max(rect.height, 1))
      );
      emitRipple(nx, ny, 380, 1.0);
    }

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
      // Fallback ignored if clipboard permissions are blocked
    }

    setCopied(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => {
      setCopied(false);
    }, 2500);
  };

  const handleBackToTop = () => {
    playClickSound();
    if (lenis && !prefersReducedMotion) {
      lenis.scrollTo(0, { duration: 1.25 });
    } else {
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion ? "auto" : "smooth",
      });
    }
  };

  return (
    <footer
      id="contact"
      ref={footerRef}
      className="relative z-20 flex min-h-[85vh] w-full flex-col justify-between overflow-hidden border-t border-[var(--border-chrome)] bg-[var(--bg-obsidian)] px-6 pt-24 pb-8 text-[var(--text-ice)] sm:px-[4vw] sm:pt-32 sm:pb-10"
    >
      {/* Interactive 2-Second Self-Healing Liquid Field */}
      {!prefersReducedMotion && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 h-full w-full"
        />
      )}

      {/* Centerpiece CTA Block */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col items-start justify-center py-12">
        <div
          onPointerMove={handleCtaPointerMove}
          onPointerLeave={handleCtaPointerLeave}
          className="flex max-w-4xl flex-col items-start gap-6 sm:gap-8"
        >
          {/* Eyebrow Tag */}
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="h-[2px] w-6 rounded-full bg-[var(--accent)]"
            />
            <span className="font-mono text-xs tracking-[0.22em] text-[var(--text-slate)] uppercase">
              04 // INITIATE CONTACT
            </span>
          </div>

          {/* Oversized Display Headline */}
          <h2 className="font-display text-6xl font-semibold tracking-tight text-[var(--text-ice)] sm:text-7xl md:text-8xl lg:text-[7rem] lg:leading-[0.98]">
            Let&apos;s Talk
          </h2>

          {/* Tactile Email Copy Trigger + Direct Mailto Action */}
          <div className="flex flex-col items-start gap-5 pt-2 sm:flex-row sm:items-center sm:gap-6">
            <button
              type="button"
              onClick={handleCopyEmail}
              onMouseEnter={() => {
                setHoveredTarget("email");
                playHoverSound();
              }}
              onMouseLeave={() => setHoveredTarget(null)}
              data-cursor="COPY"
              aria-label={`Copy ${EMAIL} to clipboard`}
              className="group relative inline-flex items-center gap-3 py-1.5 text-left font-display text-2xl font-medium tracking-tight text-[var(--text-ice)] transition-all duration-300 hover:text-[var(--text-hover)] hover:drop-shadow-[0_0_24px_rgba(var(--accent-rgb),0.55)] sm:text-3xl md:text-4xl"
            >
              <span>{EMAIL}</span>
              <Copy className="h-4 w-4 text-[var(--text-slate)] transition-colors duration-300 group-hover:text-[var(--accent)] sm:h-5 sm:w-5" />
              {/* Underline Sweep */}
              <span
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-[2px] origin-left scale-x-0 bg-gradient-to-r from-[var(--text-ice)] via-[var(--accent)] to-[var(--accent)] shadow-[0_0_12px_var(--accent-glow)] transition-transform duration-500 ease-out group-hover:scale-x-100"
              />
            </button>

            <Magnetic strength={0.28}>
              <a
                href={`mailto:${EMAIL}`}
                onClick={() => playClickSound()}
                onMouseEnter={() => {
                  setHoveredTarget("mailto");
                  playHoverSound();
                }}
                onMouseLeave={() => setHoveredTarget(null)}
                data-cursor="OPEN"
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-chrome)] bg-[var(--surface-charcoal)]/75 px-4 py-2 font-mono text-[11px] font-medium tracking-[0.16em] text-[var(--text-ice)] uppercase transition-all duration-300 hover:border-[var(--accent)]/60 hover:bg-[var(--accent)]/10 hover:text-[var(--accent)]"
              >
                <CipherText
                  text="OPEN MAIL"
                  active={hoveredTarget === "mailto"}
                />
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </Magnetic>
          </div>

          {/* Copy Confirmation Status Badge */}
          <div className="min-h-[28px]">
            <div
              role="status"
              aria-live="polite"
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1 font-mono text-[11px] tracking-[0.18em] uppercase transition-all duration-300 ${
                copied
                  ? "translate-y-0 border-[var(--accent)]/45 bg-[var(--accent)]/12 text-[var(--accent)] opacity-100 shadow-[0_0_16px_var(--accent-glow)]"
                  : hoveredTarget === "email"
                    ? "translate-y-0 border-[var(--border-chrome)] bg-[var(--surface-charcoal)]/60 text-[var(--text-slate)] opacity-100"
                    : "-translate-y-1 border-transparent bg-transparent text-transparent opacity-0 pointer-events-none"
              }`}
            >
              {copied ? (
                <>
                  <span>COPIED TO CLIPBOARD</span>
                  <Check className="h-3.5 w-3.5" />
                </>
              ) : (
                <span>CLICK TO COPY ADDRESS</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Minimal Bottom Footer Bar */}
      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col items-start justify-between gap-5 border-t border-[var(--border-chrome)] pt-7 sm:flex-row sm:items-center">
        {/* Left: Copyright */}
        <p className="font-mono text-xs tracking-[0.14em] text-[var(--text-slate)]">
          © 2026 Himanshu Tanwar
        </p>

        {/* Center: Magnetic Cipher Social Links */}
        <nav aria-label="Social links">
          <ul className="flex flex-wrap items-center gap-6 sm:gap-8">
            {SOCIAL_LINKS.map((link) => (
              <li key={link.label}>
                <Magnetic strength={0.28}>
                  <a
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-cursor="OPEN"
                    onClick={() => playClickSound()}
                    onMouseEnter={() => {
                      setHoveredTarget(link.label);
                      playHoverSound();
                    }}
                    onMouseLeave={() => setHoveredTarget(null)}
                    className="inline-flex items-center gap-1.5 py-1 font-mono text-xs tracking-[0.16em] text-[var(--text-slate)] uppercase transition-colors duration-300 hover:text-[var(--accent)]"
                  >
                    <CipherText
                      text={link.label}
                      active={hoveredTarget === link.label}
                    />
                    <ArrowUpRight className="h-3.5 w-3.5 opacity-70" />
                  </a>
                </Magnetic>
              </li>
            ))}
          </ul>
        </nav>

        {/* Right: Smooth Lenis Back to Top */}
        <Magnetic strength={0.28}>
          <button
            type="button"
            onClick={handleBackToTop}
            onMouseEnter={() => {
              setHoveredTarget("top");
              playHoverSound();
            }}
            onMouseLeave={() => setHoveredTarget(null)}
            className="inline-flex items-center gap-2 rounded-full border border-[var(--border-chrome)] bg-[var(--surface-charcoal)]/60 px-4 py-2 font-mono text-xs tracking-[0.16em] text-[var(--text-ice)] uppercase transition-all duration-300 hover:border-[var(--accent)]/60 hover:bg-[var(--accent)]/10 hover:text-[var(--accent)]"
          >
            <CipherText text="Back to Top" active={hoveredTarget === "top"} />
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
        </Magnetic>
      </div>
    </footer>
  );
}
