import { ArrowLeft, ArrowRight, ArrowUpRight, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BLUEPRINTS } from '../data';
import { Blueprint, DiagramNode } from '../types/schema';
import { IsometricCanvas } from './IsometricCanvas';
import { RichText } from './RichText';

interface BlueprintsViewProps {
  selectedBlueprintId: string | null;
  stageIndex: number;
  onSelectBlueprint: (id: string | null, stageIdx?: number) => void;
  onSelectStage: (stageIdx: number) => void;
  onJumpToLesson: (lessonId: string, stepIndex: number) => void;
}

export function BlueprintsView({
  selectedBlueprintId,
  stageIndex,
  onSelectBlueprint,
  onSelectStage,
  onJumpToLesson,
}: BlueprintsViewProps) {
  const [selectedNode, setSelectedNode] = useState<DiagramNode | null>(null);

  useEffect(() => {
    setSelectedNode(null);
  }, [selectedBlueprintId, stageIndex]);

  const blueprint: Blueprint | undefined = selectedBlueprintId
    ? BLUEPRINTS.find((b) => b.id === selectedBlueprintId)
    : undefined;

  if (!blueprint) {
    return (
      <div className="max-w-6xl mx-auto px-5 py-8 lg:py-10 space-y-8">
        <div className="space-y-1.5 pb-6 border-b border-[#E2DBD0]">
          <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#2B5B84]">
            System Architectures
          </div>
          <h1 className="font-display text-[32px] font-bold tracking-tight text-[#1F2421] leading-tight">
            Whole pipelines, at every size
          </h1>
          <p className="text-[14.5px] text-[#525954] max-w-2xl">
            Watch real Lakehouse systems evolve across 5 logarithmic scale stages—with live costs, invariants, and direct links to the underlying lessons.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {BLUEPRINTS.map((bp) => (
            <button
              key={bp.id}
              type="button"
              onClick={() => {
                setSelectedNode(null);
                onSelectBlueprint(bp.id, 0);
              }}
              className={`group text-left p-5 rounded-xl border-[1.5px] transition-all cursor-pointer flex flex-col justify-between gap-4 ${
                bp.isFull
                  ? 'border-[#1F2421] bg-[#FFFFFF] hover:bg-[#D8E8F8]/35 hover:-translate-y-0.5'
                  : 'border-[#E2DBD0] bg-[#FAF8F3] hover:bg-[#F3EFE6]'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 font-mono text-[10.5px] text-[#525954]">
                  <span>{bp.domain}</span>
                  {bp.isFull ? (
                    <span className="text-[#1E6B43] font-semibold">5-stage interactive</span>
                  ) : (
                    <span className="text-[#8B8579]">Preview</span>
                  )}
                </div>
                <h2 className="font-display text-[18px] font-bold text-[#1F2421] leading-snug">
                  {bp.title}
                </h2>
                <p className="text-[13px] text-[#525954] leading-relaxed">{bp.subtitle}</p>
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-[#E2DBD0] font-mono text-[11px] text-[#1F2421]">
                <span className="font-semibold text-[#2B5B84]">{bp.volumeRange}</span>
                <span className="text-[#525954] group-hover:text-[#1F2421]">
                  {bp.stageCount} stages →
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  /* Preview fallback for secondary blueprints */
  if (!blueprint.isFull || blueprint.stages.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-5 py-10 space-y-6">
        <button
          type="button"
          onClick={() => onSelectBlueprint(null)}
          className="inline-flex items-center gap-1.5 font-mono text-[12px] text-[#525954] hover:text-[#1F2421] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>All Blueprints</span>
        </button>
        <div className="space-y-2">
          <div className="font-mono text-[11px] text-[#2B5B84]">{blueprint.domain} · {blueprint.volumeRange}</div>
          <h1 className="font-display text-[30px] font-bold text-[#1F2421]">{blueprint.title}</h1>
          <p className="text-[15px] text-[#525954] leading-relaxed">{blueprint.subtitle}</p>
        </div>
        <div className="rounded-xl border-[1.5px] border-[#1F2421] bg-[#FFFFFF] p-6 space-y-4">
          <p className="text-[14px] text-[#2F3531] leading-relaxed">
            Explore our two complete 5-stage interactive scale blueprints right now to see live cost breakdowns, logarithmic scale sliders, and clickable node inspection.
          </p>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onSelectBlueprint('bp-ecommerce', 0)}
              className="px-4 py-2 rounded-lg border-[1.5px] border-[#1F2421] bg-[#D9EFE0] text-[13px] font-semibold text-[#1E6B43] cursor-pointer"
            >
              Open E-Commerce Lakehouse →
            </button>
            <button
              type="button"
              onClick={() => onSelectBlueprint('bp-clickstream', 0)}
              className="px-4 py-2 rounded-lg border-[1.5px] border-[#1F2421] bg-[#D8E8F8] text-[13px] font-semibold text-[#2B5B84] cursor-pointer"
            >
              Open Real-Time Clickstream →
            </button>
          </div>
        </div>
      </div>
    );
  }

  const safeIdx = Math.min(Math.max(0, stageIndex), blueprint.stages.length - 1);
  const stage = blueprint.stages[safeIdx];

  return (
    <div className="flex flex-col xl:flex-row min-h-[calc(100vh-56px)]">
      {/* Center Visual Stage */}
      <main className="flex-1 min-w-0 p-4 lg:p-6 flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-3">
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => onSelectBlueprint(null)}
              className="inline-flex items-center gap-1.5 font-mono text-[11.5px] text-[#525954] hover:text-[#1F2421] cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Blueprints</span>
            </button>
            <h1 className="font-display text-[24px] lg:text-[26px] font-bold text-[#1F2421] tracking-tight">
              {blueprint.title}
            </h1>
          </div>

          {/* Architectural Invariant Badges */}
          <div className="flex flex-wrap items-center gap-2">
            {stage.invariants.map((inv) => (
              <span
                key={inv}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#1E6B43]/45 bg-[#D9EFE0]/60 font-mono text-[10.5px] font-semibold text-[#1E6B43]"
              >
                <ShieldCheck className="w-3 h-3" />
                <span>{inv}</span>
              </span>
            ))}
          </div>
        </div>

        {/* Evolving Top KPI Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
          {stage.kpis.map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-lg border-[1.5px] border-[#1F2421] bg-[#FFFFFF] px-3 py-2.5 flex flex-col justify-between"
            >
              <span className="font-mono text-[10px] font-semibold tracking-wider text-[#6B655B]">
                {kpi.label}
              </span>
              <span
                className={`mt-1 font-mono-tabular text-[17px] font-semibold leading-none ${
                  kpi.tone === 'good'
                    ? 'text-[#1E6B43]'
                    : kpi.tone === 'warn'
                    ? 'text-[#B45309]'
                    : 'text-[#1F2421]'
                }`}
              >
                {kpi.value}
              </span>
              {kpi.note && <span className="mt-1 text-[10.5px] text-[#6B655B]">{kpi.note}</span>}
            </div>
          ))}
        </div>

        {/* Blueprint Isometric Diagram */}
        <IsometricCanvas
          scene={stage.diagram}
          interactiveNodes
          interactiveHint="Click any node to inspect specs"
          selectedNodeId={selectedNode?.id ?? null}
          onNodeClick={(node) => setSelectedNode(node)}
          minHeightClass="min-h-[380px] flex-1"
        />

        {/* Logarithmic Scale Slider + Prev/Grow Controls */}
        <div className="rounded-xl border-[1.5px] border-[#1F2421] bg-[#FFFFFF] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="space-y-0.5">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#525954] block">
                Logarithmic Scale Slider · {stage.scaleLabel}
              </span>
              <span className="font-mono text-[10px] text-[#7A746A]">
                Use ← → arrow keys to step stages
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safeIdx === 0}
                onClick={() => {
                  setSelectedNode(null);
                  onSelectStage(safeIdx - 1);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border-[1.5px] border-[#1F2421] bg-[#FAF8F3] hover:bg-[#F3EFE6] disabled:opacity-40 text-[12px] font-medium cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Prev Stage</span>
              </button>
              <button
                type="button"
                disabled={safeIdx === blueprint.stages.length - 1}
                onClick={() => {
                  setSelectedNode(null);
                  onSelectStage(safeIdx + 1);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border-[1.5px] border-[#1F2421] bg-[#D9EFE0] hover:bg-[#C6E7D1] disabled:opacity-40 text-[12px] font-semibold text-[#1E6B43] cursor-pointer"
              >
                <span>
                  {safeIdx < blueprint.stages.length - 1
                    ? `Grow to ${blueprint.stages[safeIdx + 1].scaleLabel}`
                    : 'Max Scale Reached'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <input
            type="range"
            min={0}
            max={blueprint.stages.length - 1}
            step={1}
            value={safeIdx}
            onChange={(e) => {
              setSelectedNode(null);
              onSelectStage(Number(e.target.value));
            }}
            aria-label="Blueprint scale stage"
            className="w-full accent-[#1E6B43] cursor-pointer"
          />

          <div className="grid grid-cols-5 gap-1.5">
            {blueprint.stages.map((st, idx) => (
              <button
                key={st.stageNumber}
                type="button"
                onClick={() => {
                  setSelectedNode(null);
                  onSelectStage(idx);
                }}
                className={`py-1.5 px-2 rounded-md text-center font-mono text-[10.5px] border transition-colors cursor-pointer truncate ${
                  idx === safeIdx
                    ? 'border-[#1F2421] bg-[#1F2421] text-[#FAF8F3] font-semibold'
                    : 'border-[#E2DBD0] bg-[#FAF8F3] text-[#525954] hover:border-[#1F2421]'
                }`}
              >
                {st.scaleLabel}
              </button>
            ))}
          </div>
        </div>
      </main>

      {/* Right Stage Narrative Panel */}
      <aside className="w-full xl:w-[372px] shrink-0 border-t xl:border-t-0 xl:border-l border-[#E2DBD0] bg-[#FAF8F3] p-5 flex flex-col gap-5 xl:max-h-[calc(100vh-56px)] xl:sticky xl:top-14 xl:overflow-y-auto">
        {selectedNode && selectedNode.details && (
          <div className="rounded-lg border-[1.5px] border-[#2B5B84] bg-[#D8E8F8]/55 p-3.5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#2B5B84]">
                Selected Component
              </span>
              <button
                type="button"
                onClick={() => setSelectedNode(null)}
                className="font-mono text-[10.5px] text-[#525954] hover:text-[#1F2421] cursor-pointer"
              >
                Close
              </button>
            </div>
            <div className="font-display text-[16px] font-bold text-[#1F2421]">
              {selectedNode.label}
            </div>
            <p className="text-[12.5px] text-[#1F2421] leading-relaxed">{selectedNode.details.role}</p>
            {selectedNode.details.specs && (
              <div className="font-mono text-[11px] text-[#2B5B84]">{selectedNode.details.specs}</div>
            )}
            {selectedNode.details.costNote && (
              <div className="font-mono text-[10.5px] font-semibold text-[#B45309]">
                Est. {selectedNode.details.costNote}
              </div>
            )}
            {selectedNode.details.learnRef && (
              <button
                type="button"
                onClick={() =>
                  onJumpToLesson(selectedNode.details!.learnRef!.lessonId, selectedNode.details!.learnRef!.stepIndex)
                }
                className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[#1E6B43] hover:underline cursor-pointer"
              >
                <span>{selectedNode.details.learnRef.label}</span>
                <ArrowUpRight className="w-3 h-3" />
              </button>
            )}
          </div>
        )}

        <div className="space-y-2">
          <div className="font-mono text-[11px] font-semibold tracking-wider text-[#2B5B84]">
            STAGE {stage.stageNumber} OF {blueprint.stages.length} · {stage.scaleLabel}
          </div>
          <h2 className="font-display text-[20px] font-bold text-[#1F2421] leading-snug">
            {stage.title}
          </h2>
          <p className="text-[13.5px] text-[#2F3531] leading-relaxed">
            <RichText text={stage.summary} />
          </p>
        </div>

        <div className="space-y-2.5">
          <div className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#1E6B43]">
            New At This Size
          </div>
          {stage.newAtThisSize.map((item) => (
            <div
              key={item.title}
              className="rounded-lg border-[1.5px] border-[#E2DBD0] bg-[#FFFFFF] p-3 space-y-1.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="text-[13px] font-semibold text-[#1F2421]">{item.title}</div>
                {item.learnRef && (
                  <button
                    type="button"
                    onClick={() => onJumpToLesson(item.learnRef!.lessonId, item.learnRef!.stepIndex)}
                    className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded bg-[#D9EFE0] border border-[#1E6B43]/30 font-mono text-[10px] font-semibold text-[#1E6B43] hover:bg-[#C6E7D1] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>{item.learnRef.label}</span>
                    <ArrowUpRight className="w-2.5 h-2.5" />
                  </button>
                )}
              </div>
              <p className="text-[12px] text-[#525954] leading-snug">
                <RichText text={item.description} />
              </p>
            </div>
          ))}
        </div>

        <div className="rounded-lg border border-[#E2DBD0] bg-[#F3EFE6] p-3.5 space-y-2">
          <div className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#525954]">
            Not Yet (Avoid Premature Complexity)
          </div>
          <ul className="space-y-1.5 text-[12px] text-[#3C423E]">
            {stage.notYet.map((line, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="text-[#B45309] font-bold">–</span>
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}
