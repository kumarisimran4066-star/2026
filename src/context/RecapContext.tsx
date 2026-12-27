import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import {
  YearRecapState,
  Memory,
  DiaryEntry,
  BestOfCategoryId,
  BestOfEntry,
  Letter,
  MusicTrack,
  HeroCollageItem,
} from '../types/recap';
import { INITIAL_STATE } from '../data/initialData';
import {
  loadPersistedState,
  persistState,
  resolveMediaUrl,
  deleteMediaBlob,
} from '../lib/storage';

interface RecapContextValue {
  state: YearRecapState;
  hydrated: boolean;
  viewMode: 'edit' | 'shared';
  setViewMode: (mode: 'edit' | 'shared') => void;
  completedMonthsCount: number;
  activeMonthsCount: number;
  completionPercent: number;
  // Hero
  updateHeroItem: (id: string, patch: Partial<HeroCollageItem>) => void;
  addHeroItem: (item: HeroCollageItem) => void;
  removeHeroItem: (id: string) => void;
  // Months & Memories
  toggleSkipMonth: (monthIndex: number) => void;
  addMemory: (monthIndex: number, memory: Memory) => void;
  updateMemory: (monthIndex: number, memory: Memory) => void;
  deleteMemory: (monthIndex: number, memoryId: string) => void;
  saveDiary: (monthIndex: number, diary: DiaryEntry) => void;
  deleteDiary: (monthIndex: number) => void;
  // Best Of
  addBestOfEntry: (categoryId: BestOfCategoryId, entry: BestOfEntry) => void;
  updateBestOfEntry: (categoryId: BestOfCategoryId, entry: BestOfEntry) => void;
  deleteBestOfEntry: (categoryId: BestOfCategoryId, entryId: string) => void;
  // Lessons
  updateLesson: (id: string, answer: string) => void;
  // Letters
  saveLetter: (letter: Letter) => void;
  deleteLetter: (id: string) => void;
  // Finale
  updateFinale: (patch: Partial<YearRecapState['finale']>) => void;
  // Music
  addTrack: (track: MusicTrack) => void;
  removeTrack: (id: string) => void;
  setActiveTrack: (id: string) => void;
  // Reset
  resetToDemo: () => void;
}

const RecapContext = createContext<RecapContextValue | null>(null);

async function hydrateMediaUrls(raw: YearRecapState): Promise<YearRecapState> {
  const heroCollage = await Promise.all(
    raw.heroCollage.map(async (item) =>
      item.mediaId ? { ...item, src: await resolveMediaUrl(item.mediaId, item.src) } : item
    )
  );

  const months = await Promise.all(
    raw.months.map(async (month) => {
      const memories = await Promise.all(
        month.memories.map(async (mem) => {
          const media = await Promise.all(
            mem.media.map(async (m) =>
              m.mediaId ? { ...m, src: await resolveMediaUrl(m.mediaId, m.src) } : m
            )
          );
          return { ...mem, media };
        })
      );
      return { ...month, memories };
    })
  );

  const bestOf = await Promise.all(
    raw.bestOf.map(async (cat) => {
      const entries = await Promise.all(
        cat.entries.map(async (entry) =>
          entry.mediaId
            ? { ...entry, image: await resolveMediaUrl(entry.mediaId, entry.image) }
            : entry
        )
      );
      return { ...cat, entries };
    })
  );

  const letters = await Promise.all(
    raw.letters.map(async (letter) => {
      const photos = await Promise.all(
        letter.photos.map(async (p) =>
          p.mediaId ? { ...p, src: await resolveMediaUrl(p.mediaId, p.src) } : p
        )
      );
      const voiceNotes = await Promise.all(
        letter.voiceNotes.map(async (v) =>
          v.mediaId ? { ...v, src: await resolveMediaUrl(v.mediaId, v.src) } : v
        )
      );
      return { ...letter, photos, voiceNotes };
    })
  );

  const finale = raw.finale.backgroundMediaId
    ? {
        ...raw.finale,
        backgroundImage: await resolveMediaUrl(
          raw.finale.backgroundMediaId,
          raw.finale.backgroundImage
        ),
      }
    : raw.finale;

  const tracks = await Promise.all(
    raw.tracks.map(async (t) =>
      t.mediaId ? { ...t, src: await resolveMediaUrl(t.mediaId, t.src) } : t
    )
  );

  return { ...raw, heroCollage, months, bestOf, letters, finale, tracks };
}

