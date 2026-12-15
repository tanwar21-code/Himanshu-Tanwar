"use client";

import { RotateCcw, Send, Zap } from "lucide-react";
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { BenchLed, EngravedLabel } from "@/components/bench/BenchPrimitives";
import { usePrefersReducedMotion } from "@/components/simulators/useSimulatorHooks";

type RouteTarget = "CACHE_HIT" | "LOCAL_LLM" | "FRONTIER_CLOUD";
type RoutingDialMode = "ADAPTIVE" | "LOCAL_BIAS" | "STRICT_CACHE";

type PresetPrompt = {
  id: string;
  label: string;
  text: string;
};

type CachedEntry = {
  normalized: string;
  intentKey: string;
  tokens: Set<string>;
  targetModel: string;
  responsePreview: string;
};

type RunResult = {
  prompt: string;
  target: RouteTarget;
  badgeText: string;
  latencyMs: number;
  costUsd: number;
  similarity: number;
  modelName: string;
  responsePreview: string;
};

const PRESET_PROMPTS: readonly PresetPrompt[] = [
  {
    id: "grammar",
    label: "Grammar Fix",
    text: "Fix grammar in this short email",
  },
  {
    id: "bellman",
    label: "Bellman Derivation",
    text: "Derive Bellman optimality equation step-by-step",
  },
  {
    id: "pw-1",
    label: "Workspace Reset #1",
    text: "How do I reset my workspace password?",
  },
  {
    id: "pw-2",
    label: "Workspace Reset #2",
    text: "I forgot my password, how do I reset it?",
  },
];

const DIAL_MODES: readonly { id: RoutingDialMode; label: string; threshold: number }[] = [
  { id: "ADAPTIVE", label: "ADAPTIVE (0.84)", threshold: 0.84 },
  { id: "LOCAL_BIAS", label: "LOCAL BIAS (0.84)", threshold: 0.84 },
  { id: "STRICT_CACHE", label: "CACHE AGGRESSIVE (0.76)", threshold: 0.76 },
];

const STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "in",
  "on",
  "to",
  "do",
  "how",
  "i",
  "is",
  "it",
  "my",
  "this",
  "of",
  "for",
]);

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokenize(input: string): Set<string> {
  const words = normalizeText(input)
    .split(" ")
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
  return new Set(words);
}

function detectIntentKey(norm: string): string {
  if (
    (norm.includes("password") || norm.includes("forgot")) &&
    (norm.includes("reset") || norm.includes("workspace"))
  ) {
    return "intent_password_reset";
  }
  return norm;
}

function computeCosineSimilarity(
  normA: string,
  tokensA: Set<string>,
  entry: CachedEntry
): number {
  if (normA === entry.normalized) return 1.0;

  const intentA = detectIntentKey(normA);
  if (intentA === entry.intentKey && intentA.startsWith("intent_")) {
    return 0.94;
  }

  if (tokensA.size === 0 || entry.tokens.size === 0) return 0.12;

  let overlap = 0;
  for (const t of tokensA) {
    if (entry.tokens.has(t)) overlap += 1;
  }
  const sim = overlap / Math.sqrt(tokensA.size * entry.tokens.size);
  return Math.round(sim * 100) / 100;
}

function classifyComplexity(
  input: string,
  dialMode: RoutingDialMode
): "LOCAL" | "FRONTIER" {
  const norm = normalizeText(input);
  const frontierKeywords = [
    "derive",
    "bellman",
    "optimality",
    "proof",
    "prove",
    "theorem",
    "architecture",
    "distributed",
    "quantum",
    "jacobian",
    "eigen",
    "step-by-step",
    "analyze",
    "benchmark",
    "math",
    "equation",
  ];
  const hitsFrontier = frontierKeywords.some((kw) => norm.includes(kw));
  const lengthThreshold = dialMode === "LOCAL_BIAS" ? 110 : 74;
  if (hitsFrontier || norm.length > lengthThreshold) {
    return "FRONTIER";
  }
  return "LOCAL";
}

