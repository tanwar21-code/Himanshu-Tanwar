"use client";

import type { ReactNode } from "react";

type MagneticProps = {
  children: ReactNode;
  strength?: number;
  className?: string;
};

/**
 * Static inline-flex wrapper (magnetic cursor-pull disabled so text and
 * interactive elements stay crisp and stationary on hover).
 */
export function Magnetic({
  children,
  className = "",
}: MagneticProps): ReactNode {
  return (
    <div className={`inline-flex ${className}`.trim()}>{children}</div>
  );
}
