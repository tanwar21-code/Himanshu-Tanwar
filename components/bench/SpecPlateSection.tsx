"use client";

import { ArrowUpRight, Layers } from "lucide-react";
import Image from "next/image";
import { type ReactNode, useState } from "react";
import { MachinedPanel } from "@/components/bench/BenchPrimitives";
import { TransitionLink } from "@/components/LiquidTransition";
import { CREDENTIAL_URL, TEARDOWN_LAYERS } from "@/data/teardown";

/**
 * Station D Reduced-Motion Static Fallback:
 * Illuminated DeepLearning.AI × Stanford certificate, interactive 6-layer
 * Engineer's Teardown accordion/stack, and clean readable spec sheet.
 */
export function SpecPlateSection(): ReactNode {
  const [selectedIdx, setSelectedIdx] = useState(4); // Processor default
  const activeLayer = TEARDOWN_LAYERS[selectedIdx] ?? TEARDOWN_LAYERS[4];

  return (
    <div className="pointer-events-auto grid w-full grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left: Framed Real ML Certificate */}
      <MachinedPanel
        surface="aluminum"
        label="VERIFIED CREDENTIAL // ML SPECIALIZATION"
        serial="JUNE 2026"
        ledTone="sage"
        className="flex flex-col justify-between gap-4 lg:col-span-5"
      >
        <div className="overflow-hidden rounded-lg border border-[var(--border-chrome-strong)] bg-white shadow-sm">
          <Image
            src="/images/certificate.png"
            alt="DeepLearning.AI and Stanford Online Machine Learning Specialization Certificate issued to Himanshu Tanwar"
            width={1600}
            height={1200}
            className="h-auto w-full object-contain"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="font-mono text-xs text-[var(--bench-ink-muted)]">
            DeepLearning.AI × Stanford Online · Andrew Ng
          </span>
          <a
            href={CREDENTIAL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--bench-orange)] bg-[var(--bench-orange)] px-3.5 py-2 font-mono text-[11px] font-semibold tracking-[0.14em] text-[var(--bench-ceramic)] uppercase transition-colors hover:bg-[var(--hero-light-hover)]"
          >
            <span>Verify Credential</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </MachinedPanel>

      {/* Right: Interactive 6-Layer Engineer's Teardown + Crisp Spec Sheet */}
      <div className="bench-surface-carbon flex flex-col gap-5 rounded-xl p-5 text-[#FBFAF7] lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
          <div>
            <p className="font-mono text-[11px] tracking-[0.16em] text-[var(--bench-orange)] uppercase">
              STATION D // ENGINEER&apos;S HARDWARE TEARDOWN
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold tracking-tight">
              <span style={{ fontFamily: "var(--font-hand)" }} className="text-3xl">
                Himanshu Tanwar
              </span>{" "}
              <span className="font-mono text-xs font-medium text-white/60">
                · 6-LAYER SYSTEM STACK
              </span>
            </h2>
          </div>
          <TransitionLink
            href="/explore"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 font-mono text-[11px] font-semibold tracking-[0.12em] uppercase transition-colors hover:border-[var(--bench-orange)] hover:text-[var(--bench-orange)]"
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Open Probe Report →</span>
          </TransitionLink>
        </div>

        {/* Selectable Exploded Stack */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {[...TEARDOWN_LAYERS].reverse().map((layer) => {
            const origIdx = TEARDOWN_LAYERS.findIndex((l) => l.id === layer.id);
            const active = origIdx === selectedIdx;
            return (
              <button
                key={layer.id}
                type="button"
                onClick={() => setSelectedIdx(origIdx)}
                className={`rounded-lg border px-3 py-2 text-left transition-colors ${
                  active
                    ? "border-[var(--bench-orange)] bg-white/10"
                    : "border-white/10 bg-black/25 hover:border-white/25"
                }`}
              >
                <p className="font-mono text-[10px] font-bold" style={{ color: layer.accentColor }}>
                  {layer.layerNumber} · {layer.hardwarePart.toUpperCase()}
                </p>
                <p className="mt-0.5 text-xs font-semibold text-white">
                  {layer.discipline}
                </p>
              </button>
            );
          })}
        </div>

        {/* Crisp Readable Selected Layer Specification */}
        <div className="rounded-lg border border-white/10 bg-[#FAF8F2] p-5 text-[#0F172A]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
            <span className="font-mono text-xs font-bold text-[var(--bench-orange)] uppercase">
              {activeLayer.layerNumber} {"//"} {activeLayer.hardwarePart} —{" "}
              {activeLayer.discipline}
            </span>
            <span className="font-mono text-[11px] text-slate-500">
              {activeLayer.projects.join(" · ")}
            </span>
          </div>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-700">
            {activeLayer.summary}
          </p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {activeLayer.skills.map((skill) => (
              <span
                key={skill}
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1 font-mono text-xs font-semibold text-slate-900"
              >
                {skill}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
