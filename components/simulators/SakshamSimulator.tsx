"use client";

import { AlertTriangle, CheckCircle2, Flame, RotateCcw, ShieldCheck, Waves } from "lucide-react";
import { type ReactNode, useState } from "react";
import { useSystem } from "@/context/SystemContext";

type HazardKey = "earthquake" | "flood" | "fire";

type DrillChoice = {
  id: string;
  label: string;
  rating: "optimal" | "partial" | "risk";
  points: number;
  feedback: string;
};

type DrillStage = {
  stageCode: "01 BEFORE" | "02 DURING" | "03 AFTER";
  prompt: string;
  choices: readonly DrillChoice[];
};

const HAZARDS: Record<
  HazardKey,
  {
    label: string;
    stages: readonly DrillStage[];
  }
> = {
  earthquake: {
    label: "Earthquake",
    stages: [
      {
        stageCode: "01 BEFORE",
        prompt: "You are inspecting a campus computer lab prior to semester exams. Which mitigation step has the highest impact?",
        choices: [
          {
            id: "eq-b-1",
            label: "Bolt tall server racks/bookshelves and map two unobstructed exit routes",
            rating: "optimal",
            points: 100,
            feedback:
              "Do: Anchor heavy furniture and keep evacuation aisles clear so falling equipment does not block exits.",
          },
          {
            id: "eq-b-2",
            label: "Tape a laminated paper notice inside a closed faculty cupboard",
            rating: "partial",
            points: 45,
            feedback:
              "Caution: Emergency maps must stay visibly posted at eye level with practiced drills—not hidden in storage.",
          },
          {
            id: "eq-b-3",
            label: "Prop fire doors permanently open with heavy glass jars for faster rush exit",
            rating: "risk",
            points: 10,
            feedback:
              "Don't: Shattered glass near doorways creates severe laceration hazards and defeats fire-smoke compartmentalization.",
          },
        ],
      },
      {
        stageCode: "02 DURING",
        prompt: "Strong seismic shaking begins while you are inside a third-floor lecture hall. What is your immediate move?",
        choices: [
          {
            id: "eq-d-1",
            label: "Sprint down the crowded concrete stairwell immediately",
            rating: "risk",
            points: 10,
            feedback:
              "Don't: Running during active shaking causes falls on shifting stairs and exposure to falling facade debris outside.",
          },
          {
            id: "eq-d-2",
            label: "Drop under a sturdy desk, Cover head/neck, and Hold On until shaking stops",
            rating: "optimal",
            points: 100,
            feedback:
              "Do: Drop-Cover-Hold protects vital organs from overhead fixtures until primary seismic waves subside.",
          },
          {
            id: "eq-d-3",
            label: "Stand directly beneath an unreinforced glass atrium doorway",
            rating: "partial",
            points: 35,
            feedback:
              "Caution: Modern doorways are rarely stronger than surrounding framing, and glass overhead shatters easily.",
          },
        ],
      },
      {
        stageCode: "03 AFTER",
        prompt: "Shaking has stopped and dust fills the corridor. How do you evacuate safely?",
        choices: [
          {
            id: "eq-a-1",
            label: "Take the campus elevator down to save time for injured peers",
            rating: "risk",
            points: 10,
            feedback:
              "Don't: Aftershocks or power failure can trap occupants inside elevator shafts.",
          },
          {
            id: "eq-a-2",
            label: "Use stairs, watch for downed lines, gather at open assembly zone & await clearance",
            rating: "optimal",
            points: 100,
            feedback:
              "Do: Evacuate via stairs to the designated open assembly ground and avoid re-entering until structural clearance.",
          },
          {
            id: "eq-a-3",
            label: "Return briefly to your dorm room to gather laptops before walking out",
            rating: "partial",
            points: 40,
            feedback:
              "Caution: Delaying egress for belongings increases exposure to imminent aftershocks and ceiling collapse.",
          },
        ],
      },
    ],
  },
  flood: {
    label: "Flood",
    stages: [
      {
        stageCode: "01 BEFORE",
        prompt: "Monsoon weather alerts warn of sudden urban flash flooding near campus hostels. What should you prepare first?",
        choices: [
          {
            id: "fl-b-1",
            label: "Move vital electronics/documents above ground level & pack waterproof emergency kit",
            rating: "optimal",
            points: 100,
            feedback:
              "Do: Elevate critical assets, charge power banks, and stage clean water, torch, and medication early.",
          },
          {
            id: "fl-b-2",
            label: "Wait until ankle-deep water enters ground corridors before turning off power",
            rating: "risk",
            points: 10,
            feedback:
              "Don't: Touching distribution boards while standing in conductive floodwater carries extreme electrocution risk.",
          },
          {
            id: "fl-b-3",
            label: "Keep emergency contact numbers saved only as unsynced screenshots on one low-battery phone",
            rating: "partial",
            points: 45,
            feedback:
              "Caution: Always maintain a written waterproof emergency card alongside charged backup power.",
          },
        ],
      },
      {
        stageCode: "02 DURING",
        prompt: "Water is rising swiftly across the campus approach road at 45 cm depth. What is the safest protocol?",
        choices: [
          {
            id: "fl-d-1",
            label: "Wad across moving floodwater on foot to reach the main gate faster",
            rating: "risk",
            points: 10,
            feedback:
              "Don't: Just 15–30 cm of fast-moving water can sweep an adult off their feet and hides open manholes or live wires.",
          },
          {
            id: "fl-d-2",
            label: "Stay off lower floors, shut off mains if dry, and shelter on upper floor or high ground",
            rating: "optimal",
            points: 100,
            feedback:
              "Do: Turn Around, Don't Drown. Move vertically to upper structural floors and avoid basement rooms.",
          },
          {
            id: "fl-d-3",
            label: "Drive a parked sedan straight through the submerged underpass",
            rating: "partial",
            points: 20,
            feedback:
              "Don't: Most vehicles lose traction and float in as little as 45–60 cm of moving floodwater.",
          },
        ],
      },
      {
        stageCode: "03 AFTER",
        prompt: "Floodwaters recede leaving damp classrooms and silt behind. What check comes first before resuming classes?",
        choices: [
          {
            id: "fl-a-1",
            label: "Verify electrical isolation, boil/treat water, and check for structural erosion/contamination",
            rating: "optimal",
            points: 100,
            feedback:
              "Do: Inspect electrical panels by certified technicians and sanitize water/surfaces to prevent waterborne disease.",
          },
          {
            id: "fl-a-2",
            label: "Plug in wet lab power strips immediately to dry them with heat",
            rating: "risk",
            points: 10,
            feedback:
              "Don't: Energizing moisture-logged outlets triggers short circuits and electrical fires.",
          },
          {
            id: "fl-a-3",
            label: "Use untreated tap water directly since visible mud has settled",
            rating: "partial",
            points: 35,
            feedback:
              "Caution: Clear water can still harbor biological contamination after main pipe pressure drops.",
          },
        ],
      },
    ],
  },
  fire: {
    label: "Fire Emergency",
    stages: [
      {
        stageCode: "01 BEFORE",
        prompt: "During a routine robotics lab check, you notice overloaded daisy-chained power strips near foam packaging. What do you do?",
        choices: [
          {
            id: "fr-b-1",
            label: "Ignore it since the circuit breaker has not tripped yet",
            rating: "risk",
            points: 10,
            feedback:
              "Don't: Overheated extension cords ignite flammable packaging well before thermal breakers trip.",
          },
          {
            id: "fr-b-2",
            label: "Distribute high-draw loads across wall outlets, clear flammables, and verify ABC extinguisher gauge",
            rating: "optimal",
            points: 100,
            feedback:
              "Do: Eliminate daisy chains, maintain 1m clearance around heat sources, and verify extinguisher pressure needles.",
          },
          {
            id: "fr-b-3",
            label: "Cover the hot extension cord with a damp cloth to keep it cool",
            rating: "partial",
            points: 20,
            feedback:
              "Don't: Moisture near live AC junctions causes arcing faults; always disconnect excess load.",
          },
        ],
      },
      {
        stageCode: "02 DURING",
        prompt: "Thick smoke fills the upper half of a hostel hallway as the fire alarm sounds. How do you move to the stairwell?",
        choices: [
          {
            id: "fr-d-1",
            label: "Stay low below smoke layer, check door heat with back of hand, and exit via stairs",
            rating: "optimal",
            points: 100,
            feedback:
              "Do: Cleaner air stays near the floor; test doors with the back of your hand before opening and never use lifts.",
          },
          {
            id: "fr-d-2",
            label: "Walk upright quickly while taking deep breaths to reach the lift first",
            rating: "risk",
            points: 10,
            feedback:
              "Don't: Toxic smoke rises and overwhelms lungs quickly; elevators can stop and open onto the fire floor.",
          },
          {
            id: "fr-d-3",
            label: "Pour drinking water over an active lithium/electrical switchboard blaze",
            rating: "partial",
            points: 25,
            feedback:
              "Caution: Never use water on Class C electrical or lithium-battery fires—isolate power and use Class C/ABC dry agent.",
          },
        ],
      },
      {
        stageCode: "03 AFTER",
        prompt: "You safely exit to the campus lawn, and someone realizes their bag is still inside a lightly smoking wing. What now?",
        choices: [
          {
            id: "fr-a-1",
            label: "Dash back inside quickly while fire crews are still arriving",
            rating: "risk",
            points: 10,
            feedback:
              "Don't: Flashover and toxic CO spikes occur unexpectedly; never re-enter a burning building for property.",
          },
          {
            id: "fr-a-2",
            label: "Complete headcount at assembly point and report unaccounted persons/hazards to responders",
            rating: "optimal",
            points: 100,
            feedback:
              "Do: Account for every classmate at the muster point and relay exact room numbers if anyone remains inside.",
          },
          {
            id: "fr-a-3",
            label: "Leave campus immediately without telling your floor warden",
            rating: "partial",
            points: 40,
            feedback:
              "Caution: Leaving unrecorded causes rescue crews to risk their lives searching for someone already safe.",
          },
        ],
      },
    ],
  },
};

