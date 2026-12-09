"use client";

import dynamic from "next/dynamic";
import { type ReactNode } from "react";
import { RecruiterView } from "@/components/RecruiterView";
import { useSystem } from "@/context/SystemContext";

const Preloader = dynamic(
  () => import("@/components/Preloader").then((m) => m.Preloader),
  { ssr: false }
);
const HeroCanvas = dynamic(
  () => import("@/components/HeroCanvas").then((m) => m.HeroCanvas),
  { ssr: false }
);
const SelectedWork = dynamic(
  () => import("@/components/SelectedWork").then((m) => m.SelectedWork),
  { ssr: false }
);
const AboutBento = dynamic(
  () => import("@/components/AboutBento").then((m) => m.AboutBento),
  { ssr: false }
);
const LiquidFooter = dynamic(
  () => import("@/components/LiquidFooter").then((m) => m.LiquidFooter),
  { ssr: false }
);

/**
 * Switches cleanly between the lightweight Recruiter View (default on mobile and `/?mode=recruiter`)
 * and dynamically code-split Studio WebGL sections so mobile browsers never download
 * or compile Three.js/GLSL bundles unless the user explicitly switches to `[ STUDIO VIEW ]`.
 */
export function HomeExperience(): ReactNode {
  const { isHydrated, recruiterMode } = useSystem();

  if (!isHydrated) {
    return <main className="min-h-screen w-full bg-[var(--bg-obsidian)]" />;
  }

  if (recruiterMode) {
    return (
      <main className="w-full bg-[var(--bg-obsidian)] text-[var(--text-ice)]">
        <RecruiterView />
      </main>
    );
  }

  return (
    <>
      <Preloader />
      <main className="w-full bg-[var(--bg-obsidian)] text-[var(--text-ice)]">
        <HeroCanvas />
        <SelectedWork />
        <AboutBento />
        <LiquidFooter />
      </main>
    </>
  );
}
