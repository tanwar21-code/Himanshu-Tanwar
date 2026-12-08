"use client";

import type { ReactNode } from "react";

type CipherTextProps = {
  text: string;
  active?: boolean;
  className?: string;
};

/**
 * Renders crisp, static monospace text with no hover character scrambling.
 */
export function CipherText({
  text,
  className = "",
}: CipherTextProps): ReactNode {
  return <span className={`font-mono ${className}`.trim()}>{text}</span>;
}
