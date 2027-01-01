import { ArrowRight, BookOpen, FileText, GitBranch, Search, Wrench, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BLUEPRINTS, CHEATSHEETS, CURRICULUM_MODULES, PRACTICE_DRILLS } from '../data';
import { DeepLinkTarget } from '../types/schema';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (target: DeepLinkTarget) => void;
}

interface SearchItem {
  id: string;
  kind: 'Lesson' | 'Practice' | 'Blueprint' | 'Cheatsheet';
  title: string;
  subtitle: string;
  meta: string;
  target: DeepLinkTarget;
}

export function SearchModal({ open, onClose, onNavigate }: SearchModalProps) {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const allItems = useMemo<SearchItem[]>(() => {
    const items: SearchItem[] = [];
    CURRICULUM_MODULES.forEach((mod) => {
      mod.lessons.forEach((lesson) => {
        items.push({
          id: `lesson-${lesson.id}`,
          kind: 'Lesson',
          title: lesson.title,
          subtitle: lesson.subtitle,
          meta: `${mod.number}. ${mod.shortTitle} · ${lesson.examTag}${lesson.isFull ? ' · Interactive' : ''}`,
          target: { tab: 'learn', lessonId: lesson.id, stepIndex: 0 },
        });
      });
    });
    PRACTICE_DRILLS.forEach((drill) => {
      items.push({
        id: `drill-${drill.id}`,
        kind: 'Practice',
        title: drill.title,
        subtitle: drill.topic,
        meta: `${drill.difficulty} · ${drill.duration} · ${drill.examTag}`,
        target: { tab: 'practice', drillId: drill.id },
      });
    });
    BLUEPRINTS.forEach((bp) => {
      items.push({
        id: `bp-${bp.id}`,
        kind: 'Blueprint',
        title: bp.title,
        subtitle: bp.subtitle,
        meta: `${bp.volumeRange} · ${bp.examTag}`,
        target: { tab: 'blueprints', blueprintId: bp.id, stageIndex: 0 },
      });
    });
    CHEATSHEETS.forEach((cs) => {
      items.push({
        id: `cs-${cs.id}`,
        kind: 'Cheatsheet',
        title: cs.title,
        subtitle: cs.subtitle,
        meta: cs.group === 'course' ? 'Across the course' : `Module ${cs.moduleNumber}`,
        target: { tab: 'cheatsheets', cheatsheetId: cs.id },
      });
    });
    return items;
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 12);
    return allItems
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.meta.toLowerCase().includes(q) ||
          item.kind.toLowerCase().includes(q)
      )
      .slice(0, 18);
  }, [allItems, query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIdx(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIdx((i) => Math.min(filtered.length - 1, i + 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIdx((i) => Math.max(0, i - 1));
      } else if (e.key === 'Enter' && filtered[activeIdx]) {
        e.preventDefault();
        onNavigate(filtered[activeIdx].target);
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose, filtered, activeIdx, onNavigate]);

  if (!open) return null;

  const iconFor = (kind: SearchItem['kind']) => {
    switch (kind) {
      case 'Lesson':
        return <BookOpen className="w-4 h-4 text-[#1E6B43]" />;
      case 'Practice':
        return <Wrench className="w-4 h-4 text-[#B45309]" />;
      case 'Blueprint':
        return <GitBranch className="w-4 h-4 text-[#2B5B84]" />;
      case 'Cheatsheet':
        return <FileText className="w-4 h-4 text-[#5B3A9B]" />;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1F2421]/35 backdrop-blur-[2px] flex items-start justify-center pt-[10vh] px-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Global curriculum search"
    >
      <div
        className="w-full max-w-2xl rounded-xl border-[1.5px] border-[#1F2421] bg-[#FAF8F3] shadow-[6px_6px_0px_rgba(31,36,33,0.14)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-[#E2DBD0] bg-[#FFFFFF]">
          <Search className="w-4 h-4 text-[#525954] shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Spark skew, Delta _delta_log, Auto Loader, Unity Catalog..."
            className="flex-1 bg-transparent text-[14px] text-[#1F2421] placeholder:text-[#8B8579] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded hover:bg-[#F3EFE6] text-[#525954] cursor-pointer"
            aria-label="Close search"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[58vh] overflow-y-auto divide-y divide-[#EAE4D8]">
          {filtered.length === 0 ? (
            <div className="py-10 px-6 text-center text-[13px] text-[#525954]">
              No matching lessons, incidents, blueprints, or cheatsheets for “{query}”.
            </div>
          ) : (
            filtered.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onMouseEnter={() => setActiveIdx(idx)}
                onClick={() => {
                  onNavigate(item.target);
                  onClose();
                }}
                className={`w-full px-4 py-3 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer group ${
                  idx === activeIdx ? 'bg-[#D9EFE0]/60' : 'hover:bg-[#F3EFE6]'
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="mt-0.5 shrink-0">{iconFor(item.kind)}</div>
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-semibold text-[#1F2421] truncate">{item.title}</div>
                    <div className="text-[12px] text-[#525954] truncate">{item.subtitle}</div>
                    <div className="mt-0.5 font-mono text-[10.5px] text-[#7A746A]">
                      {item.kind} · {item.meta}
                    </div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#8B8579] group-hover:text-[#1F2421] shrink-0 transition-transform group-hover:translate-x-0.5" />
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
