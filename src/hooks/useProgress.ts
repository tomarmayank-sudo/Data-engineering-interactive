import { useCallback, useEffect, useState } from 'react';
import { TrackFilter } from '../types/schema';

const STORAGE_KEY = 'lakehouse_to_scale_progress_v1';

interface ProgressState {
  /** Map of lessonId -> array of visited 0-based step indices */
  visitedSteps: Record<string, number[]>;
  /** Set of completed practice drill IDs */
  solvedDrills: string[];
  /** Selected Databricks track filter */
  trackFilter: TrackFilter;
}

const DEFAULT_STATE: ProgressState = {
  visitedSteps: {
    'm02-l3': [0],
  },
  solvedDrills: [],
  trackFilter: 'all',
};

function readInitial(): ProgressState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    return {
      visitedSteps: parsed.visitedSteps ?? DEFAULT_STATE.visitedSteps,
      solvedDrills: Array.isArray(parsed.solvedDrills) ? parsed.solvedDrills : [],
      trackFilter:
        parsed.trackFilter === 'associate' || parsed.trackFilter === 'pro'
          ? parsed.trackFilter
          : 'all',
    };
  } catch {
    return DEFAULT_STATE;
  }
}

export function useProgress() {
  const [state, setState] = useState<ProgressState>(readInitial);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in restricted sandboxes
    }
  }, [state]);

  const markStepVisited = useCallback((lessonId: string, stepIndex: number) => {
    setState((prev) => {
      const existing = prev.visitedSteps[lessonId] ?? [];
      if (existing.includes(stepIndex)) return prev;
      return {
        ...prev,
        visitedSteps: {
          ...prev.visitedSteps,
          [lessonId]: [...existing, stepIndex].sort((a, b) => a - b),
        },
      };
    });
  }, []);

  const markDrillSolved = useCallback((drillId: string) => {
    setState((prev) => {
      if (prev.solvedDrills.includes(drillId)) return prev;
      return {
        ...prev,
        solvedDrills: [...prev.solvedDrills, drillId],
      };
    });
  }, []);

  const setTrackFilter = useCallback((trackFilter: TrackFilter) => {
    setState((prev) => ({ ...prev, trackFilter }));
  }, []);

  const resetProgress = useCallback(() => {
    setState({ visitedSteps: {}, solvedDrills: [], trackFilter: 'all' });
  }, []);

  return {
    visitedSteps: state.visitedSteps,
    solvedDrills: state.solvedDrills,
    trackFilter: state.trackFilter,
    markStepVisited,
    markDrillSolved,
    setTrackFilter,
    resetProgress,
  };
}
