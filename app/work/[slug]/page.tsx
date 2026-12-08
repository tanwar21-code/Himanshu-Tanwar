import { ArrowLeft, ArrowUpRight, Cpu, Layers, ShieldAlert } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CipherText } from "@/components/CipherText";
import { TransitionLink } from "@/components/LiquidTransition";
import { Magnetic } from "@/components/Magnetic";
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
    <main className="min-h-screen w-full bg-[var(--bg-obsidian)] px-6 pt-28 pb-28 text-[var(--text-ice)] sm:px-[4vw] sm:pt-36 sm:pb-36">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-12 sm:gap-16">
        {/* Top Back Navigation */}
        <div className="flex items-center justify-between border-b border-[var(--border-chrome)] pb-6">
          <Magnetic strength={0.22}>
            <TransitionLink
              href="/#work"
              data-cursor="OPEN"
              className="inline-flex items-center gap-2.5 font-mono text-xs tracking-[0.18em] text-[var(--text-slate)] uppercase transition-colors hover:text-[var(--accent-cyan)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <CipherText text="Back to Selected Work" />
            </TransitionLink>
          </Magnetic>

          <span className="font-mono text-xs tracking-[0.2em] text-[var(--text-slate)]">
            {project.number} {"//"} {project.year}
          </span>
        </div>

        {/* Case Study Hero Header */}
        <header className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-xs tracking-[0.2em] text-[var(--accent-cyan)] uppercase">
              {project.role}
            </span>

            {isInProgress ? (
              <span className="inline-flex items-center gap-2 rounded-full border border-[var(--accent-cyan)]/30 bg-[var(--accent-cyan)]/10 px-3 py-1 font-mono text-[10px] tracking-[0.18em] text-[var(--accent-cyan)] uppercase">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[var(--accent-cyan)] opacity-75" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--accent-cyan)]" />
                </span>
                IN PROGRESS // LAB
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full border border-[var(--border-chrome)] bg-[var(--surface-charcoal)] px-3 py-1 font-mono text-[10px] tracking-[0.18em] text-[var(--text-slate)] uppercase">
                {project.status}
              </span>
            )}
          </div>

          <div className="flex flex-col gap-3">
            <h1 className="font-display text-5xl font-semibold tracking-tight text-[var(--text-ice)] sm:text-6xl md:text-7xl">
              {project.title}
            </h1>
            <p className="font-display text-xl font-medium text-[#CBD5E1] sm:text-2xl">
              {project.subtitle}
            </p>
          </div>

          <p className="max-w-3xl font-sans text-base leading-relaxed text-[var(--text-slate)] sm:text-lg">
            {project.summary}
          </p>

          {/* Tech Stack Tags */}
          <div className="flex flex-wrap gap-2.5 pt-1">
            {project.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-[var(--border-chrome)] bg-[var(--surface-charcoal)]/70 px-3.5 py-1.5 font-mono text-[11px] tracking-[0.12em] text-[var(--text-ice)]/90"
              >
                <CipherText text={tag} />
              </span>
            ))}
          </div>

          {/* Primary Actions: Live Demo, GitHub Link, or Active Lab Build Badge */}
          {(project.liveUrl || project.githubUrl || isInProgress) && (
            <div className="flex flex-wrap items-center gap-3 pt-2">
              {project.liveUrl && (
                <a
                  href={project.liveUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-cursor="OPEN"
                  className="inline-flex items-center gap-2.5 rounded-full border border-[var(--accent-cyan)]/55 bg-[var(--accent-cyan)]/12 px-6 py-3 font-mono text-xs font-medium tracking-[0.18em] text-[var(--text-ice)] uppercase shadow-[0_0_24px_var(--accent-cyan-glow)] transition-all duration-300 hover:border-[var(--accent-cyan)] hover:bg-[var(--accent-cyan)]/22 hover:text-white"
                >
                  <span>LIVE DEMO</span>
                  <ArrowUpRight className="h-4 w-4 text-[var(--accent-cyan)]" />
                </a>
              )}

              {project.githubUrl && (
                <Magnetic strength={0.25}>
                  <a
                    href={project.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-cursor="OPEN"
                    className="inline-flex items-center gap-2.5 rounded-full border border-[var(--accent-cyan)]/50 bg-[var(--accent-cyan)]/10 px-6 py-3 font-mono text-xs font-medium tracking-[0.18em] text-[var(--text-ice)] uppercase shadow-[0_0_24px_var(--accent-cyan-glow)] transition-all duration-300 hover:border-[var(--accent-cyan)] hover:bg-[var(--accent-cyan)]/20 hover:text-white"
                  >
                    <CipherText text="View Source on GitHub" />
                    <ArrowUpRight className="h-4 w-4 text-[var(--accent-cyan)]" />
                  </a>
                </Magnetic>
              )}

              {!project.githubUrl && !project.liveUrl && isInProgress && (
                <div className="inline-flex items-center gap-3 rounded-full border border-[var(--border-chrome)] bg-[var(--surface-charcoal)] px-5 py-3 font-mono text-xs tracking-[0.15em] text-[var(--text-slate)]">
                  <span className="h-2 w-2 rounded-full bg-[var(--accent-cyan)] animate-pulse" />
                  Active Lab Build — Repository Publishing Soon
                </div>
              )}
            </div>
          )}
        </header>

        {/* Interactive Animated SVG Architecture Diagram */}
        <ProjectDiagram project={project} />

        {/* Modular Client-Side Interactive Simulation Sandbox */}
        <ProjectSimulator project={project} />

        {/* Core Challenge & System Architecture Cards */}
        <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <article className="flex flex-col gap-4 rounded-3xl border border-[var(--border-chrome)] bg-[var(--surface-charcoal)]/85 p-7 backdrop-blur-md sm:p-8">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs tracking-[0.22em] text-[var(--accent-cyan)] uppercase">
                01 // Core Challenge
              </span>
              <ShieldAlert className="h-4 w-4 text-[var(--text-slate)]" />
            </div>
            <p className="font-sans text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
              {project.challenge}
            </p>
          </article>

          <article className="flex flex-col gap-4 rounded-3xl border border-[var(--border-chrome)] bg-[var(--surface-charcoal)]/85 p-7 backdrop-blur-md sm:p-8">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs tracking-[0.22em] text-[var(--accent-cyan)] uppercase">
                02 // System Architecture
              </span>
              <Layers className="h-4 w-4 text-[var(--text-slate)]" />
            </div>
            <p className="font-sans text-sm leading-relaxed text-[#CBD5E1] sm:text-base">
              {project.architecture}
            </p>
          </article>
        </section>

        {/* Optional 6-Step Interactive Learning Flow (SAKSHAM) */}
        {project.learningFlow && project.learningFlow.length > 0 && (
          <section className="flex flex-col gap-5 rounded-3xl border border-[var(--border-chrome)] bg-[var(--surface-charcoal)]/85 p-7 backdrop-blur-md sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs tracking-[0.22em] text-[var(--accent-cyan)] uppercase">
                03 // Hazard Learning Progression
              </span>
              <span className="font-mono text-[11px] tracking-[0.16em] text-[var(--text-slate)] uppercase">
                Learn. Practice. Measure. Respond.
              </span>
            </div>

            <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
              {project.learningFlow.map((step, idx) => (
                <li
                  key={step}
                  className="flex flex-col justify-between gap-2 rounded-2xl border border-[var(--border-chrome)] bg-[var(--bg-obsidian)]/70 p-4"
                >
                  <span className="font-mono text-[10px] tracking-[0.18em] text-[var(--accent-cyan)]">
                    0{idx + 1}
                  </span>
                  <span className="font-display text-sm font-semibold text-[var(--text-ice)]">
                    {step}
                  </span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* Optional Feature Breakdown Groups (SANCTUARY / SAKSHAM) */}
        {project.featureGroups && project.featureGroups.length > 0 && (
          <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {project.featureGroups.map((group) => (
              <article
                key={group.heading}
                className="flex flex-col gap-5 rounded-3xl border border-[var(--border-chrome)] bg-[var(--surface-charcoal)]/85 p-7 backdrop-blur-md sm:p-8"
              >
                <span className="font-mono text-xs tracking-[0.22em] text-[var(--accent-cyan)] uppercase">
                  {group.heading}
                </span>

                <ul className="flex flex-col divide-y divide-[var(--border-chrome)]">
                  {group.items.map((item) => (
                    <li key={item.title} className="py-3.5 first:pt-0 last:pb-0">
                      <h3 className="font-display text-base font-semibold text-[var(--text-ice)]">
                        {item.title}
                      </h3>
                      <p className="mt-1 font-sans text-sm leading-relaxed text-[var(--text-slate)]">
                        {item.detail}
                      </p>
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </section>
        )}

        {/* Optional Hardware Benchmark Matrix (OPTIC) */}
        {project.benchmarks && project.benchmarks.length > 0 && (
          <section className="flex flex-col gap-6 rounded-3xl border border-[var(--border-chrome)] bg-[var(--surface-charcoal)]/85 p-7 backdrop-blur-md sm:p-8">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2.5">
                <Cpu className="h-4 w-4 text-[var(--accent-cyan)]" />
                <h2 className="font-mono text-xs tracking-[0.22em] text-[var(--accent-cyan)] uppercase">
                  03 // Hardware Benchmark Matrix (FP32 vs. FP16 vs. INT8)
                </h2>
              </div>
              <span className="font-mono text-[11px] tracking-[0.16em] text-[var(--text-slate)] uppercase">
                TensorRT Target Telemetry
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[var(--border-chrome)] font-mono text-[11px] tracking-[0.18em] text-[var(--text-slate)] uppercase">
                    <th className="py-3 pr-4 font-medium">Precision</th>
                    <th className="py-3 px-4 font-medium">Throughput</th>
                    <th className="py-3 px-4 font-medium">VRAM Footprint</th>
                    <th className="py-3 px-4 font-medium">Accuracy (mAP)</th>
                    <th className="py-3 pl-4 text-right font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-chrome)] font-mono text-xs sm:text-sm">
                  {project.benchmarks.map((row) => {
                    const isActiveTarget = row.status === "In Progress";
                    return (
                      <tr
                        key={row.precision}
                        className="transition-colors hover:bg-white/[0.02]"
                      >
                        <td className="py-4 pr-4 font-medium text-[var(--text-ice)]">
                          {row.precision}
                        </td>
                        <td
                          className={`py-4 px-4 ${
                            isActiveTarget
                              ? "text-[var(--accent-cyan)] font-semibold"
                              : "text-[#CBD5E1]"
                          }`}
                        >
                          {row.fps}
                        </td>
                        <td className="py-4 px-4 text-[#CBD5E1]">{row.vram}</td>
                        <td className="py-4 px-4 text-[#CBD5E1]">{row.map}</td>
                        <td className="py-4 pl-4 text-right">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] tracking-[0.16em] uppercase ${
                              isActiveTarget
                                ? "border-[var(--accent-cyan)]/40 bg-[var(--accent-cyan)]/10 text-[var(--accent-cyan)]"
                                : row.status === "Verified"
                                  ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-300"
                                  : "border-[var(--border-chrome)] bg-white/[0.03] text-[var(--text-slate)]"
                            }`}
                          >
                            {isActiveTarget && (
                              <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent-cyan)] animate-pulse" />
                            )}
                            {row.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Next Project Footer Transition */}
        <footer className="border-t border-[var(--border-chrome)] pt-10">
          <TransitionLink
            href={`/work/${nextProject.slug}`}
            data-cursor="VIEW"
            className="group flex flex-col justify-between gap-4 rounded-3xl border border-[var(--border-chrome)] bg-[var(--surface-charcoal)]/50 p-7 transition-all duration-300 hover:border-[var(--accent-cyan)]/40 hover:bg-[var(--surface-charcoal)] sm:flex-row sm:items-center sm:p-8"
          >
            <div className="flex flex-col gap-1.5">
              <span className="font-mono text-[11px] tracking-[0.2em] text-[var(--text-slate)] uppercase">
                Next Case Study // {nextProject.number}
              </span>
              <span className="font-display text-2xl font-semibold tracking-tight text-[var(--text-ice)] transition-colors group-hover:text-[var(--accent-cyan)] sm:text-3xl">
                {nextProject.title} — {nextProject.subtitle}
              </span>
            </div>

            <span className="inline-flex items-center gap-2 font-mono text-xs tracking-[0.18em] text-[var(--accent-cyan)] uppercase">
              <CipherText text="Explore" />
              <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </span>
          </TransitionLink>
        </footer>
      </div>
    </main>
  );
}
