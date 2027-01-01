/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { BlueprintsView } from './components/BlueprintsView';
import { CheatsheetsView } from './components/CheatsheetsView';
import { LearnView } from './components/LearnView';
import { PracticeView } from './components/PracticeView';
import { SearchModal } from './components/SearchModal';
import { TopNav } from './components/TopNav';
import { BLUEPRINTS, FULL_LESSONS_LIST, FULL_LESSONS_MAP, PRACTICE_DRILLS } from './data';
import { useProgress } from './hooks/useProgress';
import { DeepLinkTarget, TabId } from './types/schema';

export default function App() {
  const { visitedSteps, solvedDrills, trackFilter, markStepVisited, markDrillSolved, setTrackFilter } =
    useProgress();

  const [activeTab, setActiveTab] = useState<TabId>('learn');
  const [lessonId, setLessonId] = useState<string>('m02-l3');
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [selectedDrillId, setSelectedDrillId] = useState<string | null>(null);
  const [selectedBlueprintId, setSelectedBlueprintId] = useState<string | null>(null);
  const [stageIndex, setStageIndex] = useState<number>(0);
  const [selectedCheatsheetId, setSelectedCheatsheetId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);

  // Mark active interactive lesson step visited (clamped safely to valid step bounds)
  useEffect(() => {
    const full = FULL_LESSONS_MAP[lessonId];
    if (activeTab === 'learn' && full) {
      const clamped = Math.max(0, Math.min(stepIndex, full.steps.length - 1));
      markStepVisited(lessonId, clamped);
    }
  }, [activeTab, lessonId, stepIndex, markStepVisited]);

  const handleJumpToLesson = useCallback((nextLessonId: string, nextStep = 0) => {
    const full = FULL_LESSONS_MAP[nextLessonId];
    const clamped = full ? Math.max(0, Math.min(nextStep, full.steps.length - 1)) : 0;
    setActiveTab('learn');
    setLessonId(nextLessonId);
    setStepIndex(clamped);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleNavigate = useCallback((target: DeepLinkTarget) => {
    setActiveTab(target.tab);
    if (target.lessonId) {
      const full = FULL_LESSONS_MAP[target.lessonId];
      const clamped = full ? Math.max(0, Math.min(target.stepIndex ?? 0, full.steps.length - 1)) : 0;
      setLessonId(target.lessonId);
      setStepIndex(clamped);
    }
    if (target.tab === 'practice') {
      setSelectedDrillId(target.drillId ?? null);
    }
    if (target.tab === 'blueprints') {
      setSelectedBlueprintId(target.blueprintId ?? null);
      setStageIndex(target.stageIndex ?? 0);
    }
    if (target.tab === 'cheatsheets') {
      setSelectedCheatsheetId(target.cheatsheetId ?? null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Global keyboard shortcuts: Cmd/Ctrl+K for search, Left/Right arrows for Learn steps & Blueprint stages
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
        return;
      }

      if (searchOpen) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }

      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const dir = e.key === 'ArrowRight' ? 1 : -1;
        if (activeTab === 'learn') {
          const full = FULL_LESSONS_MAP[lessonId];
          if (full) {
            setStepIndex((prev) => Math.max(0, Math.min(full.steps.length - 1, prev + dir)));
          }
        } else if (activeTab === 'blueprints' && selectedBlueprintId) {
          const bp = BLUEPRINTS.find((b) => b.id === selectedBlueprintId);
          if (bp && bp.isFull && bp.stages.length > 0) {
            setStageIndex((prev) => Math.max(0, Math.min(bp.stages.length - 1, prev + dir)));
          }
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, lessonId, searchOpen, selectedBlueprintId]);

  const progressTotals = useMemo(() => {
    const totalSteps = FULL_LESSONS_LIST.reduce((acc, l) => acc + l.steps.length, 0);
    const doneSteps = FULL_LESSONS_LIST.reduce(
      (acc, l) => acc + Math.min((visitedSteps[l.id] ?? []).length, l.steps.length),
      0
    );
    return {
      completed: doneSteps + solvedDrills.length,
      total: totalSteps + PRACTICE_DRILLS.filter((d) => d.isInteractive).length,
    };
  }, [visitedSteps, solvedDrills]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F3] text-[#1F2421]">
      <TopNav
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          if (tab === 'learn' && !lessonId) {
            setLessonId('m02-l3');
            setStepIndex(0);
          }
        }}
        onOpenSearch={() => setSearchOpen(true)}
        trackFilter={trackFilter}
        onChangeTrack={setTrackFilter}
        completedCount={progressTotals.completed}
        totalCount={progressTotals.total}
      />

      <div className="flex-1 flex flex-col">
        {activeTab === 'learn' && (
          <LearnView
            lessonId={lessonId}
            stepIndex={stepIndex}
            trackFilter={trackFilter}
            visitedSteps={visitedSteps}
            onSelectLesson={(nextId, nextStep = 0) => {
              setLessonId(nextId);
              setStepIndex(nextStep);
            }}
            onSelectStep={setStepIndex}
          />
        )}

        {activeTab === 'practice' && (
          <PracticeView
            selectedDrillId={selectedDrillId}
            solvedDrills={solvedDrills}
            onSelectDrill={setSelectedDrillId}
            onMarkSolved={markDrillSolved}
          />
        )}

        {activeTab === 'blueprints' && (
          <BlueprintsView
            selectedBlueprintId={selectedBlueprintId}
            stageIndex={stageIndex}
            onSelectBlueprint={(id, idx = 0) => {
              setSelectedBlueprintId(id);
              setStageIndex(idx);
            }}
            onSelectStage={setStageIndex}
            onJumpToLesson={handleJumpToLesson}
          />
        )}

        {activeTab === 'cheatsheets' && (
          <CheatsheetsView
            selectedCheatsheetId={selectedCheatsheetId}
            onSelectCheatsheet={setSelectedCheatsheetId}
            onJumpToLesson={handleJumpToLesson}
          />
        )}
      </div>

      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigate={handleNavigate}
      />
    </div>
  );
}
