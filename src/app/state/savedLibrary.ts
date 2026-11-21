import { useCallback, useEffect, useState } from 'react';
import type { Palette, PolishOptions, SetCohesion } from '@core/index';

export interface SavedCreation {
  id: string;
  label: string;
  generatorId: string;
  seed: string;
  palette: Palette;
  params: Record<string, unknown>;
  polish: PolishOptions;
  setCount: number;
  setCohesion: SetCohesion;
  savedAt: number;
}

const STORAGE_KEY = 'blob-creator:saved-kit:v1';

function readStored(): SavedCreation[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedCreation[]) : [];
  } catch {
    return [];
  }
}

function writeStored(items: SavedCreation[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, 24)));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function useSavedLibrary() {
  const [saved, setSaved] = useState<SavedCreation[]>(() => readStored());

  useEffect(() => {
    writeStored(saved);
  }, [saved]);

  const saveCreation = useCallback(
    (entry: Omit<SavedCreation, 'id' | 'savedAt'>) => {
      const nextItem: SavedCreation = {
        ...entry,
        palette: { ...entry.palette, colors: [...entry.palette.colors] },
        params: { ...entry.params },
        polish: { ...entry.polish },
        id: `kit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        savedAt: Date.now(),
      };
      setSaved((prev) => [nextItem, ...prev].slice(0, 24));
    },
    [],
  );

  const removeCreation = useCallback((id: string) => {
    setSaved((prev) => prev.filter((item) => item.id !== id));
  }, []);

  return {
    saved,
    saveCreation,
    removeCreation,
  };
}