export function SakshamSimulator(): ReactNode {
  const { themeConfig } = useSystem();
  const isWarmTheme = themeConfig.id === "amber" || themeConfig.id === "crimson";
  const safeColor = isWarmTheme ? "#34D399" : themeConfig.accent;
  const safeBorderStrong = isWarmTheme ? "rgba(52, 211, 153, 0.85)" : themeConfig.accent;
  const safeBgStrong = isWarmTheme
    ? "rgba(52, 211, 153, 0.14)"
    : `rgba(${themeConfig.accentRgb.join(",")}, 0.14)`;
  const safeBorderSoft = isWarmTheme
    ? "rgba(52, 211, 153, 0.45)"
    : `rgba(${themeConfig.accentRgb.join(",")}, 0.45)`;
  const safeBgSoft = isWarmTheme
    ? "rgba(52, 211, 153, 0.06)"
    : `rgba(${themeConfig.accentRgb.join(",")}, 0.06)`;

  const [hazard, setHazard] = useState<HazardKey>("earthquake");
  const [stageIdx, setStageIdx] = useState(0);
  const [answers, setAnswers] = useState<(DrillChoice | null)[]>([null, null, null]);
  const [showReport, setShowReport] = useState(false);

  const currentHazard = HAZARDS[hazard];
  const currentStage = currentHazard.stages[stageIdx];
  const selectedChoice = answers[stageIdx];

  const answeredChoices = answers.filter((a): a is DrillChoice => a !== null);
  const readinessScore =
    answeredChoices.length > 0
      ? Math.round(
          answeredChoices.reduce((sum, c) => sum + c.points, 0) /
            answeredChoices.length
        )
      : 0;

  const handleSelectHazard = (nextHazard: HazardKey) => {
    setHazard(nextHazard);
    setStageIdx(0);
    setAnswers([null, null, null]);
    setShowReport(false);
  };

  const handlePickChoice = (choice: DrillChoice) => {
    if (selectedChoice) return;
    setAnswers((prev) => {
      const next = [...prev];
      next[stageIdx] = choice;
      return next;
    });
  };

  const handleAdvance = () => {
    if (stageIdx < currentHazard.stages.length - 1) {
      setStageIdx((i) => i + 1);
    } else {
      setShowReport(true);
    }
  };

  const handleRetry = () => {
    setStageIdx(0);
    setAnswers([null, null, null]);
    setShowReport(false);
  };

  const readinessTier =
    readinessScore >= 85
      ? "High"
      : readinessScore >= 55
        ? "Moderate"
        : "Needs Drill";

  const weakestStageIdx = answers.reduce(
    (weakIdx, ans, idx) =>
      ans && answers[weakIdx] && ans.points < answers[weakIdx].points
        ? idx
        : weakIdx,
    0
  );

  return (
    <div className="flex flex-col gap-5">
      {/* Header: Hazard Selector Chips + Pinned SAKSHAM Readiness Score Meter */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--border-chrome)] bg-[var(--bg-obsidian)]/70 p-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2">
          {(["earthquake", "flood", "fire"] as HazardKey[]).map((key) => {
            const active = hazard === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleSelectHazard(key)}
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 font-mono text-xs uppercase transition-colors ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent)]"
                    : "border-[var(--border-chrome-strong)] bg-[var(--surface-charcoal)]/60 text-[var(--text-slate)] hover:text-[var(--text-ice)]"
                }`}
              >
                {key === "earthquake" && <AlertTriangle className="h-3.5 w-3.5" />}
                {key === "flood" && <Waves className="h-3.5 w-3.5" />}
                {key === "fire" && <Flame className="h-3.5 w-3.5" />}
                <span>{HAZARDS[key].label}</span>
              </button>
            );
          })}
        </div>

        {/* Live SAKSHAM Readiness Score Meter */}
        <div className="flex min-w-[230px] flex-col gap-1.5">
          <div className="flex items-center justify-between font-mono text-[11px] tabular-nums">
            <span className="text-[var(--text-slate)]">SAKSHAM READINESS</span>
            <span className="font-semibold text-[var(--accent)]">{readinessScore}%</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-track)]">
            <div
              className="h-full rounded-full bg-[var(--accent)] transition-all duration-500"
              style={{ width: `${readinessScore}%` }}
            />
          </div>
        </div>
      </div>

      {/* Drill Content OR Final Preparedness Report */}
      {!showReport ? (
        <div className="flex flex-col gap-4 rounded-2xl border border-[var(--border-chrome)] bg-[var(--bg-obsidian)]/75 p-5 sm:p-6">
          {/* 3-Stage Stepper Header */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-chrome)] pb-3">
            <div className="flex items-center gap-2">
              {currentHazard.stages.map((st, idx) => {
                const isDone = answers[idx] !== null;
                const isCurrent = idx === stageIdx;
                return (
                  <span
                    key={st.stageCode}
                    className={`rounded-lg border px-2.5 py-1 font-mono text-[10px] tracking-[0.14em] uppercase ${
                      isCurrent
                        ? "border-[var(--accent)] bg-[var(--accent)]/14 text-[var(--accent)]"
                        : isDone
                          ? "border-[var(--border-chrome-strong)] bg-[var(--surface-subtle)] text-[var(--text-ice)]"
                          : "border-[var(--border-chrome)] text-[var(--text-slate)]"
                    }`}
                  >
                    {st.stageCode}
                  </span>
                );
              })}
            </div>

            <span className="font-mono text-[11px] text-[var(--text-slate)] uppercase">
              {currentHazard.label} Drill
            </span>
          </div>

          <h4 className="font-display text-lg font-semibold text-[var(--text-ice)] sm:text-xl">
            {currentStage.prompt}
          </h4>

          {/* Choices */}
          <div className="flex flex-col gap-2.5">
            {currentStage.choices.map((choice) => {
              const isPicked = selectedChoice?.id === choice.id;
              const isOptimal = choice.rating === "optimal";
              let borderClass =
                "border-[var(--border-chrome-strong)] bg-[var(--surface-charcoal)]/65 hover:border-[var(--accent)]/60 hover:bg-[var(--surface-charcoal)]";
              let choiceStyle: React.CSSProperties | undefined;

              if (selectedChoice) {
                if (isPicked && isOptimal) {
                  borderClass = "";
                  choiceStyle = {
                    borderColor: safeBorderStrong,
                    backgroundColor: safeBgStrong,
                  };
                } else if (isPicked && choice.rating === "risk") {
                  borderClass =
                    "border-[var(--status-error-border)] bg-[var(--status-error-bg)]";
                } else if (isPicked) {
                  borderClass =
                    "border-[var(--status-warning-border)] bg-[var(--status-warning-bg)]";
                } else if (isOptimal) {
                  borderClass = "";
                  choiceStyle = {
                    borderColor: safeBorderSoft,
                    backgroundColor: safeBgSoft,
                  };
                } else {
                  borderClass = "border-[var(--border-subtle)] opacity-60";
                }
              }

              return (
                <button
                  key={choice.id}
                  type="button"
                  disabled={selectedChoice !== null}
                  onClick={() => handlePickChoice(choice)}
                  style={choiceStyle}
                  className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left font-sans text-xs text-[var(--text-ice)] transition-colors sm:text-sm ${borderClass}`}
                >
                  <span>{choice.label}</span>
                  {isPicked && (
                    <span
                      className={`shrink-0 font-mono text-[10px] tracking-[0.14em] uppercase ${
                        isOptimal
                          ? ""
                          : choice.rating === "risk"
                            ? "text-[var(--status-error-text)]"
                            : "text-[var(--status-warning-text)]"
                      }`}
                      style={isOptimal ? { color: safeColor } : undefined}
                    >
                      {isOptimal
                        ? "SAFE PROTOCOL ✓"
                        : choice.rating === "risk"
                          ? "HAZARD RISK ✕"
                          : "CAUTION"}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Feedback + Next Button */}
          {selectedChoice && (
            <div className="mt-1 flex flex-col justify-between gap-4 rounded-xl border border-[var(--border-chrome-strong)] bg-[var(--surface-charcoal)]/80 p-4 sm:flex-row sm:items-center">
              <div className="flex flex-col gap-1">
                <span
                  className={`font-mono text-[11px] font-semibold tracking-[0.16em] uppercase ${
                    selectedChoice.rating === "optimal"
                      ? ""
                      : selectedChoice.rating === "risk"
                        ? "text-[var(--status-error-text)]"
                        : "text-[var(--status-warning-text)]"
                  }`}
                  style={
                    selectedChoice.rating === "optimal"
                      ? { color: safeColor }
                      : undefined
                  }
                >
                  {selectedChoice.rating === "optimal"
                    ? "SAFE PROTOCOL ✓"
                    : "HAZARD RISK ✕ // DO'S & DON'TS"}
                </span>
                <p className="font-sans text-xs leading-relaxed text-[var(--text-body)] sm:text-sm">
                  {selectedChoice.feedback}
                </p>
              </div>

              <button
                type="button"
                onClick={handleAdvance}
                className="shrink-0 rounded-full border border-[var(--accent)] bg-[var(--accent)]/15 px-5 py-2 font-mono text-xs font-medium tracking-[0.14em] text-[var(--text-ice)] uppercase transition-colors hover:bg-[var(--accent)]/25"
              >
                {stageIdx < currentHazard.stages.length - 1
                  ? "Next Stage →"
                  : "View Report →"}
              </button>
            </div>
          )}
        </div>
      ) : (
        /* Final Preparedness Report */
        <div className="flex flex-col gap-5 rounded-2xl border border-[var(--accent)]/30 bg-[var(--bg-obsidian)]/80 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 text-[var(--accent)]" />
              <span className="font-mono text-xs tracking-[0.18em] text-[var(--accent)] uppercase">
                Preparedness Report // {currentHazard.label}
              </span>
            </div>

            <span className="rounded-full border border-[var(--accent)]/45 bg-[var(--accent)]/12 px-3.5 py-1 font-mono text-xs font-semibold tabular-nums text-[var(--accent)] uppercase">
              Readiness Tier: {readinessTier} ({readinessScore}%)
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {currentHazard.stages.map((st, idx) => {
              const ans = answers[idx];
              const isWeak = idx === weakestStageIdx && (ans?.points ?? 0) < 100;
              return (
                <div
                  key={st.stageCode}
                  className={`flex flex-col justify-between gap-2 rounded-xl border p-4 ${
                    isWeak
                      ? "border-[var(--status-error-border)] bg-[var(--status-error-bg)]"
                      : "border-[var(--border-chrome)] bg-[var(--surface-charcoal)]/70"
                  }`}
                >
                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span className="text-[var(--text-slate)]">{st.stageCode}</span>
                    {ans?.rating === "optimal" ? (
                      <CheckCircle2 className="h-3.5 w-3.5" style={{ color: safeColor }} />
                    ) : (
                      <AlertTriangle className="h-3.5 w-3.5 text-[var(--status-error-text)]" />
                    )}
                  </div>
                  <span className="font-mono text-sm font-semibold tabular-nums text-[var(--text-ice)]">
                    {ans?.points ?? 0}% Score
                  </span>
                  <span className="font-sans text-xs text-[var(--text-slate)]">
                    {isWeak ? "Priority Review Recommended" : "Protocol Verified"}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--accent)]/55 bg-[var(--accent)]/12 px-5 py-2 font-mono text-xs tracking-[0.14em] text-[var(--text-ice)] uppercase transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent)]/22"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Retry {currentHazard.label}</span>
            </button>

            <div className="flex flex-wrap gap-2">
              {(["earthquake", "flood", "fire"] as HazardKey[])
                .filter((k) => k !== hazard)
                .map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => handleSelectHazard(k)}
                    className="rounded-full border border-[var(--border-chrome-strong)] px-4 py-2 font-mono text-xs tracking-[0.12em] text-[var(--text-slate)] uppercase transition-colors hover:border-[var(--accent)]/60 hover:text-[var(--text-ice)]"
                  >
                    Switch to {HAZARDS[k].label}
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