function stripTransientUrls(state: YearRecapState): YearRecapState {
  // Keep static /images/... URLs, blank out ephemeral blob: URLs backed by mediaId so IDB always stays clean
  const cleanSrc = (src: string, mediaId?: string) => (mediaId && src.startsWith('blob:') ? '' : src);

  return {
    ...state,
    heroCollage: state.heroCollage.map((i) => ({ ...i, src: cleanSrc(i.src, i.mediaId) })),
    months: state.months.map((m) => ({
      ...m,
      memories: m.memories.map((mem) => ({
        ...mem,
        media: mem.media.map((med) => ({ ...med, src: cleanSrc(med.src, med.mediaId) })),
      })),
    })),
    bestOf: state.bestOf.map((cat) => ({
      ...cat,
      entries: cat.entries.map((e) => ({
        ...e,
        image: e.image ? cleanSrc(e.image, e.mediaId) : e.image,
      })),
    })),
    letters: state.letters.map((l) => ({
      ...l,
      photos: l.photos.map((p) => ({ ...p, src: cleanSrc(p.src, p.mediaId) })),
      voiceNotes: l.voiceNotes.map((v) => ({ ...v, src: cleanSrc(v.src, v.mediaId) })),
    })),
    finale: {
      ...state.finale,
      backgroundImage: cleanSrc(state.finale.backgroundImage, state.finale.backgroundMediaId),
    },
    tracks: state.tracks.map((t) => ({
      ...t,
      src: t.src ? cleanSrc(t.src, t.mediaId) : t.src,
    })),
  };
}

