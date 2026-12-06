"use client";

import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";

const CIPHER_GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/_#*";
const SCRAMBLE_DURATION_MS = 180;

type CipherTextProps = {
  text: string;
  active?: boolean;
  className?: string;
};

/**
 * Renders monospace text that plays a fast (~180ms) character-scramble
 * decode animation when hovered or triggered via `active`.
 */
export function CipherText({
  text,
  active = false,
  className = "",
}: CipherTextProps): ReactNode {
  const [scrambled, setScrambled] = useState<string | null>(null);
  const rafRef = useRef<number>(0);

  const startScramble = useCallback(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    cancelAnimationFrame(rafRef.current);
    const startTime = performance.now();
    const len = text.length;

    const frame = (now: number) => {
      const progress = Math.min(1, (now - startTime) / SCRAMBLE_DURATION_MS);
      if (progress >= 1) {
        setScrambled(null);
        return;
      }

      const lockedCount = Math.floor(progress * len);
      let next = "";
      for (let i = 0; i < len; i++) {
        const ch = text[i];
        if (ch === " " || i < lockedCount) {
          next += ch;
        } else {
          const glyphIndex = Math.floor(Math.random() * CIPHER_GLYPHS.length);
          next += CIPHER_GLYPHS[glyphIndex];
        }
      }

      setScrambled(next);
      rafRef.current = requestAnimationFrame(frame);
    };

    rafRef.current = requestAnimationFrame(frame);
  }, [text]);

  useEffect(() => {
    if (active) {
      startScramble();
    }
    return () => cancelAnimationFrame(rafRef.current);
  }, [active, startScramble]);

  return (
    <span
      onMouseEnter={startScramble}
      className={`font-mono ${className}`.trim()}
    >
      {scrambled ?? text}
    </span>
  );
}
