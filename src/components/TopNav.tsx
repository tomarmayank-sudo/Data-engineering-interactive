import { BookOpen, FileText, GitBranch, Search, Wrench } from 'lucide-react';
import { TabId, TrackFilter } from '../types/schema';

interface TopNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onOpenSearch: () => void;
  trackFilter: TrackFilter;
  onChangeTrack: (track: TrackFilter) => void;
  completedCount: number;
  totalCount: number;
}

const TABS: { id: TabId; label: string; icon: typeof BookOpen }[] = [
  { id: 'learn', label: 'Learn', icon: BookOpen },
  { id: 'practice', label: 'Practice', icon: Wrench },
  { id: 'blueprints', label: 'Blueprints', icon: GitBranch },
  { id: 'cheatsheets', label: 'Cheatsheets', icon: FileText },
];

export function TopNav({
  activeTab,
  onSelectTab,
  onOpenSearch,
  trackFilter,
  onChangeTrack,
  completedCount,
  totalCount,
}: TopNavProps) {
  return (
    <header className="sticky top-0 z-30 h-14 bg-[#FAF8F3]/95 backdrop-blur-sm border-b border-[#E2DBD0] px-4 lg:px-5 flex items-center justify-between gap-4">
      {/* Left: Custom isometric lakehouse cube logo + title */}
      <button
        type="button"
        onClick={() => onSelectTab('learn')}
        className="flex items-center gap-2.5 shrink-0 cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1E6B43] rounded-md"
        aria-label="Lakehouse to Scale home"
      >
        <svg
          width="28"
          height="28"
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className="shrink-0 transition-transform duration-150 group-hover:-translate-y-0.5"
        >
          {/* Top face */}
          <polygon points="16,4 28,10 16,16 4,10" fill="#D9EFE0" stroke="#1F2421" strokeWidth="1.6" strokeLinejoin="round" />
          {/* Left face */}
          <polygon points="4,10 16,16 16,28 4,22" fill="#D8E8F8" stroke="#1F2421" strokeWidth="1.6" strokeLinejoin="round" />
          {/* Right face */}
          <polygon points="16,16 28,10 28,22 16,28" fill="#E9E1F8" stroke="#1F2421" strokeWidth="1.6" strokeLinejoin="round" />
          {/* Inner delta layer line */}
          <path d="M4 16 L16 22 L28 16" stroke="#1F2421" strokeWidth="1.1" strokeOpacity="0.45" strokeLinejoin="round" />
        </svg>
        <span className="font-display text-[15px] font-bold tracking-tight text-[#1F2421] whitespace-nowrap shrink-0">
          Lakehouse to Scale
        </span>
      </button>

      {/* Center: 4 tab buttons */}
      <nav className="flex items-center gap-1 overflow-x-auto no-scrollbar" aria-label="Primary navigation">
        {TABS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border-[1.5px] ${
                isActive
                  ? 'bg-[#D9EFE0] text-[#1E6B43] border-[#1F2421]'
                  : 'bg-transparent text-[#525954] border-transparent hover:bg-[#F3EFE6] hover:text-[#1F2421]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Right: Search, Track Filter, Progress Counter */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenSearch}
          className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border-[1.5px] border-[#E2DBD0] hover:border-[#1F2421] bg-[#FFFFFF] text-[12px] text-[#525954] hover:text-[#1F2421] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          aria-label="Search curriculum"
        >
          <Search className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Search</span>
          <kbd className="hidden md:inline font-mono text-[10px] px-1 py-0.5 rounded bg-[#F3EFE6] text-[#525954] border border-[#E2DBD0]">
            ⌘K
          </kbd>
        </button>

        <select
          aria-label="Filter by Databricks track"
          value={trackFilter}
          onChange={(e) => onChangeTrack(e.target.value as TrackFilter)}
          className="hidden md:block px-2.5 py-1.5 rounded-lg border-[1.5px] border-[#E2DBD0] hover:border-[#1F2421] bg-[#FFFFFF] text-[12px] font-medium text-[#1F2421] focus:outline-none focus:border-[#1F2421] cursor-pointer"
        >
          <option value="all">All DE</option>
          <option value="associate">Associate</option>
          <option value="pro">Databricks Pro</option>
        </select>

        <div
          className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#F3EFE6] border border-[#E2DBD0] font-mono-tabular text-[11px] font-medium text-[#1F2421] whitespace-nowrap shrink-0"
          title="Completed interactive steps and drills saved in browser"
        >
          <span className="text-[#1E6B43] font-semibold">{completedCount}</span>
          <span className="text-[#8B8579]">/</span>
          <span>{totalCount}</span>
        </div>
      </div>
    </header>
  );
}
