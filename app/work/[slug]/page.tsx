import { ArrowLeft, ArrowUpRight, Cpu, Layers, ShieldAlert } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BenchLed, MachinedPanel } from "@/components/bench/BenchPrimitives";
import { CaseStudyModuleHero } from "@/components/bench/CaseStudyModuleHero";
import { CipherText } from "@/components/CipherText";
import { TransitionLink } from "@/components/LiquidTransition";
import { ProjectDiagram } from "@/components/ProjectDiagram";
import { ProjectSimulator } from "@/components/simulators/ProjectSimulator";
import { PROJECTS, getProjectBySlug } from "@/data/projects";

export function generateStaticParams() {
  return PROJECTS.map((project) => ({
    slug: project.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const project = getProjectBySlug(slug);

  if (!project) {
    return {
      title: "Project Not Found",
    };
  }

  const title = `${project.title} — ${project.subtitle}`;
  return {
    title,
    description: project.summary,
    openGraph: {
      title: `${title} | Himanshu Tanwar`,
      description: project.summary,
      type: "article",
    },
  };
}

export default async function CaseStudyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);

  if (!project) {
    notFound();
  }

  const currentIndex = PROJECTS.findIndex((p) => p.slug === project.slug);
  const nextProject = PROJECTS[(currentIndex + 1) % PROJECTS.length];
  const isInProgress = project.status === "IN PROGRESS";

  return (
    <main className="min-h-screen w-full bg-[var(--bench-alabaster)] px-6 pt-28 pb-24 text-[var(--bench-ink)] sm:px-[4vw] sm:pt-32 sm:pb-32">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-10 sm:gap-12">
        {/* Top Back Navigation */}
        <div className="flex items-center justify-between border-b border-[var(--border-chrome)] pb-5">
          <TransitionLink
            href="/#work"
            className="inline-flex items-center gap-2.5 font-mono text-xs tracking-[0.18em] text-[var(--bench-ink-muted)] uppercase transition-colors hover:text-[var(--bench-orange)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <CipherText text="Back to Module Tray" />
          </TransitionLink>

          <span className="font-mono text-xs tracking-[0.2em] text-[var(--bench-ink-muted)]">
            MODULE {project.number} {"//"} {project.year}
          </span>
        </div>

        {/* Functional Block Hero + Metadata */}
        <header className="flex flex-col gap-6">
          <CaseStudyModuleHero
            slug={project.slug}
            number={project.number}
            title={project.title}
          />

          <MachinedPanel
            surface="ceramic"
            label={`FUNCTIONAL BLOCK // ${project.title}`}
            serial={`${project.year} · ${project.status}`}
            ledTone={isInProgress ? "amber" : "sage"}
            className="flex flex-col gap-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono text-xs font-semibold tracking-[0.18em] text-[var(--bench-orange)] uppercase">
                {project.role}
              </span>
              <BenchLed
                tone={isInProgress ? "amber" : "sage"}
                label={isInProgress ? "IN PROGRESS // LAB" : project.status}
              />
            </div>

            <div className="flex flex-col gap-2">
              <h1 className="font-display text-4xl font-bold tracking-tight text-[var(--bench-ink)] sm:text-5xl md:text-6xl">
                {project.title}
              </h1>
              <p className="font-display text-lg font-medium text-[var(--text-body)] sm:text-2xl">
                {project.subtitle}
              </p>
            </div>

            <p className="max-w-3xl font-sans text-sm leading-relaxed text-[var(--text-body)] sm:text-base">
              {project.summary}
            </p>

            {/* Tech Stack Tags */}
            <div className="flex flex-wrap gap-2">
              {project.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded border border-[var(--border-chrome-strong)] bg-[var(--bench-aluminum)]/55 px-3 py-1 font-mono text-[11px] tracking-[0.1em] text-[var(--bench-ink)]"
                >
                  {tag}
                </span>
              ))}
            </div>

            {/* Real External Actions */}
            {(project.liveUrl || project.githubUrl || isInProgress) && (
              <div className="flex flex-wrap items-center gap-3 border-t border-[var(--border-chrome)] pt-4">
                {project.liveUrl && (
                  <a
                    href={project.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg border border-[var(--bench-orange)] bg-[var(--bench-orange)] px-5 py-2.5 font-mono text-xs font-semibold tracking-[0.16em] text-[var(--bench-ceramic)] uppercase transition-colors hover:bg-[var(--hero-light-hover)]"
                  >
                    <span>LIVE DEMO</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                )}

                {project.githubUrl && (
                  <a
                    href={project.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-chrome-strong)] bg-[var(--bench-aluminum)]/70 px-5 py-2.5 font-mono text-xs font-semibold tracking-[0.16em] text-[var(--bench-ink)] uppercase transition-colors hover:border-[var(--bench-orange)] hover:text-[var(--bench-orange)]"
                  >
                    <span>View Source on GitHub</span>
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                )}

                {!project.githubUrl && !project.liveUrl && isInProgress && (
                  <span className="inline-flex items-center gap-2.5 rounded-lg border border-[var(--border-chrome)] bg-[var(--bench-aluminum)]/45 px-4 py-2 font-mono text-xs tracking-[0.14em] text-[var(--bench-ink-muted)]">
                    <BenchLed tone="amber" />
                    Active Lab Build — Repository Publishing Soon
                  </span>
                )}
              </div>
            )}
          </MachinedPanel>
        </header>

        {/* Blueprint Technical Schematic */}
        <ProjectDiagram project={project} />

        {/* Embedded Hardware Bench-Test Simulator Console */}
        <ProjectSimulator project={project} />

        {/* Spec-Sheet Challenge & Architecture Panels */}
        <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <MachinedPanel
            surface="aluminum"
            label="SPEC 01 // CORE CHALLENGE"
            serial="CONSTRAINTS"
            className="flex flex-col gap-3"
          >
            <div className="flex items-center gap-2 text-[var(--bench-orange)]">
              <ShieldAlert className="h-4 w-4" />
              <span className="font-mono text-[11px] font-semibold uppercase">
                Problem Statement
              </span>
            </div>
            <p className="font-sans text-sm leading-relaxed text-[var(--text-body)] sm:text-base">
              {project.challenge}
            </p>
          </MachinedPanel>

          <MachinedPanel
            surface="aluminum"
            label="SPEC 02 // SYSTEM ARCHITECTURE"
            serial="TOPOLOGY"
            className="flex flex-col gap-3"
          >
            <div className="flex items-center gap-2 text-[var(--bench-orange)]">
              <Layers className="h-4 w-4" />
              <span className="font-mono text-[11px] font-semibold uppercase">
                Engineering Solution
              </span>
            </div>
            <p className="font-sans text-sm leading-relaxed text-[var(--text-body)] sm:text-base">
              {project.architecture}
            </p>
          </MachinedPanel>
        </section>

        {/* Optional 6-Step Learning Flow (SAKSHAM) */}
        {project.learningFlow && project.learningFlow.length > 0 && (
          <MachinedPanel
            surface="ceramic"
            label="SPEC 03 // HAZARD LEARNING PROGRESSION"
            serial="LEARN · PRACTICE · MEASURE · RESPOND"
            className="flex flex-col gap-4"
          >
            <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
              {project.learningFlow.map((step, idx) => (
                <li
                  key={step}
                  className="flex flex-col justify-between gap-2 rounded-lg border border-[var(--border-chrome)] bg-[var(--bench-alabaster)] p-3.5"
                >
                  <span className="font-mono text-[10px] font-semibold tracking-[0.18em] text-[var(--bench-orange)]">
                    0{idx + 1}
                  </span>
                  <span className="font-display text-sm font-semibold text-[var(--bench-ink)]">
                    {step}
                  </span>
                </li>
              ))}
            </ol>
          </MachinedPanel>
        )}

        {/* Optional Feature Breakdown Groups (SANCTUARY / SAKSHAM) */}
        {project.featureGroups && project.featureGroups.length > 0 && (
          <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {project.featureGroups.map((group) => (
              <MachinedPanel
                key={group.heading}
                surface="ceramic"
                label={group.heading}
                serial="CAPABILITIES"
                className="flex flex-col gap-4"
              >
                <ul className="flex flex-col divide-y divide-[var(--border-chrome)]">
                  {group.items.map((item) => (
                    <li key={item.title} className="py-3 first:pt-0 last:pb-0">
                      <h3 className="font-display text-base font-semibold text-[var(--bench-ink)]">
                        {item.title}
                      </h3>
                      <p className="mt-1 font-sans text-sm leading-relaxed text-[var(--text-body)]">
                        {item.detail}
                      </p>
                    </li>
                  ))}
                </ul>
              </MachinedPanel>
            ))}
          </section>
        )}

        {/* Optional Hardware Benchmark Matrix (OPTIC) */}
        {project.benchmarks && project.benchmarks.length > 0 && (
          <MachinedPanel
            surface="ceramic"
            label="SPEC 03 // HARDWARE BENCHMARK MATRIX"
            serial="FP32 VS FP16 VS INT8"
            ledTone="amber"
            className="flex flex-col gap-5"
          >
            <div className="flex items-center gap-2 font-mono text-xs text-[var(--bench-ink-muted)]">
              <Cpu className="h-4 w-4 text-[var(--bench-orange)]" />
              <span>TensorRT Target Telemetry</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[var(--border-chrome-strong)] font-mono text-[11px] tracking-[0.16em] text-[var(--bench-ink-muted)] uppercase">
                    <th className="py-3 pr-4 font-semibold">Precision</th>
                    <th className="py-3 px-4 font-semibold">Throughput</th>
                    <th className="py-3 px-4 font-semibold">VRAM Footprint</th>
                    <th className="py-3 px-4 font-semibold">Accuracy (mAP)</th>
                    <th className="py-3 pl-4 text-right font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-chrome)] font-mono text-xs sm:text-sm">
                  {project.benchmarks.map((row) => {
                    const isActiveTarget = row.status === "In Progress";
                    return (
                      <tr
                        key={row.precision}
                        className="transition-colors hover:bg-[var(--surface-subtle)]"
                      >
                        <td className="py-4 pr-4 font-semibold text-[var(--bench-ink)]">
                          {row.precision}
                        </td>
                        <td
                          className={`py-4 px-4 ${
                            isActiveTarget
                              ? "font-semibold text-[var(--bench-orange)]"
                              : "text-[var(--text-body)]"
                          }`}
                        >
                          {row.fps}
                        </td>
                        <td className="py-4 px-4 text-[var(--text-body)]">
                          {row.vram}
                        </td>
                        <td className="py-4 px-4 text-[var(--text-body)]">
                          {row.map}
                        </td>
                        <td className="py-4 pl-4 text-right">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-0.5 text-[10px] tracking-[0.14em] uppercase ${
                              isActiveTarget
                                ? "border-[var(--bench-orange)] bg-[var(--bench-orange)]/12 font-semibold text-[var(--bench-orange)]"
                                : "border-[var(--border-chrome-strong)] bg-[var(--bench-aluminum)]/55 text-[var(--bench-ink)]"
                            }`}
                          >
                            {row.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </MachinedPanel>
        )}

        {/* Next Module Footer Transition */}
        <footer className="border-t border-[var(--border-chrome)] pt-8">
          <TransitionLink
            href={`/work/${nextProject.slug}`}
            className="bench-surface-aluminum group flex flex-col justify-between gap-4 rounded-xl p-6 transition-colors duration-150 hover:border-[var(--bench-orange)] sm:flex-row sm:items-center sm:p-7"
          >
            <div className="flex flex-col gap-1">
              <span className="font-mono text-[11px] tracking-[0.18em] text-[var(--bench-ink-muted)] uppercase">
                Next Functional Block // {nextProject.number}
              </span>
              <span className="font-display text-2xl font-semibold tracking-tight text-[var(--bench-ink)] transition-colors group-hover:text-[var(--bench-orange)] sm:text-3xl">
                {nextProject.title} — {nextProject.subtitle}
              </span>
            </div>

            <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold tracking-[0.16em] text-[var(--bench-orange)] uppercase">
              <CipherText text="Inspect Module" />
              <ArrowUpRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </span>
          </TransitionLink>
        </footer>
      </div>
    </main>
  );
}
