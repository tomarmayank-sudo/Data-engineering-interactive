import { ArrowLeft, ArrowRight, ArrowUpRight, BookOpen } from 'lucide-react';
import { CHEATSHEETS } from '../data';
import { Cheatsheet, SemanticTone } from '../types/schema';
import { CodeBlock } from './CodeBlock';
import { RichText } from './RichText';

interface CheatsheetsViewProps {
  selectedCheatsheetId: string | null;
  onSelectCheatsheet: (id: string | null) => void;
  onJumpToLesson: (lessonId: string, stepIndex: number) => void;
}

const CARD_TONE_CLASS: Record<SemanticTone, string> = {
  sage: 'bg-[#D9EFE0]/45 border-[#1E6B43]/45',
  sky: 'bg-[#D8E8F8]/45 border-[#2B5B84]/45',
  amber: 'bg-[#FBE8C8]/45 border-[#B45309]/45',
  coral: 'bg-[#F9D6D5]/45 border-[#B91C1C]/45',
  lavender: 'bg-[#E9E1F8]/45 border-[#5B3A9B]/45',
  neutral: 'bg-[#FFFFFF] border-[#E2DBD0]',
};

export function CheatsheetsView({
  selectedCheatsheetId,
  onSelectCheatsheet,
  onJumpToLesson,
}: CheatsheetsViewProps) {
  const sheet: Cheatsheet | undefined = selectedCheatsheetId
    ? CHEATSHEETS.find((c) => c.id === selectedCheatsheetId)
    : undefined;

  if (!sheet) {
    const courseSheets = CHEATSHEETS.filter((c) => c.group === 'course');
    const moduleSheets = CHEATSHEETS.filter((c) => c.group === 'module');

    return (
      <div className="max-w-6xl mx-auto px-5 py-8 lg:py-10 space-y-10">
        <div className="space-y-1.5 pb-6 border-b border-[#E2DBD0]">
          <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5B3A9B]">
            Quick Reference
          </div>
          <h1 className="font-display text-[32px] font-bold tracking-tight text-[#1F2421] leading-tight">
            The course on a page
          </h1>
          <p className="text-[14.5px] text-[#525954] max-w-2xl">
            Exact Databricks defaults, side-by-side trade-off tables, and clickable deep-links that jump right to the animated step in Learn.
          </p>
        </div>

        {/* Across the Course */}
        <section className="space-y-4">
          <h2 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#525954]">
            Across the Course
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            {courseSheets.map((cs) => (
              <button
                key={cs.id}
                type="button"
                onClick={() => onSelectCheatsheet(cs.id)}
                className={`group text-left p-5 rounded-xl border-[1.5px] transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                  cs.isFull
                    ? 'border-[#1F2421] bg-[#FFFFFF] hover:bg-[#E9E1F8]/40 hover:-translate-y-0.5'
                    : 'border-[#E2DBD0] bg-[#FAF8F3] hover:bg-[#F3EFE6]'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between font-mono text-[10.5px]">
                    <span className="text-[#5B3A9B] font-semibold">Reference Matrix</span>
                    <span className={cs.isFull ? 'text-[#1E6B43] font-semibold' : 'text-[#8B8579]'}>
                      {cs.isFull ? 'Complete' : 'Preview'}
                    </span>
                  </div>
                  <h3 className="font-display text-[19px] font-bold text-[#1F2421]">{cs.title}</h3>
                  <p className="text-[13px] text-[#525954] leading-relaxed">{cs.subtitle}</p>
                </div>
                <div className="font-mono text-[11px] text-[#1F2421] font-medium">
                  Open reference →
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* 10 Module Cheatsheets */}
        <section className="space-y-4">
          <h2 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#525954]">
            By Module (01–10)
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {moduleSheets.map((cs) => (
              <button
                key={cs.id}
                type="button"
                onClick={() => onSelectCheatsheet(cs.id)}
                className={`text-left p-4 rounded-xl border-[1.5px] transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                  cs.isFull
                    ? 'border-[#1F2421] bg-[#FFFFFF] hover:bg-[#D9EFE0]/45'
                    : 'border-[#E2DBD0] bg-[#FAF8F3] hover:bg-[#F3EFE6]'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between font-mono text-[10.5px] text-[#525954]">
                    <span className="font-semibold">{cs.moduleNumber}</span>
                    {cs.isFull && <span className="text-[#1E6B43] font-semibold">Full</span>}
                  </div>
                  <div className="font-display text-[14.5px] font-bold text-[#1F2421] leading-snug">
                    {cs.title}
                  </div>
                  <p className="text-[11.5px] text-[#525954] leading-snug">{cs.subtitle}</p>
                </div>
              </button>
            ))}
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-5 py-8 space-y-7">
      <div className="space-y-2">
        <button
          type="button"
          onClick={() => onSelectCheatsheet(null)}
          className="inline-flex items-center gap-1.5 font-mono text-[12px] text-[#525954] hover:text-[#1F2421] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>All Cheatsheets</span>
        </button>
        <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5B3A9B]">
          {sheet.group === 'course' ? 'Cross-Course Reference' : `Module ${sheet.moduleNumber} Summary`}
        </div>
        <h1 className="font-display text-[30px] font-bold tracking-tight text-[#1F2421]">
          {sheet.title}
        </h1>
        <p className="text-[14.5px] text-[#525954] max-w-2xl leading-relaxed">{sheet.subtitle}</p>
      </div>

      {/* Horizontal progression strip */}
      {sheet.progression && (
        <div className="flex flex-wrap items-center gap-2 p-3.5 rounded-xl border-[1.5px] border-[#1F2421] bg-[#FFFFFF]">
          {sheet.progression.map((step, i) => (
            <div key={step} className="inline-flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-md bg-[#F3EFE6] border border-[#E2DBD0] font-mono text-[11.5px] font-semibold text-[#1F2421]">
                {step}
              </span>
              {i < sheet.progression!.length - 1 && (
                <ArrowRight className="w-3.5 h-3.5 text-[#8B8579]" />
              )}
            </div>
          ))}
        </div>
      )}

      {/* Numbers to Remember */}
      {sheet.numbersToRemember && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {sheet.numbersToRemember.map((n) => (
            <div
              key={n.label}
              className="rounded-xl border-[1.5px] border-[#1F2421] bg-[#FFFFFF] p-4 flex flex-col justify-between gap-2.5"
            >
              <div className="space-y-1">
                <div className="font-mono text-[10.5px] text-[#525954]">{n.label}</div>
                <div className="font-mono-tabular text-[22px] font-bold text-[#1E6B43] leading-tight">
                  {n.value}
                </div>
                <p className="text-[12.5px] text-[#3C423E] leading-snug">{n.note}</p>
              </div>
              {n.deepLink && (
                <button
                  type="button"
                  onClick={() => onJumpToLesson(n.deepLink!.lessonId, n.deepLink!.stepIndex)}
                  className="self-start inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#D9EFE0] border border-[#1E6B43]/30 font-mono text-[10.5px] font-semibold text-[#1E6B43] hover:bg-[#C6E7D1] cursor-pointer"
                >
                  <span>See it: {n.deepLink.label}</span>
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Side-by-side comparison tables */}
      {sheet.tables && (
        <div className="space-y-5">
          {sheet.tables.map((tbl) => (
            <div
              key={tbl.title}
              className="rounded-xl border-[1.5px] border-[#1F2421] bg-[#FFFFFF] overflow-hidden"
            >
              <div className="px-4 py-3 bg-[#F3EFE6] border-b border-[#E2DBD0] flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-[17px] font-bold text-[#1F2421]">{tbl.title}</h2>
                  {tbl.subtitle && <p className="text-[12px] text-[#525954]">{tbl.subtitle}</p>}
                </div>
                {tbl.deepLink && (
                  <button
                    type="button"
                    onClick={() => onJumpToLesson(tbl.deepLink!.lessonId, tbl.deepLink!.stepIndex)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#D9EFE0] border border-[#1E6B43]/35 font-mono text-[10.5px] font-semibold text-[#1E6B43] hover:bg-[#C6E7D1] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>{tbl.deepLink.label}</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </button>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#E2DBD0] bg-[#FAF8F3]">
                      {tbl.columns.map((col) => (
                        <th
                          key={col}
                          className="px-4 py-2.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#525954]"
                        >
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EAE4D8] text-[13px]">
                    {tbl.rows.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-[#FAF8F3]">
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className={`px-4 py-2.5 ${cIdx === 0 ? 'font-semibold text-[#1F2421]' : 'text-[#2F3531]'}`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Concept Cards with Deep Links */}
      {sheet.cards && (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sheet.cards.map((card) => (
            <div
              key={card.title}
              className={`rounded-xl border-[1.5px] p-4 flex flex-col justify-between gap-3 ${
                CARD_TONE_CLASS[card.tone ?? 'neutral']
              }`}
            >
              <div className="space-y-2">
                <h2 className="font-display text-[17px] font-bold text-[#1F2421] leading-snug">
                  {card.title}
                </h2>
                <p className="text-[12.5px] text-[#2F3531] leading-relaxed">
                  <RichText text={card.summary} />
                </p>
                {card.bullets && (
                  <ul className="space-y-1 text-[12px] text-[#2F3531]">
                    {card.bullets.map((b, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <span className="text-[#1E6B43] font-bold">·</span>
                        <span>
                          <RichText text={b} />
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                {card.code && (
                  <CodeBlock language={card.code.language} snippet={card.code.snippet} />
                )}
              </div>

              {card.deepLinks && (
                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#1F2421]/10">
                  {card.deepLinks.map((dl) => (
                    <button
                      key={`${dl.lessonId}-${dl.stepIndex}`}
                      type="button"
                      onClick={() => onJumpToLesson(dl.lessonId, dl.stepIndex)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FFFFFF] border border-[#1F2421]/30 font-mono text-[10.5px] font-semibold text-[#1E6B43] hover:bg-[#D9EFE0] cursor-pointer"
                    >
                      <span>{dl.label}</span>
                      <ArrowUpRight className="w-2.5 h-2.5" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {!sheet.isFull && (
        <div className="rounded-xl border-[1.5px] border-[#E2DBD0] bg-[#F3EFE6] p-6 space-y-3">
          <div className="inline-flex items-center gap-2 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#525954]">
            <BookOpen className="w-4 h-4" />
            <span>Preview Sheet</span>
          </div>
          <p className="text-[13.5px] text-[#3C423E]">
            Browse our four complete reference sheets with interactive deep links directly into the Learn lab steps.
          </p>
          <div className="flex flex-wrap gap-2">
            {['cs-numbers', 'cs-pick', 'cs-m02', 'cs-m03'].map((id) => {
              const target = CHEATSHEETS.find((c) => c.id === id);
              if (!target) return null;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectCheatsheet(id)}
                  className="px-3 py-1.5 rounded-lg border-[1.5px] border-[#1F2421] bg-[#FFFFFF] hover:bg-[#D9EFE0] text-[12.5px] font-semibold text-[#1F2421] cursor-pointer"
                >
                  {target.title} →
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
