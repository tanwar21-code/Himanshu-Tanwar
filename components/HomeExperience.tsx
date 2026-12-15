"use client";

import dynamic from "next/dynamic";
import { type ReactNode } from "react";
import { RecruiterView } from "@/components/RecruiterView";
import { useSystem } from "@/context/SystemContext";

const Preloader = dynamic(
  () => import("@/components/Preloader").then((m) => m.Preloader),
  { ssr: false }
);

const BenchExperience = dynamic(
  () =>
    import("@/components/bench/BenchExperience").then(
      (m) => m.BenchExperience
    ),
  { ssr: false }
);

/**
 * Switches cleanly between the lightweight zero-WebGL Recruiter Datasheet
 * (default on mobile and `/?mode=recruiter`) and the dynamically code-split
 * Silicon Bench persistent 3D experience on desktop.
 */
export function HomeExperience(): ReactNode {
  const { isHydrated, recruiterMode } = useSystem();

  if (!isHydrated) {
    return (
      <main className="min-h-screen w-full bg-[var(--bench-alabaster)]" />
    );
  }

  if (recruiterMode) {
    return (
      <main className="w-full bg-[var(--bench-alabaster)] text-[var(--bench-ink)]">
        <RecruiterView />
      </main>
    );
  }

  return (
    <>
      <Preloader />
      <BenchExperience />
    </>
  );
}