export const RecapProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<YearRecapState>(INITIAL_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [viewMode, setViewMode] = useState<'edit' | 'shared'>('edit');
  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const saved = await loadPersistedState<YearRecapState>();
      if (saved && active) {
        const merged = await hydrateMediaUrls(saved);
        if (active) setState(merged);
      }
      if (active) setHydrated(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      persistState(stripTransientUrls(state));
    }, 350);
    return () => {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [state, hydrated]);

  const activeMonths = state.months.filter((m) => !m.skipped);
  const completedMonthsCount = activeMonths.filter(
    (m) => m.memories.length > 0 || (m.diary && m.diary.contentHtml.replace(/<[^>]*>/g, '').trim().length > 0)
  ).length;
  const activeMonthsCount = activeMonths.length || 1;
  const completionPercent = Math.min(100, Math.round((completedMonthsCount / activeMonthsCount) * 100));

  const updateHeroItem = useCallback((id: string, patch: Partial<HeroCollageItem>) => {
    setState((prev) => ({
      ...prev,
      heroCollage: prev.heroCollage.map((i) => (i.id === id ? { ...i, ...patch } : i)),
    }));
  }, []);

  const addHeroItem = useCallback((item: HeroCollageItem) => {
    setState((prev) => ({
      ...prev,
      heroCollage: [...prev.heroCollage, item],
    }));
  }, []);

  const removeHeroItem = useCallback((id: string) => {
    setState((prev) => {
      const target = prev.heroCollage.find((i) => i.id === id);
      if (target?.mediaId) deleteMediaBlob(target.mediaId).catch(() => {});
      return {
        ...prev,
        heroCollage: prev.heroCollage.filter((i) => i.id !== id),
      };
    });
  }, []);

  const toggleSkipMonth = useCallback((monthIndex: number) => {
    setState((prev) => ({
      ...prev,
      months: prev.months.map((m) =>
        m.index === monthIndex ? { ...m, skipped: !m.skipped } : m
      ),
    }));
  }, []);

  const addMemory = useCallback((monthIndex: number, memory: Memory) => {
    setState((prev) => ({
      ...prev,
      months: prev.months.map((m) =>
        m.index === monthIndex
          ? { ...m, skipped: false, memories: [...m.memories, memory] }
          : m
      ),
    }));
  }, []);

  const updateMemory = useCallback((monthIndex: number, memory: Memory) => {
    setState((prev) => ({
      ...prev,
      months: prev.months.map((m) =>
        m.index === monthIndex
          ? {
              ...m,
              memories: m.memories.map((old) => (old.id === memory.id ? memory : old)),
            }
          : m
      ),
    }));
  }, []);

  const deleteMemory = useCallback((monthIndex: number, memoryId: string) => {
    setState((prev) => {
      const month = prev.months.find((m) => m.index === monthIndex);
      const target = month?.memories.find((mem) => mem.id === memoryId);
      target?.media.forEach((med) => {
        if (med.mediaId) deleteMediaBlob(med.mediaId).catch(() => {});
      });
      return {
        ...prev,
        months: prev.months.map((m) =>
          m.index === monthIndex
            ? { ...m, memories: m.memories.filter((mem) => mem.id !== memoryId) }
            : m
        ),
      };
    });
  }, []);

  const saveDiary = useCallback((monthIndex: number, diary: DiaryEntry) => {
    setState((prev) => ({
      ...prev,
      months: prev.months.map((m) =>
        m.index === monthIndex ? { ...m, skipped: false, diary } : m
      ),
    }));
  }, []);

  const deleteDiary = useCallback((monthIndex: number) => {
    setState((prev) => ({
      ...prev,
      months: prev.months.map((m) =>
        m.index === monthIndex ? { ...m, diary: undefined } : m
      ),
    }));
  }, []);

  const addBestOfEntry = useCallback((categoryId: BestOfCategoryId, entry: BestOfEntry) => {
    setState((prev) => ({
      ...prev,
      bestOf: prev.bestOf.map((cat) =>
        cat.id === categoryId ? { ...cat, entries: [...cat.entries, entry] } : cat
      ),
    }));
  }, []);

  const updateBestOfEntry = useCallback((categoryId: BestOfCategoryId, entry: BestOfEntry) => {
    setState((prev) => ({
      ...prev,
      bestOf: prev.bestOf.map((cat) =>
        cat.id === categoryId
          ? { ...cat, entries: cat.entries.map((e) => (e.id === entry.id ? entry : e)) }
          : cat
      ),
    }));
  }, []);

  const deleteBestOfEntry = useCallback((categoryId: BestOfCategoryId, entryId: string) => {
    setState((prev) => {
      const cat = prev.bestOf.find((c) => c.id === categoryId);
      const target = cat?.entries.find((e) => e.id === entryId);
      if (target?.mediaId) deleteMediaBlob(target.mediaId).catch(() => {});
      return {
        ...prev,
        bestOf: prev.bestOf.map((c) =>
          c.id === categoryId
            ? { ...c, entries: c.entries.filter((e) => e.id !== entryId) }
            : c
        ),
      };
    });
  }, []);

  const updateLesson = useCallback((id: string, answer: string) => {
    setState((prev) => ({
      ...prev,
      lessons: prev.lessons.map((l) =>
        l.id === id ? { ...l, answer, updatedAt: Date.now() } : l
      ),
    }));
  }, []);

  const saveLetter = useCallback((letter: Letter) => {
    setState((prev) => {
      const exists = prev.letters.some((l) => l.id === letter.id);
      return {
        ...prev,
        letters: exists
          ? prev.letters.map((l) => (l.id === letter.id ? letter : l))
          : [...prev.letters, letter],
      };
    });
  }, []);

  const deleteLetter = useCallback((id: string) => {
    setState((prev) => {
      const target = prev.letters.find((l) => l.id === id);
      target?.photos.forEach((p) => {
        if (p.mediaId) deleteMediaBlob(p.mediaId).catch(() => {});
      });
      target?.voiceNotes.forEach((v) => {
        if (v.mediaId) deleteMediaBlob(v.mediaId).catch(() => {});
      });
      return {
        ...prev,
        letters: prev.letters.filter((l) => l.id !== id),
      };
    });
  }, []);

  const updateFinale = useCallback((patch: Partial<YearRecapState['finale']>) => {
    setState((prev) => ({
      ...prev,
      finale: { ...prev.finale, ...patch },
    }));
  }, []);

  const addTrack = useCallback((track: MusicTrack) => {
    setState((prev) => ({
      ...prev,
      tracks: [...prev.tracks, track],
      activeTrackId: track.id,
    }));
  }, []);

  const removeTrack = useCallback((id: string) => {
    setState((prev) => {
      const target = prev.tracks.find((t) => t.id === id);
      if (target?.mediaId) deleteMediaBlob(target.mediaId).catch(() => {});
      const remaining = prev.tracks.filter((t) => t.id !== id);
      return {
        ...prev,
        tracks: remaining,
        activeTrackId:
          prev.activeTrackId === id ? remaining[0]?.id : prev.activeTrackId,
      };
    });
  }, []);

  const setActiveTrack = useCallback((id: string) => {
    setState((prev) => ({ ...prev, activeTrackId: id }));
  }, []);

  const resetToDemo = useCallback(() => {
    setState(INITIAL_STATE);
    persistState(INITIAL_STATE);
  }, []);

  return (
    <RecapContext.Provider
      value={{
        state,
        hydrated,
        viewMode,
        setViewMode,
        completedMonthsCount,
        activeMonthsCount,
        completionPercent,
        updateHeroItem,
        addHeroItem,
        removeHeroItem,
        toggleSkipMonth,
        addMemory,
        updateMemory,
        deleteMemory,
        saveDiary,
        deleteDiary,
        addBestOfEntry,
        updateBestOfEntry,
        deleteBestOfEntry,
        updateLesson,
        saveLetter,
        deleteLetter,
        updateFinale,
        addTrack,
        removeTrack,
        setActiveTrack,
        resetToDemo,
      }}
    >
      {children}
    </RecapContext.Provider>
  );
};

export function useRecap() {
  const ctx = useContext(RecapContext);
  if (!ctx) throw new Error('useRecap must be used within RecapProvider');
  return ctx;
}
