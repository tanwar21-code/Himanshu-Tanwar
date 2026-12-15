"use client";

import type { ReactNode } from "react";

type ScrewSize = "sm" | "md";

/**
 * Recessed CNC hex/slotted fastener head for machined bench plates.
 */
export function ScrewDetail({
  size = "sm",
  angle = 32,
  className = "",
}: {
  size?: ScrewSize;
  angle?: number;
  className?: string;
}): ReactNode {
  const px = size === "md" ? 16 : 12;

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full ${className}`.trim()}
      style={{
        width: px,
        height: px,
        background:
          "radial-gradient(circle at 35% 32%, #EFECE5 0%, #C7C4BB 62%, #9D9A91 100%)",
        boxShadow:
          "inset 0 0.5px 1px rgba(255,255,255,0.85), 0 0 0 1px rgba(42,42,40,0.22), 0 1px 1px rgba(255,255,255,0.65)",
      }}
    >
      <span
        className="block rounded-[1px] bg-[#5C5B55]"
        style={{
          width: Math.round(px * 0.56),
          height: 1.5,
          transform: `rotate(${angle}deg)`,
          boxShadow: "0 0.5px 0 rgba(255,255,255,0.4)",
        }}
      />
    </span>
  );
}

type LedTone = "orange" | "sage" | "amber" | "off";

const LED_STYLES: Record<LedTone, { bg: string; glow: string }> = {
  orange: {
    bg: "#FF4D00",
    glow: "0 0 8px rgba(255, 77, 0, 0.72), inset 0 1px 1px rgba(255, 220, 200, 0.75)",
  },
  sage: {
    bg: "#9AF0C8",
    glow: "0 0 8px rgba(154, 240, 200, 0.75), inset 0 1px 1px rgba(255, 255, 255, 0.85)",
  },
  amber: {
    bg: "#FFB35C",
    glow: "0 0 8px rgba(255, 179, 92, 0.72), inset 0 1px 1px rgba(255, 245, 220, 0.8)",
  },
  off: {
    bg: "#5A5954",
    glow: "inset 0 1px 2px rgba(0, 0, 0, 0.65)",
  },
};

/**
 * Physical recessed bezel LED indicator.
 */
export function BenchLed({
  tone = "orange",
  label,
  className = "",
}: {
  tone?: LedTone;
  label?: string;
  className?: string;
}): ReactNode {
  const style = LED_STYLES[tone];

  return (
    <span className={`inline-flex items-center gap-2 ${className}`.trim()}>
      <span
        aria-hidden="true"
        className="inline-flex h-3 w-3 items-center justify-center rounded-full bg-[#242528] p-[2px]"
        style={{
          boxShadow:
            "inset 0 1px 1px rgba(0,0,0,0.8), 0 1px 0 rgba(255,255,255,0.65)",
        }}
      >
        <span
          className="h-full w-full rounded-full transition-colors duration-150"
          style={{
            backgroundColor: style.bg,
            boxShadow: style.glow,
          }}
        />
      </span>
      {label && (
        <span className="font-mono text-[10px] font-medium tracking-[0.16em] text-[var(--bench-ink-muted)] uppercase">
          {label}
        </span>
      )}
    </span>
  );
}

/**
 * Laser-etched / milled aluminum label.
 */
export function EngravedLabel({
  children,
  muted = false,
  className = "",
}: {
  children: ReactNode;
  muted?: boolean;
  className?: string;
}): ReactNode {
  return (
    <span
      className={`bench-engraved font-mono text-[11px] font-medium tracking-[0.18em] uppercase ${
        muted ? "text-[var(--bench-ink-muted)]" : "text-[var(--bench-ink)]"
      } ${className}`.trim()}
    >
      {children}
    </span>
  );
}

type PanelSurface = "aluminum" | "ceramic" | "carbon";

/**
 * Tactile machined bench plate with optional corner fastener screws,
 * laser-etched station code, and status LED.
 */
export function MachinedPanel({
  children,
  surface = "aluminum",
  label,
  serial,
  ledTone,
  showScrews = true,
  className = "",
}: {
  children: ReactNode;
  surface?: PanelSurface;
  label?: string;
  serial?: string;
  ledTone?: LedTone;
  showScrews?: boolean;
  className?: string;
}): ReactNode {
  const surfaceClass =
    surface === "carbon"
      ? "bench-surface-carbon"
      : surface === "ceramic"
        ? "bench-surface-ceramic"
        : "bench-surface-aluminum";

  return (
    <div className={`relative rounded-xl p-5 sm:p-6 ${surfaceClass} ${className}`.trim()}>
      {showScrews && (
        <>
          <ScrewDetail className="absolute top-2.5 left-2.5" angle={18} />
          <ScrewDetail className="absolute top-2.5 right-2.5" angle={64} />
          <ScrewDetail className="absolute bottom-2.5 left-2.5" angle={-42} />
          <ScrewDetail className="absolute right-2.5 bottom-2.5" angle={82} />
        </>
      )}

      {(label || serial || ledTone) && (
        <div
          className={`mb-4 flex items-center justify-between gap-3 border-b pb-2.5 ${
            surface === "carbon"
              ? "border-white/10"
              : "border-[var(--border-chrome)]"
          }`}
        >
          <div className="flex items-center gap-2.5 pl-2">
            {ledTone && <BenchLed tone={ledTone} />}
            {label && (
              <span
                className={`font-mono text-[11px] font-semibold tracking-[0.18em] uppercase ${
                  surface === "carbon"
                    ? "text-[#E6E4DD]"
                    : "bench-engraved text-[var(--bench-ink)]"
                }`}
              >
                {label}
              </span>
            )}
          </div>
          {serial && (
            <span
              className={`pr-2 font-mono text-[10px] tracking-[0.16em] uppercase ${
                surface === "carbon"
                  ? "text-[#9E9C94]"
                  : "text-[var(--bench-ink-muted)]"
              }`}
            >
              {serial}
            </span>
          )}
        </div>
      )}

      {children}
    </div>
  );
}

/**
 * Physical mechanical slide toggle with safety-orange detent indicator.
 */
export function MachinedToggle({
  checked,
  onChange,
  label,
  offText = "OFF",
  onText = "ON",
  className = "",
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  offText?: string;
  onText?: string;
  className?: string;
}): ReactNode {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={`inline-flex items-center gap-3 rounded-lg border border-[var(--border-chrome-strong)] bg-[var(--bench-aluminum)]/80 px-3 py-1.5 text-left transition-colors duration-150 hover:border-[var(--bench-ink)]/40 ${className}`.trim()}
      style={{
        boxShadow:
          "inset 0 1px 0 rgba(255,255,255,0.7), 0 1px 2px rgba(20,21,23,0.08)",
      }}
    >
      <span className="bench-engraved font-mono text-[10px] font-semibold tracking-[0.16em] text-[var(--bench-ink)] uppercase">
        {label}
      </span>

      <span className="relative inline-flex h-5 w-10 shrink-0 items-center rounded bg-[#242528] p-0.5 shadow-inner">
        <span
          className="h-4 w-4 rounded-[3px] transition-transform duration-150 ease-[var(--ease-mech-click)]"
          style={{
            transform: checked ? "translateX(20px)" : "translateX(0px)",
            backgroundColor: checked ? "#FF4D00" : "#D8D6CF",
            boxShadow: checked
              ? "0 0 8px rgba(255,77,0,0.55), inset 0 1px 0 rgba(255,255,255,0.45)"
              : "inset 0 1px 0 rgba(255,255,255,0.8)",
          }}
        />
      </span>

      <span
        className={`font-mono text-[10px] font-semibold tracking-[0.14em] uppercase ${
          checked ? "text-[var(--bench-orange)]" : "text-[var(--bench-ink-muted)]"
        }`}
      >
        {checked ? onText : offText}
      </span>
    </button>
  );
}
