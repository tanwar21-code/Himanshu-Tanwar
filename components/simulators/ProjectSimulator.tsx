"use client";

import { Terminal } from "lucide-react";
import { type ReactNode } from "react";
import { OpticSimulator } from "@/components/simulators/OpticSimulator";
import { SakshamSimulator } from "@/components/simulators/SakshamSimulator";
import { SanctuarySimulator } from "@/components/simulators/SanctuarySimulator";
import { SparcSimulator } from "@/components/simulators/SparcSimulator";
import { VyomSimulator } from "@/components/simulators/VyomSimulator";
import type { Project } from "@/data/projects";

const SIMULATOR_TITLES: Record<Project["slug"], string> = {
  sparc: "Prompt Router & Semantic Cache Sandbox",
  vyom: "Split-Lens Lunar Registration Slider",
  optic: "FP32 → FP16 → INT8 Inference Benchmark",
  sanctuary: "4-7-8 Breathing Engine & Mood-AI Triage",
  saksham: "Interactive Disaster Drill & Readiness Score",
};

/**
 * Modular client-side interactive simulation container rendered on every
 * `/work/[slug]` case study page directly beneath `ProjectDiagram`.
 */
export function ProjectSimulator({ project }: { project: Project }): ReactNode {
  return (
    <section
      aria-label="Live interactive simulation sandbox"
      data-cv-label="INTERACTIVE_SIMULATOR"
      data-cv-conf="0.99"
      className="relative flex flex-col gap-6 rounded-3xl border border-[rgba(244,246,250,0.12)] bg-[rgba(22,24,31,0.72)] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-xl sm:p-8"
    >
      {/* Sandbox Section Header */}
      <div className="flex flex-col justify-between gap-3 border-b border-[rgba(244,246,250,0.08)] pb-5 sm:flex-row sm:items-center">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <Terminal className="h-3.5 w-3.5 text-[#38BDF8]" />
            <span className="font-mono text-xs tracking-[0.22em] text-[#38BDF8] uppercase">
              LIVE SANDBOX {"//"} INTERACTIVE SIMULATION
            </span>
          </div>
          <h2 className="font-display text-xl font-semibold tracking-tight text-[#F4F6FA] sm:text-2xl">
            {SIMULATOR_TITLES[project.slug]}
          </h2>
        </div>

        <span className="inline-flex w-fit items-center gap-2 rounded-full border border-[rgba(244,246,250,0.12)] bg-[#0B0C10]/70 px-3.5 py-1.5 font-mono text-[10px] tracking-[0.16em] text-[#8E95A5] uppercase">
          <span className="h-1.5 w-1.5 rounded-full bg-[#38BDF8]" />
          CLIENT-SIDE SANDBOX
        </span>
      </div>

      {/* Slug-Routed Simulator */}
      {project.slug === "sparc" && <SparcSimulator />}
      {project.slug === "vyom" && <VyomSimulator />}
      {project.slug === "optic" && <OpticSimulator />}
      {project.slug === "sanctuary" && <SanctuarySimulator />}
      {project.slug === "saksham" && <SakshamSimulator />}
    </section>
  );
}
