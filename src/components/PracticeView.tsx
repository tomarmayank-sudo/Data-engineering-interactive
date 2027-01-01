import {
  AlertTriangle,
  ArrowLeft,
  Calculator,
  Check,
  Crosshair,
  HelpCircle,
  RotateCcw,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { PRACTICE_DRILLS } from '../data';
import { DiagramNode, PracticeCategory, PracticeDrill } from '../types/schema';
import { CodeBlock } from './CodeBlock';
import { IsometricCanvas } from './IsometricCanvas';
import { RichText } from './RichText';

interface PracticeViewProps {
  selectedDrillId: string | null;
  solvedDrills: string[];
  onSelectDrill: (drillId: string | null) => void;
  onMarkSolved: (drillId: string) => void;
}

const SECTION_META: { category: PracticeCategory; title: string; subtitle: string; icon: typeof AlertTriangle }[] = [
  {
    category: 'incident',
    title: 'Fix the incident',
    subtitle: 'Diagnose live animated production failures—watch every option play out on the diagram.',
    icon: AlertTriangle,
  },
  {
    category: 'spot',
    title: 'Spot the weak point',
    subtitle: 'Click directly on the failing isometric node inside the architecture canvas.',
    icon: Crosshair,
  },
  {
    category: 'math',
    title: 'Do the math',
    subtitle: 'Interactive back-of-the-envelope capacity, file-size, and memory sizing calculators.',
    icon: Calculator,
  },
];

function kpiToneClass(tone?: 'default' | 'good' | 'warn' | 'bad'): string {
  switch (tone) {
    case 'good':
      return 'text-[#1E6B43]';
    case 'warn':
      return 'text-[#B45309]';
    case 'bad':
      return 'text-[#B91C1C]';
    default:
      return 'text-[#1F2421]';
  }
}

function MathFieldInput({
  label,
  min,
  max,
  step,
  value,
  onCommit,
}: {
  label: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onCommit: (next: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const outOfRange = draft !== '' && (Number(draft) < min || Number(draft) > max || Number.isNaN(Number(draft)));

  return (
    <input
      type="number"
      aria-label={`${label} numeric value`}
      min={min}
      max={max}
      step={step}
      value={draft}
      onChange={(e) => {
        const raw = e.target.value;
        setDraft(raw);
        if (raw === '') return;
        const parsed = Number(raw);
        if (!Number.isNaN(parsed) && parsed >= min && parsed <= max) {
          onCommit(parsed);
        }
      }}
      onBlur={() => {
        const parsed = Number(draft);
        const clamped = draft === '' || Number.isNaN(parsed) ? value : Math.max(min, Math.min(max, parsed));
        setDraft(String(clamped));
        onCommit(clamped);
      }}
      className={`w-16 px-1.5 py-0.5 rounded border focus:outline-none bg-[#FAF8F3] text-right font-mono-tabular text-[12px] font-semibold ${
        outOfRange
          ? 'border-[#B91C1C] text-[#B91C1C] focus:border-[#B91C1C]'
          : 'border-[#E2DBD0] text-[#1E6B43] focus:border-[#1E6B43]'
      }`}
    />
  );
}

export function PracticeView({
  selectedDrillId,
  solvedDrills,
  onSelectDrill,
  onMarkSolved,
}: PracticeViewProps) {
  const drill: PracticeDrill | undefined = selectedDrillId
    ? PRACTICE_DRILLS.find((d) => d.id === selectedDrillId)
    : undefined;

  const [selectedOptionId, setSelectedOptionId] = useState<'A' | 'B' | 'C' | 'D' | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [spottedNodeId, setSpottedNodeId] = useState<string | null>(null);
  const [mathValues, setMathValues] = useState<Record<string, number>>({});

  useEffect(() => {
    setSelectedOptionId(null);
    setShowHint(false);
    setSpottedNodeId(null);
    if (drill?.mathFields) {
      const defaults: Record<string, number> = {};
      drill.mathFields.forEach((f) => {
        defaults[f.id] = f.defaultValue;
      });
      setMathValues(defaults);
    }
  }, [drill]);

  /* Landing Index View */
  if (!drill) {
    return (
      <div className="max-w-6xl mx-auto px-5 py-8 lg:py-10 space-y-10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E2DBD0]">
          <div className="space-y-1.5">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#1E6B43]">
              Interactive Drills
            </div>
            <h1 className="font-display text-[32px] font-bold tracking-tight text-[#1F2421] leading-tight">
              Put it to work
            </h1>
            <p className="text-[14.5px] text-[#525954] max-w-xl">
              Debug live Spark stragglers, click hidden bottlenecks, and size Delta Lake layouts before shipping to production.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border-[1.5px] border-[#1F2421] bg-[#FFFFFF] font-mono-tabular text-[13px] font-semibold text-[#1F2421] self-start sm:self-auto whitespace-nowrap shrink-0">
            <span className="text-[#1E6B43]">{solvedDrills.length}</span>
            <span className="text-[#8B8579]">of {PRACTICE_DRILLS.length} done</span>
          </div>
        </div>

        <div className="space-y-10">
          {SECTION_META.map(({ category, title, subtitle, icon: Icon }) => {
            const items = PRACTICE_DRILLS.filter((d) => d.category === category);
            return (
              <section key={category} className="space-y-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Icon className="w-4 h-4 text-[#1F2421]" />
                    <h2 className="font-display text-[20px] font-bold text-[#1F2421]">{title}</h2>
                  </div>
                  <p className="text-[13.5px] text-[#525954]">{subtitle}</p>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {items.map((item) => {
                    const isSolved = solvedDrills.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelectDrill(item.id)}
                        className={`group text-left p-5 rounded-xl border-[1.5px] transition-all cursor-pointer flex flex-col justify-between gap-4 ${
                          isSolved
                            ? 'border-[#1E6B43] bg-[#D9EFE0]/45 hover:bg-[#D9EFE0]/70'
                            : 'border-[#1F2421] bg-[#FFFFFF] hover:bg-[#F3EFE6] hover:-translate-y-0.5'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2 font-mono text-[10.5px] text-[#525954]">
                            <span>{item.topic}</span>
                            {isSolved ? (
                              <span className="inline-flex items-center gap-1 text-[#1E6B43] font-semibold">
                                <Check className="w-3 h-3" /> Done
                              </span>
                            ) : item.isInteractive ? (
                              <span className="text-[#2B5B84] font-semibold">Interactive</span>
                            ) : (
                              <span className="text-[#8B8579]">Preview</span>
                            )}
                          </div>
                          <h3 className="font-display text-[17px] font-bold text-[#1F2421] leading-snug">
                            {item.title}
                          </h3>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E2DBD0] font-mono text-[11px] text-[#525954]">
                          <span>
                            {item.difficulty} · {item.duration}
                          </span>
                          <span className="text-[#1F2421] font-medium group-hover:translate-x-0.5 transition-transform">
                            Open →
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    );
  }

  /* Active Interactive Drill View */
  const chosenOption = drill.options?.find((o) => o.id === selectedOptionId);
  const spotResult = spottedNodeId && drill.spotFeedback ? drill.spotFeedback[spottedNodeId] : undefined;
  const isSpotSolved = Boolean(spotResult?.isCorrect);

  const displayedKpis = chosenOption
    ? chosenOption.resultKpis
    : isSpotSolved && drill.spotSolvedKpis
    ? drill.spotSolvedKpis
    : drill.initialKpis;

  const displayedDiagram = chosenOption
    ? chosenOption.resultDiagram
    : isSpotSolved && drill.spotSolvedDiagram
    ? drill.spotSolvedDiagram
    : drill.initialDiagram;

  const handleOptionSelect = (optId: 'A' | 'B' | 'C' | 'D') => {
    setSelectedOptionId(optId);
    const opt = drill.options?.find((o) => o.id === optId);
    if (opt?.isCorrect) {
      onMarkSolved(drill.id);
    }
  };

  const handleCanvasNodeClick = (node: DiagramNode) => {
    if (drill.category !== 'spot' || !drill.spotFeedback) return;
    setSpottedNodeId(node.id);
    if (drill.spotFeedback[node.id]?.isCorrect) {
      onMarkSolved(drill.id);
    }
  };

  return (
    <div className="flex flex-col xl:flex-row min-h-[calc(100vh-56px)]">
      {/* Center Visual Stage */}
      <main className="flex-1 min-w-0 p-4 lg:p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => onSelectDrill(null)}
              className="inline-flex items-center gap-1.5 font-mono text-[11.5px] text-[#525954] hover:text-[#1F2421] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Practice Drills</span>
            </button>
            <h1 className="font-display text-[24px] lg:text-[26px] font-bold text-[#1F2421] tracking-tight">
              {drill.title}
            </h1>
            <div className="font-mono text-[11.5px] text-[#525954]">
              {drill.topic} · {drill.difficulty} · {drill.duration} · {drill.examTag}
            </div>
          </div>
          {(selectedOptionId || spottedNodeId) && (
            <button
              type="button"
              onClick={() => {
                setSelectedOptionId(null);
                setSpottedNodeId(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border-[1.5px] border-[#1F2421] bg-[#FFFFFF] hover:bg-[#F3EFE6] font-mono text-[11.5px] text-[#1F2421] cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Incident</span>
            </button>
          )}
        </div>

        {/* Live KPI Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
          {displayedKpis.map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-lg border-[1.5px] border-[#1F2421] bg-[#FFFFFF] px-3 py-2.5 flex flex-col justify-between"
            >
              <span className="font-mono text-[10px] font-semibold tracking-wider text-[#6B655B]">
                {kpi.label}
              </span>
              <span className={`mt-1 font-mono-tabular text-[18px] font-semibold leading-none ${kpiToneClass(kpi.tone)}`}>
                {kpi.value}
              </span>
              {kpi.note && <span className="mt-1 text-[11px] text-[#6B655B]">{kpi.note}</span>}
            </div>
          ))}
        </div>

        <IsometricCanvas
          scene={displayedDiagram}
          interactiveNodes={drill.category === 'spot' && drill.isInteractive}
          interactiveHint={
            drill.category === 'spot' && drill.isInteractive && !isSpotSolved
              ? 'Click the weak node on the diagram'
              : undefined
          }
          selectedNodeId={spottedNodeId}
          onNodeClick={drill.category === 'spot' ? handleCanvasNodeClick : undefined}
          minHeightClass="min-h-[390px] flex-1"
        />
      </main>

      {/* Right Interactive Panel */}
      <aside className="w-full xl:w-[400px] shrink-0 border-t xl:border-t-0 xl:border-l border-[#E2DBD0] bg-[#FAF8F3] p-5 flex flex-col gap-4 xl:max-h-[calc(100vh-56px)] xl:sticky xl:top-14 xl:overflow-y-auto">
        <div className="space-y-2">
          <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#B45309]">
            {drill.category === 'math' ? 'Capacity Calculator' : 'The Incident'}
          </div>
          <p className="text-[13.5px] leading-relaxed text-[#1F2421]">
            <RichText text={drill.incidentPrompt} />
          </p>
        </div>

        {/* Hint toggle */}
        <div>
          <button
            type="button"
            onClick={() => setShowHint((h) => !h)}
            className="inline-flex items-center gap-1.5 font-mono text-[11.5px] font-medium text-[#2B5B84] hover:underline cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>{showHint ? 'Hide hint' : 'Show hint'}</span>
          </button>
          {showHint && (
            <div className="mt-2 rounded-lg border border-[#2B5B84]/40 bg-[#D8E8F8]/55 p-3 text-[12.5px] text-[#1F2421] leading-relaxed">
              <RichText text={drill.hint} />
            </div>
          )}
        </div>

        {/* Mode 1: Fix the Incident Options */}
        {drill.category === 'incident' && drill.options && (
          <div className="space-y-2.5">
            <div className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#525954]">
              Pick a fix to simulate on the canvas
            </div>
            {drill.options.map((opt) => {
              const isSelected = selectedOptionId === opt.id;
              const style = !isSelected
                ? 'border-[#1F2421] bg-[#FFFFFF] hover:bg-[#F3EFE6]'
                : opt.isCorrect
                ? 'border-[#1E6B43] bg-[#D9EFE0]'
                : 'border-[#B91C1C] bg-[#F9D6D5]';
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleOptionSelect(opt.id)}
                  className={`w-full text-left p-3 rounded-lg border-[1.5px] transition-colors cursor-pointer flex items-start gap-2.5 ${style}`}
                >
                  <span className="w-6 h-6 rounded border border-[#1F2421] bg-[#FAF8F3] font-mono text-[11px] font-bold text-[#1F2421] flex items-center justify-center shrink-0">
                    {opt.id}
                  </span>
                  <span className="text-[12.5px] font-medium text-[#1F2421] leading-snug">
                    {opt.label}
                  </span>
                </button>
              );
            })}

            {chosenOption && (
              <div
                className={`rounded-lg border-[1.5px] p-3.5 space-y-2 ${
                  chosenOption.isCorrect
                    ? 'border-[#1E6B43] bg-[#D9EFE0]/60'
                    : 'border-[#B91C1C] bg-[#F9D6D5]/60'
                }`}
              >
                <div
                  className={`font-display text-[14.5px] font-bold ${
                    chosenOption.isCorrect ? 'text-[#1E6B43]' : 'text-[#B91C1C]'
                  }`}
                >
                  {chosenOption.isCorrect ? '✓ ' : '⚠ '}
                  {chosenOption.diagnosisTitle}
                </div>
                <p className="text-[12.5px] leading-relaxed text-[#1F2421]">
                  <RichText text={chosenOption.diagnosisBody} />
                </p>
                {chosenOption.codeFix && (
                  <div className="pt-1">
                    <CodeBlock
                      title={chosenOption.codeFix.title}
                      language={chosenOption.codeFix.language}
                      snippet={chosenOption.codeFix.snippet}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Mode 2: Spot the Weak Point */}
        {drill.category === 'spot' && drill.isInteractive && (
          <div className="space-y-3">
            {spotResult ? (
              <div
                className={`rounded-lg border-[1.5px] p-3.5 space-y-1.5 ${
                  spotResult.isCorrect
                    ? 'border-[#1E6B43] bg-[#D9EFE0]/70'
                    : 'border-[#B91C1C] bg-[#F9D6D5]/65'
                }`}
              >
                <div
                  className={`font-display text-[15px] font-bold ${
                    spotResult.isCorrect ? 'text-[#1E6B43]' : 'text-[#B91C1C]'
                  }`}
                >
                  {spotResult.isCorrect ? '✓ ' : 'Try again — '}
                  {spotResult.title}
                </div>
                <p className="text-[12.5px] leading-relaxed text-[#1F2421]">
                  <RichText text={spotResult.body} />
                </p>
              </div>
            ) : (
              <div className="rounded-lg border border-[#E2DBD0] bg-[#FFFFFF] p-4 text-[12.5px] text-[#525954] leading-relaxed">
                Click any node on the isometric diagram to inspect whether it is the root bottleneck.
              </div>
            )}
          </div>
        )}

        {/* Mode 3: Interactive Math Calculator */}
        {drill.category === 'math' && drill.mathFields && drill.mathSteps && (
          <div className="space-y-4">
            <div className="space-y-3 rounded-lg border-[1.5px] border-[#1F2421] bg-[#FFFFFF] p-3.5">
              {drill.mathFields.map((field) => {
                const val = mathValues[field.id] ?? field.defaultValue;
                return (
                  <div key={field.id} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[12px]">
                      <label htmlFor={field.id} className="font-medium text-[#1F2421]">
                        {field.label}
                      </label>
                      <div className="inline-flex items-center gap-1 shrink-0">
                        <MathFieldInput
                          label={field.label}
                          min={field.min}
                          max={field.max}
                          step={field.step}
                          value={val}
                          onCommit={(next) =>
                            setMathValues((prev) => ({
                              ...prev,
                              [field.id]: next,
                            }))
                          }
                        />
                        <span className="font-mono text-[10.5px] text-[#525954]">{field.unit}</span>
                      </div>
                    </div>
                    <input
                      id={field.id}
                      type="range"
                      min={field.min}
                      max={field.max}
                      step={field.step}
                      value={val}
                      onChange={(e) =>
                        setMathValues((prev) => ({
                          ...prev,
                          [field.id]: Number(e.target.value),
                        }))
                      }
                      className="w-full accent-[#1E6B43] cursor-pointer"
                    />
                  </div>
                );
              })}
            </div>

            <div className="space-y-2.5">
              <div className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#525954]">
                Live Step-by-Step Sizing
              </div>
              {drill.mathSteps.map((step, i) => (
                <div
                  key={step.title}
                  className="rounded-lg border border-[#E2DBD0] bg-[#FFFFFF] p-3 space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[#525954]">
                    <span>
                      {i + 1}. {step.title}
                    </span>
                  </div>
                  <div className="font-mono-tabular text-[15px] font-bold text-[#1E6B43]">
                    {step.compute(
                      Object.fromEntries(
                        drill.mathFields!.map((f) => [f.id, mathValues[f.id] ?? f.defaultValue])
                      )
                    )}
                  </div>
                  <div className="font-mono text-[10.5px] text-[#7A746A]">{step.formula}</div>
                  <p className="text-[11.5px] text-[#525954] leading-snug">{step.note}</p>
                </div>
              ))}
            </div>

            {drill.mathRuleOfThumb && (
              <div className="rounded-lg border-[1.5px] border-[#1E6B43]/50 bg-[#D9EFE0]/55 p-3 text-[12px] text-[#1F2421] leading-relaxed">
                <strong className="text-[#1E6B43]">Rule of thumb:</strong>{' '}
                <RichText text={drill.mathRuleOfThumb} />
              </div>
            )}

            <button
              type="button"
              onClick={() => onMarkSolved(drill.id)}
              className="w-full py-2.5 rounded-lg border-[1.5px] border-[#1F2421] bg-[#D9EFE0] hover:bg-[#C6E7D1] font-semibold text-[13px] text-[#1E6B43] cursor-pointer transition-colors"
            >
              {solvedDrills.includes(drill.id) ? '✓ Completed' : 'Mark Calculator Done'}
            </button>
          </div>
        )}

        {/* Preview-only drill note */}
        {!drill.isInteractive && (
          <div className="rounded-lg border-[1.5px] border-[#E2DBD0] bg-[#F3EFE6] p-4 space-y-2 text-[12.5px] text-[#3C423E]">
            <div className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#525954]">
              Scenario Preview
            </div>
            <p>
              This scenario is queued as a guided preview while you master the core interactive drills. Start with{' '}
              <strong className="text-[#1F2421]">The 199/200 Spark Straggler</strong> or{' '}
              <strong className="text-[#1F2421]">The 10 Million Tiny Files</strong> for full animated branching simulations.
            </p>
            <button
              type="button"
              onClick={() => onSelectDrill('inc-straggler')}
              className="inline-flex items-center gap-1 font-semibold text-[#1E6B43] hover:underline cursor-pointer"
            >
              Open Spark Straggler Lab →
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
