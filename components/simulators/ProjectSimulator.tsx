"use client";

import { type ReactNode } from "react";
import { MachinedPanel } from "@/components/bench/BenchPrimitives";
import { OpticSimulator } from "@/components/simulators/OpticSimulator";
import { SakshamSimulator } from "@/components/simulators/SakshamSimulator";
import { SanctuarySimulator } from "@/components/simulators/SanctuarySimulator";
import { SparcSimulator } from "@/components/simulators/SparcSimulator";
import { VyomSimulator } from "@/components/simulators/VyomSimulator";
import type { Project } from "@/data/projects";

const SIMULATOR_TITLES: Record<Project["slug"], string> = {
  sparc: "Prompt Router & Semantic Cache Console",
  vyom: "Split-Lens Lunar Registration Console",
  optic: "FP32 → FP16 → INT8 Inference Bench",
  sanctuary: "4-7-8 Breathing Engine & Mood-AI Triage",
  saksham: "Disaster Drill & Readiness Score Console",
};

/**
 * Modular client-side hardware bench console rendered in Station C Dock Bay
 * and embedded on `/work/[slug]` Case Study pages.
 */
export function ProjectSimulator({ project }: { project: Project }): ReactNode {
  return (
    <MachinedPanel
      surface="ceramic"
      label={`BENCH CONSOLE // ${project.title}`}
      serial="CLIENT-SIDE // ZERO BACKEND"
      ledTone="sage"
      className="flex flex-col gap-5"
    >
      <div className="flex flex-col justify-between gap-2 border-b border-[var(--border-chrome)] pb-4 sm:flex-row sm:items-center">
        <h2 className="font-display text-xl font-semibold tracking-tight text-[var(--bench-ink)] sm:text-2xl">
          {SIMULATOR_TITLES[project.slug]}
        </h2>
        <span className="font-mono text-[10px] tracking-[0.16em] text-[var(--bench-ink-muted)] uppercase">
          MODULE {project.number} · {project.status}
        </span>
      </div>

      {project.slug === "sparc" && <SparcSimulator />}
      {project.slug === "vyom" && <VyomSimulator />}
      {project.slug === "optic" && <OpticSimulator />}
      {project.slug === "sanctuary" && <SanctuarySimulator />}
      {project.slug === "saksham" && <SakshamSimulator />}
    </MachinedPanel>
  );
}