function buildSimulatedResponse(prompt: string, target: RouteTarget): string {
  const norm = normalizeText(prompt);
  if (norm.includes("grammar")) {
    return 'Edited draft: "Hi team, I have attached the updated Q3 metrics and timeline for tomorrow’s review." — 3 conciseness fixes applied locally.';
  }
  if (norm.includes("bellman")) {
    return "V*(s) = max_a [ R(s,a) + γ Σ P(s'|s,a) V*(s') ]. Derived via contraction mapping on Banach space and value iteration fixed-point proof.";
  }
  if (detectIntentKey(norm) === "intent_password_reset") {
    return "Open Settings → Security → Reset Workspace Key, verify your 2FA code, and rotate your session token immediately.";
  }
  if (target === "FRONTIER_CLOUD") {
    return `High-reasoning synthesis completed on frontier cluster for "${prompt.slice(0, 48)}${prompt.length > 48 ? "…" : ""}". Multi-step chain verified.`;
  }
  return `Fast local execution completed on quantized Llama-3-8B for "${prompt.slice(0, 48)}${prompt.length > 48 ? "…" : ""}".`;
}

export function SparcSimulator(): ReactNode {
  const prefersReducedMotion = usePrefersReducedMotion();
  const [customPrompt, setCustomPrompt] = useState("");
  const [dialIndex, setDialIndex] = useState(0);
  const [loadedSlot, setLoadedSlot] = useState<string | null>(null);
  const [cacheEntries, setCacheEntries] = useState<CachedEntry[]>([]);
  const [activeStage, setActiveStage] = useState<number>(-1);
  const [isRouting, setIsRouting] = useState(false);
  const [lastResult, setLastResult] = useState<RunResult | null>(null);
  const [sessionStats, setSessionStats] = useState({
    requests: 0,
    baselineCost: 0,
    sparcCost: 0,
    cacheHits: 0,
  });

  const timersRef = useRef<number[]>([]);
  const activeDial = DIAL_MODES[dialIndex];

  const clearTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const executePrompt = (rawInput: string, slotId?: string) => {
    const trimmed = rawInput.trim();
    if (!trimmed) return;
    if (slotId) setLoadedSlot(slotId);

    clearTimers();

    const norm = normalizeText(trimmed);
    const tokens = tokenize(trimmed);
    const intentKey = detectIntentKey(norm);

    let bestSim = 0;
    let matchedEntry: CachedEntry | null = null;
    for (const entry of cacheEntries) {
      const sim = computeCosineSimilarity(norm, tokens, entry);
      if (sim > bestSim) {
        bestSim = sim;
        matchedEntry = entry;
      }
    }

    let result: RunResult;
    if (matchedEntry && bestSim >= activeDial.threshold) {
      result = {
        prompt: trimmed,
        target: "CACHE_HIT",
        badgeText: `CACHE HIT · 11ms · $0.000`,
        latencyMs: 11,
        costUsd: 0,
        similarity: bestSim,
        modelName: `Vector Cache (Cosine ≥ ${activeDial.threshold.toFixed(2)})`,
        responsePreview: matchedEntry.responsePreview,
      };
    } else {
      const complexity = classifyComplexity(trimmed, activeDial.id);
      if (complexity === "FRONTIER") {
        const preview = buildSimulatedResponse(trimmed, "FRONTIER_CLOUD");
        result = {
          prompt: trimmed,
          target: "FRONTIER_CLOUD",
          badgeText: "FRONTIER CLOUD · 1.2s · $0.004",
          latencyMs: 1210,
          costUsd: 0.004,
          similarity: bestSim > 0 ? bestSim : 0.19,
          modelName: "GPT-4o / Claude 3.5",
          responsePreview: preview,
        };
        setCacheEntries((prev) => [
          ...prev,
          {
            normalized: norm,
            intentKey,
            tokens,
            targetModel: "GPT-4o / Claude 3.5",
            responsePreview: preview,
          },
        ]);
      } else {
        const isPw = intentKey === "intent_password_reset";
        const latencyMs = isPw ? 135 : 140;
        const preview = buildSimulatedResponse(trimmed, "LOCAL_LLM");
        result = {
          prompt: trimmed,
          target: "LOCAL_LLM",
          badgeText: `LOCAL LLM · ${latencyMs}ms · $0.000`,
          latencyMs,
          costUsd: 0,
          similarity: bestSim > 0 ? bestSim : 0.24,
          modelName: "Llama-3-8B Local",
          responsePreview: preview,
        };
        setCacheEntries((prev) => [
          ...prev,
          {
            normalized: norm,
            intentKey,
            tokens,
            targetModel: "Llama-3-8B Local",
            responsePreview: preview,
          },
        ]);
      }
    }

    if (prefersReducedMotion) {
      setIsRouting(false);
      setActiveStage(3);
      setLastResult(result);
      setSessionStats((prev) => ({
        requests: prev.requests + 1,
        baselineCost: prev.baselineCost + 0.004,
        sparcCost: prev.sparcCost + result.costUsd,
        cacheHits:
          prev.cacheHits + (result.target === "CACHE_HIT" ? 1 : 0),
      }));
      return;
    }

    setIsRouting(true);
    setActiveStage(0);

    const step1 = window.setTimeout(() => setActiveStage(1), 140);
    const step2 = window.setTimeout(
      () => setActiveStage(result.target === "CACHE_HIT" ? 3 : 2),
      310
    );
    const step3 = window.setTimeout(() => {
      setActiveStage(3);
      setIsRouting(false);
      setLastResult(result);
      setSessionStats((prev) => ({
        requests: prev.requests + 1,
        baselineCost: prev.baselineCost + 0.004,
        sparcCost: prev.sparcCost + result.costUsd,
        cacheHits:
          prev.cacheHits + (result.target === "CACHE_HIT" ? 1 : 0),
      }));
    }, result.target === "CACHE_HIT" ? 410 : 540);

    timersRef.current.push(step1, step2, step3);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!customPrompt.trim()) return;
    executePrompt(customPrompt, "custom");
    setCustomPrompt("");
  };

  const handleReset = () => {
    clearTimers();
    setCacheEntries([]);
    setActiveStage(-1);
    setLoadedSlot(null);
    setIsRouting(false);
    setLastResult(null);
    setSessionStats({
      requests: 0,
      baselineCost: 0,
      sparcCost: 0,
      cacheHits: 0,
    });
  };

  const savedPercent =
    sessionStats.baselineCost > 0
      ? Math.round(
          ((sessionStats.baselineCost - sessionStats.sparcCost) /
            sessionStats.baselineCost) *
            100
        )
      : 0;

  return (
    <div className="flex flex-col gap-4">
      {/* Hardware Prompt Loader Slots + Rotary Routing Dial + Cache LED Bar */}
      <div className="bench-surface-aluminum flex flex-col gap-3 rounded-xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-chrome)] pb-3">
          {/* Routing Dial */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() =>
                setDialIndex((prev) => (prev + 1) % DIAL_MODES.length)
              }
              aria-label={`Cycle routing dial (currently ${activeDial.label})`}
              className="inline-flex items-center gap-2.5 rounded-lg border border-[var(--border-chrome-strong)] bg-[#242528] px-3 py-1.5 font-mono text-[10px] font-semibold tracking-[0.14em] text-[#FBFAF7] uppercase transition-colors hover:border-[var(--bench-orange)]"
            >
              <span
                className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-white/25 bg-[#36383D] transition-transform duration-150"
                style={{ transform: `rotate(${dialIndex * 45 - 45}deg)` }}
              >
                <span className="h-2 w-[2px] -translate-y-0.5 bg-[var(--bench-orange)]" />
              </span>
              <span>DIAL: {activeDial.label}</span>
            </button>
          </div>

          {/* Physical Cache LED Array */}
          <div className="flex flex-wrap items-center gap-3">
            <BenchLed
              tone={cacheEntries.length > 0 ? "sage" : "off"}
              label={`MEM ${cacheEntries.length}`}
            />
            <BenchLed
              tone={
                isRouting
                  ? "amber"
                  : lastResult?.target === "CACHE_HIT"
                    ? "sage"
                    : lastResult?.target === "FRONTIER_CLOUD"
                      ? "orange"
                      : lastResult
                        ? "sage"
                        : "off"
              }
              label={
                isRouting
                  ? "ROUTING"
                  : lastResult
                    ? lastResult.target
                    : "IDLE"
              }
            />
          </div>
        </div>

        {/* Cartridge Prompt Loader Slots */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {PRESET_PROMPTS.map((preset, idx) => {
            const isActiveSlot = loadedSlot === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => executePrompt(preset.text, preset.id)}
                className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left font-mono text-[11px] transition-colors duration-150 ${
                  isActiveSlot
                    ? "border-[var(--bench-orange)] bg-[var(--bench-ceramic)] text-[var(--bench-ink)]"
                    : "border-[var(--border-chrome-strong)] bg-[var(--bench-ceramic)]/70 text-[var(--bench-ink)] hover:border-[var(--bench-orange)]"
                }`}
              >
                <span className="truncate">
                  <span className="mr-2 font-semibold text-[var(--bench-orange)]">
                    SLOT 0{idx + 1}
                  </span>
                  {preset.text}
                </span>
              </button>
            );
          })}
        </div>

        {/* Manual Prompt Loader Slot */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={customPrompt}
            onChange={(e) => setCustomPrompt(e.target.value)}
            placeholder="Load custom prompt (e.g. 'Prove gradient convergence')..."
            className="flex-1 rounded-lg border border-[var(--border-chrome-strong)] bg-[var(--bench-ceramic)] px-3.5 py-2 font-mono text-xs text-[var(--bench-ink)] placeholder:text-[var(--bench-ink-muted)] focus:border-[var(--bench-orange)] focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-[var(--bench-orange)] bg-[var(--bench-orange)] px-4 py-2 font-mono text-[11px] font-semibold tracking-[0.14em] text-[var(--bench-ceramic)] uppercase transition-colors hover:bg-[var(--hero-light-hover)]"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Inject Prompt</span>
          </button>
        </form>
      </div>

      {/* Matte Carbon Device Screen: 4-Stage Pipeline */}
      <div className="bench-surface-carbon rounded-xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <EngravedLabel className="!text-[#9E9C94] !shadow-none text-[10px]">
            4-STAGE ROUTE PIPELINE
          </EngravedLabel>
          <span className="font-mono text-[10px] tracking-[0.14em] text-[var(--bench-phosphor-amber)] uppercase">
            {isRouting ? "PROCESSING..." : "BUS READY"}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-4">
          {[
            { id: 0, title: "01 // EMBEDDING", sub: "384-d Projection" },
            {
              id: 1,
              title: "02 // SEMANTIC CACHE",
              sub: lastResult
                ? `Sim: ${lastResult.similarity.toFixed(2)}`
                : `Thresh ≥ ${activeDial.threshold.toFixed(2)}`,
            },
            {
              id: 2,
              title: "03 // ROUTER",
              sub:
                lastResult?.target === "CACHE_HIT"
                  ? "Bypassed (Hit)"
                  : "Complexity Gate",
            },
          ].map((stage) => {
            const isLit =
              activeStage >= stage.id &&
              !(
                stage.id === 2 &&
                lastResult?.target === "CACHE_HIT" &&
                !isRouting
              );
            const isCurrent = activeStage === stage.id && isRouting;
            return (
              <div
                key={stage.id}
                className={`flex flex-col justify-between gap-1.5 rounded-lg border px-3 py-2.5 transition-colors duration-150 ${
                  isCurrent
                    ? "border-[var(--bench-orange)] bg-[var(--bench-orange)]/15"
                    : isLit
                      ? "border-[var(--bench-phosphor-sage)]/55 bg-white/5"
                      : "border-white/10 bg-black/25"
                }`}
              >
                <span className="font-mono text-[10px] tracking-[0.14em] text-[var(--bench-phosphor-amber)] uppercase">
                  {stage.title}
                </span>
                <span className="font-mono text-[11px] tabular-nums text-[#FBFAF7]">
                  {stage.sub}
                </span>
              </div>
            );
          })}

          <div
            className={`flex flex-col justify-between gap-1.5 rounded-lg border px-3 py-2.5 transition-colors duration-150 ${
              activeStage === 3 && lastResult
                ? "border-[var(--bench-phosphor-sage)] bg-[var(--bench-phosphor-sage)]/12"
                : "border-white/10 bg-black/25"
            }`}
          >
            <span className="font-mono text-[10px] tracking-[0.14em] text-[#9E9C94] uppercase">
              04 // DISPATCH
            </span>
            <span className="font-mono text-xs font-semibold text-[var(--bench-phosphor-sage)]">
              {isRouting
                ? "Evaluating..."
                : lastResult
                  ? lastResult.target === "CACHE_HIT"
                    ? "CACHE HIT"
                    : lastResult.target === "LOCAL_LLM"
                      ? "LOCAL 8B"
                      : "FRONTIER"
                  : "STANDBY"}
            </span>
          </div>
        </div>
      </div>

      {/* Verdict + Session Cost Ledger */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="bench-surface-carbon flex flex-col justify-between gap-2.5 rounded-xl p-4 lg:col-span-7">
          {lastResult ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded border border-[var(--bench-phosphor-sage)]/45 bg-[var(--bench-phosphor-sage)]/10 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-[0.1em] text-[var(--bench-phosphor-sage)] uppercase">
                  <Zap className="h-3 w-3" />
                  {lastResult.badgeText}
                </span>
                <span className="font-mono text-[11px] tabular-nums text-[#A8A69E]">
                  SIM: {lastResult.similarity.toFixed(2)} · {lastResult.modelName}
                </span>
              </div>
              <p className="font-sans text-xs leading-relaxed text-[#E6E4DD] sm:text-sm">
                {lastResult.responsePreview}
              </p>
            </>
          ) : (
            <p className="py-2 font-mono text-xs text-[#A8A69E]">
              Inject SLOT 03 then SLOT 04 to trigger a cosine-similarity semantic cache hit.
            </p>
          )}
        </div>

        <div className="bench-surface-aluminum flex flex-col justify-between gap-3 rounded-xl p-4 lg:col-span-5">
          <div className="flex items-center justify-between">
            <EngravedLabel muted className="text-[10px]">
              Ledger ({sessionStats.requests} runs)
            </EngravedLabel>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded border border-[var(--border-chrome-strong)] bg-[var(--bench-ceramic)] px-2.5 py-1 font-mono text-[10px] text-[var(--bench-ink)] uppercase transition-colors hover:border-[var(--bench-orange)] hover:text-[var(--bench-orange)]"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 font-mono tabular-nums">
            <div className="flex flex-col">
              <span className="text-[10px] text-[var(--bench-ink-muted)]">
                BASELINE
              </span>
              <span className="text-sm font-semibold text-[var(--bench-ink)]">
                ${sessionStats.baselineCost.toFixed(3)}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] text-[var(--bench-ink-muted)]">
                SPARC
              </span>
              <span className="text-sm font-semibold text-[var(--bench-orange)]">
                ${sessionStats.sparcCost.toFixed(3)}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] text-[var(--bench-ink-muted)]">
                SAVED
              </span>
              <span className="text-sm font-semibold text-[#15803D]">
                {savedPercent}%
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
