"use client";

import { ArrowUp, ArrowUpRight, Check, Copy, QrCode, Wifi } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  BenchLed,
  EngravedLabel,
  MachinedPanel,
} from "@/components/bench/BenchPrimitives";
import { CONTACT_IDENTITY } from "@/data/teardown";

/**
 * Station E Static / Reduced-Motion Fallback — SILICON BENCH Engineering Access Pass
 * replacing legacy financial branding with industrial laboratory access credentials.
 */
export function ContactPlateSection({
  onBackToTop,
  onCopiedChange,
}: {
  onBackToTop: () => void;
  onCopiedChange?: (copied: boolean) => void;
}): ReactNode {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopyEmail = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(CONTACT_IDENTITY.email);
      } else {
        const temp = document.createElement("textarea");
        temp.value = CONTACT_IDENTITY.email;
        temp.style.position = "fixed";
        temp.style.opacity = "0";
        document.body.appendChild(temp);
        temp.select();
        document.execCommand("copy");
        document.body.removeChild(temp);
      }
    } catch {
      // Ignore if clipboard permission is unavailable
    }

    setCopied(true);
    onCopiedChange?.(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setCopied(false);
      onCopiedChange?.(false);
    }, 2400);
  };

  return (
    <MachinedPanel
      surface="aluminum"
      label="STATION E // SILICON BENCH ACCESS PASS"
      serial={`ID: ${CONTACT_IDENTITY.id}`}
      ledTone={copied ? "sage" : "orange"}
      className="pointer-events-auto w-full"
    >
      <div className="flex flex-col gap-6">
        <div
          className="relative mx-auto w-full max-w-2xl overflow-hidden rounded-2xl border-2 border-[#2A2D34] p-6 shadow-xl sm:p-8"
          style={{
            background:
              "linear-gradient(135deg, #E4E2DA 0%, #D3D0C6 45%, #E8E6DE 75%, #C4C1B6 100%)",
          }}
        >
          <div className="flex flex-col gap-6">
            <div className="flex items-start justify-between gap-4 rounded-lg bg-[#17191E] px-4 py-3 text-[#FBFAF7]">
              <div>
                <p className="font-display text-lg font-bold tracking-[0.16em] sm:text-xl">
                  {CONTACT_IDENTITY.issuer}
                </p>
                <p className="font-mono text-[10px] tracking-[0.16em] text-[#A3A8B2] uppercase">
                  {CONTACT_IDENTITY.credential}
                </p>
              </div>
              <div className="text-right font-mono uppercase">
                <p className="text-[10px] text-[var(--bench-orange)]">IDENTIFICATION</p>
                <p className="text-sm font-bold text-[#FBFAF7]">{CONTACT_IDENTITY.id}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="h-9 w-12 rounded-md border border-[#8D784B] bg-gradient-to-br from-[#F2E2BA] to-[#C8A866]" />
                <div className="flex items-center gap-1.5 text-[#2A2D34]/75">
                  <Wifi className="h-5 w-5 rotate-90" />
                  <span className="font-mono text-[10px] font-semibold">NFC 13.56MHz</span>
                </div>
              </div>
              <div className="flex items-center gap-2 rounded-lg border border-[#2A2D34]/35 bg-white/50 px-3 py-1.5">
                <QrCode className="h-5 w-5 text-[#17191E]" />
                <EngravedLabel muted>ENGRAVED LAB QR</EngravedLabel>
              </div>
            </div>

            <div>
              <div className="mb-3 inline-flex items-center gap-2 rounded-md bg-[#181B20] px-3 py-1.5 font-mono text-[11px] font-bold">
                <BenchLed tone={copied ? "sage" : "orange"} />
                <span className={copied ? "text-[#9AF0C8]" : "text-[#FBFAF7]"}>
                  {copied
                    ? "CONTACT COPIED ✓"
                    : `STATUS: ${CONTACT_IDENTITY.status}`}
                </span>
              </div>
              <h2 className="font-display text-2xl font-bold tracking-[0.06em] text-[#141517] uppercase sm:text-3xl">
                {CONTACT_IDENTITY.name}
              </h2>
              <p className="font-mono text-xs font-semibold tracking-[0.2em] text-[var(--bench-orange)] uppercase">
                {CONTACT_IDENTITY.department}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <button
                type="button"
                onClick={handleCopyEmail}
                className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-3 text-left transition-colors sm:col-span-3 ${
                  copied
                    ? "border-[#9AF0C8] bg-[#13291E] text-[#9AF0C8]"
                    : "border-[#E4D4B4]/40 bg-[#141517] text-[#FBFAF7] hover:border-[var(--bench-orange)]"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <BenchLed tone={copied ? "sage" : "orange"} />
                  <span className="font-mono text-xs font-semibold sm:text-sm">
                    {CONTACT_IDENTITY.email}
                  </span>
                </div>
                <span
                  className={`inline-flex items-center gap-1 rounded px-2.5 py-1 font-mono text-[10px] font-bold uppercase ${
                    copied
                      ? "bg-[#9AF0C8] text-[#141517]"
                      : "bg-[var(--bench-orange)] text-[#FBFAF7]"
                  }`}
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  <span>{copied ? "CONTACT COPIED" : "COPY EMAIL"}</span>
                </span>
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-start justify-between gap-4 border-t border-[var(--border-chrome)] pt-4 sm:flex-row sm:items-center">
          <button
            type="button"
            onClick={onBackToTop}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-chrome-strong)] bg-[var(--bench-ceramic)] px-4 py-2 font-mono text-[11px] font-semibold tracking-[0.14em] text-[var(--bench-ink)] uppercase transition-colors hover:border-[var(--bench-orange)] hover:text-[var(--bench-orange)]"
          >
            <ArrowUp className="h-3.5 w-3.5" />
            <span>Back to Station A</span>
          </button>

          <nav aria-label="Engineering channels">
            <ul className="flex flex-wrap items-center gap-3">
              <li>
                <a
                  href={CONTACT_IDENTITY.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-chrome-strong)] bg-[var(--bench-ceramic)]/70 px-3 py-1.5 font-mono text-[11px] font-medium tracking-[0.12em] text-[var(--bench-ink)] uppercase transition-colors hover:border-[var(--bench-orange)] hover:text-[var(--bench-orange)]"
                >
                  <span>GitHub</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </li>
              <li>
                <a
                  href={CONTACT_IDENTITY.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-chrome-strong)] bg-[var(--bench-ceramic)]/70 px-3 py-1.5 font-mono text-[11px] font-medium tracking-[0.12em] text-[var(--bench-ink)] uppercase transition-colors hover:border-[var(--bench-orange)] hover:text-[var(--bench-orange)]"
                >
                  <span>LinkedIn</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
              </li>
            </ul>
          </nav>
        </div>
      </div>
    </MachinedPanel>
  );
}
