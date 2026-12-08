"use client";

import { RotateCcw, Send, Sparkles, Zap } from "lucide-react";
import { type FormEvent, type ReactNode, useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/components/simulators/useSimulatorHooks";

type RouteTarget = "CACHE_HIT" | "LOCAL_LLM" | "FRONTIER_CLOUD";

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

function classifyComplexity(input: string): "LOCAL" | "FRONTIER" {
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
  if (hitsFrontier || norm.length > 74) {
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

  const clearTimers = () => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const executePrompt = (rawInput: string) => {
    const trimmed = rawInput.trim();
    if (!trimmed) return;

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
    if (matchedEntry && bestSim >= 0.84) {
      result = {
        prompt: trimmed,
        target: "CACHE_HIT",
        badgeText: `CACHE HIT · 11ms · $0.000`,
        latencyMs: 11,
        costUsd: 0,
        similarity: bestSim,
        modelName: "Vector Cache (Cosine ≥ 0.84)",
        responsePreview: matchedEntry.responsePreview,
      };
    } else {
      const complexity = classifyComplexity(trimmed);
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

    const step1 = window.setTimeout(() => setActiveStage(1), 150);
    const step2 = window.setTimeout(
      () => setActiveStage(result.target === "CACHE_HIT" ? 3 : 2),
      330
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
    }, result.target === "CACHE_HIT" ? 420 : 560);

    timersRef.current.push(step1, step2, step3);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!customPrompt.trim()) return;
    executePrompt(customPrompt);
    setCustomPrompt("");
  };

  const handleReset = () => {
    clearTimers();
    setCacheEntries([]);
    setActiveStage(-1);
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
    <div className="flex flex-col gap-6">
      {/* Preset Prompts + Custom Input */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[11px] tracking-[0.16em] text-[#8E95A5] uppercase">
            Select a test prompt or type your own query
          </span>
          <span className="font-mono text-[11px] tabular-nums text-[#38BDF8]">
            CACHE ENTRIES: {cacheEntries.length}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {PRESET_PROMPTS.map((preset, idx) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => executePrompt(preset.text)}
              className="rounded-xl border border-[rgba(244,246,250,0.12)] bg-[#0B0C10]/70 px-3.5 py-2 text-left font-mono text-[11px] text-[#F4F6FA] transition-colors duration-200 hover:border-[#38BDF8]/65 hover:bg-[#38BDF8]/10 hover:text-[#38BDF8]"
            >
              <span className="mr-2 text-[#8E95A5]">0{idx + 1}</span>
              <span>&ldquo;{preset.text}&rdquo;</span>
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="mt-1 flex flex-col gap-2.5 sm:flex-row">
          <input
            type="text"
            value={customPrompt}
            onChange={(e) => setCustomPrompt(e.target.value)}
            placeholder="Try a custom prompt (e.g., 'Prove gradient convergence' or repeat a cached question)..."
            className="flex-1 rounded-xl border border-[rgba(244,246,250,0.12)] bg-[#0B0C10]/85 px-4 py-2.5 font-mono text-xs text-[#F4F6FA] placeholder:text-[#8E95A5]/70 focus:border-[#38BDF8]/70 focus:outline-none"
          />
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#38BDF8]/50 bg-[#38BDF8]/12 px-5 py-2.5 font-mono text-xs font-medium tracking-[0.14em] text-[#F4F6FA] uppercase transition-colors duration-200 hover:border-[#38BDF8] hover:bg-[#38BDF8]/22"
          >
            <Send className="h-3.5 w-3.5 text-[#38BDF8]" />
            <span>Send Prompt</span>
          </button>
        </form>
      </div>

      {/* Live Animated Routing Pipeline */}
      <div className="rounded-2xl border border-[rgba(244,246,250,0.1)] bg-[#0B0C10]/75 p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          {[
            { id: 0, title: "01 // EMBEDDING CHECK", sub: "384-d Vector Projection" },
            {
              id: 1,
              title: "02 // SEMANTIC CACHE",
              sub: lastResult
                ? `Cosine Sim: ${lastResult.similarity.toFixed(2)}`
                : "Cosine Threshold ≥ 0.84",
            },
            {
              id: 2,
              title: "03 // COMPLEXITY ROUTER",
              sub:
                lastResult?.target === "CACHE_HIT"
                  ? "Bypassed (Cache Hit)"
                  : "Domain & Token Classifier",
            },
          ].map((stage) => {
            const isLit =
              activeStage >= stage.id &&
              !(stage.id === 2 && lastResult?.target === "CACHE_HIT" && !isRouting);
            const isCurrent = activeStage === stage.id && isRouting;
            return (
              <div
                key={stage.id}
                className={`relative flex flex-col justify-between gap-1.5 rounded-xl border px-3.5 py-3 transition-all duration-200 ${
                  isCurrent
                    ? "border-[#38BDF8] bg-[#38BDF8]/14 shadow-[0_0_20px_rgba(56,189,248,0.22)]"
                    : isLit
                      ? "border-[#38BDF8]/45 bg-[#16181F]/90"
                      : "border-[rgba(244,246,250,0.08)] bg-[#16181F]/40"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] tracking-[0.14em] text-[#38BDF8] uppercase">
                    {stage.title}
                  </span>
                  {isCurrent && (
                    <span className="h-2 w-2 animate-ping rounded-full bg-[#38BDF8]" />
                  )}
                </div>
                <span className="font-mono text-[11px] tabular-nums text-[#CBD5E1]">
                  {stage.sub}
                </span>
              </div>
            );
          })}

          {/* 4th Node: Target Execution Outcome */}
          <div
            className={`flex flex-col justify-between gap-1.5 rounded-xl border px-3.5 py-3 transition-all duration-200 ${
              activeStage === 3 && lastResult
                ? lastResult.target === "FRONTIER_CLOUD"
                  ? "border-[#F4F6FA]/45 bg-[#16181F]"
                  : "border-[#38BDF8] bg-[#38BDF8]/15 shadow-[0_0_20px_rgba(56,189,248,0.22)]"
                : "border-[rgba(244,246,250,0.08)] bg-[#16181F]/40"
            }`}
          >
            <span className="font-mono text-[10px] tracking-[0.14em] text-[#8E95A5] uppercase">
              04 // DISPATCH TARGET
            </span>
            <span className="font-mono text-xs font-semibold text-[#F4F6FA]">
              {isRouting
                ? "Evaluating..."
                : lastResult
                  ? lastResult.target === "CACHE_HIT"
                    ? "CACHE HIT (INSTANT)"
                    : lastResult.target === "LOCAL_LLM"
                      ? "LOCAL LLM (8B)"
                      : "FRONTIER CLOUD"
                  : "Awaiting Prompt"}
            </span>
          </div>
        </div>
      </div>

      {/* Verdict Telemetry + Savings Ledger */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[rgba(244,246,250,0.1)] bg-[#0B0C10]/65 p-4 lg:col-span-7">
          {lastResult ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[11px] font-medium tabular-nums tracking-[0.1em] uppercase ${
                    lastResult.target === "CACHE_HIT"
                      ? "border-[#38BDF8] bg-[#38BDF8]/18 text-[#38BDF8]"
                      : lastResult.target === "LOCAL_LLM"
                        ? "border-[#38BDF8]/50 bg-[#38BDF8]/10 text-[#F4F6FA]"
                        : "border-[rgba(244,246,250,0.25)] bg-white/[0.06] text-[#F4F6FA]"
                  }`}
                >
                  <Zap className="h-3 w-3 text-[#38BDF8]" />
                  {lastResult.badgeText}
                </span>

                <span className="font-mono text-[11px] tabular-nums text-[#8E95A5]">
                  SIMILARITY: {lastResult.similarity.toFixed(2)} · {lastResult.modelName}
                </span>
              </div>

              <p className="font-sans text-xs leading-relaxed text-[#CBD5E1] sm:text-sm">
                {lastResult.responsePreview}
              </p>
            </>
          ) : (
            <div className="flex items-center gap-2.5 py-3 font-mono text-xs text-[#8E95A5]">
              <Sparkles className="h-4 w-4 text-[#38BDF8]" />
              <span>
                Click Preset 03 then Preset 04 to test cosine-similarity semantic caching in action.
              </span>
            </div>
          )}
        </div>

        {/* Running Session Cost Ledger */}
        <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[rgba(244,246,250,0.1)] bg-[#0B0C10]/65 p-4 lg:col-span-5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] tracking-[0.16em] text-[#8E95A5] uppercase">
              Session Cost Ledger ({sessionStats.requests} runs)
            </span>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded-lg border border-[rgba(244,246,250,0.12)] px-2.5 py-1 font-mono text-[10px] text-[#8E95A5] uppercase transition-colors hover:border-[#38BDF8]/60 hover:text-[#F4F6FA]"
            >
              <RotateCcw className="h-3 w-3" />
              Reset Cache
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1 font-mono tabular-nums">
            <div className="flex flex-col">
              <span className="text-[10px] text-[#8E95A5]">BASELINE</span>
              <span className="text-sm font-semibold text-[#F4F6FA]">
                ${sessionStats.baselineCost.toFixed(3)}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] text-[#8E95A5]">SPARC</span>
              <span className="text-sm font-semibold text-[#38BDF8]">
                ${sessionStats.sparcCost.toFixed(3)}
              </span>
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] text-[#8E95A5]">SAVED</span>
              <span className="text-sm font-semibold text-[#38BDF8]">
                {savedPercent}%
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
