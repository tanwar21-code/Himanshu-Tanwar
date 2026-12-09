"use client";

import type { ReactNode } from "react";
import { useSystem } from "@/context/SystemContext";

/**
 * Fixed full-viewport SVG noise overlay (2.5% dark / 1.8% light)
 * to prevent banding across Obsidian and Alabaster gradients.
 */
export function FilmGrainOverlay(): ReactNode {
  const { themeConfig } = useSystem();

  return (
    <svg
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-[9999] h-full w-full ${
        themeConfig.isLight ? "opacity-[0.018]" : "opacity-[0.025]"
      }`}
      xmlns="http://www.w3.org/2000/svg"
    >
      <filter id="obsidian-film-grain">
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.8"
          numOctaves="4"
          stitchTiles="stitch"
        />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter="url(#obsidian-film-grain)" />
    </svg>
  );
}
