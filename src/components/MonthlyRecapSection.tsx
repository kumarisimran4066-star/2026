import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Pencil,
  Trash2,
  Lock,
  Globe,
  Calendar,
  BookOpen,
  SkipForward,
  RotateCcw,
  Image as ImageIcon,
  Play,
  X,
} from 'lucide-react';
import { useRecap } from '../context/RecapContext';
import { MediaItem, Memory, MonthData } from '../types/recap';
import { MemoryModal } from './MemoryModal';
import { DiaryModal } from './DiaryModal';

export const MonthlyRecapSection: React.FC = () => {
  const {
    state,
    viewMode,
    completedMonthsCount,
    activeMonthsCount,
    completionPercent,
    toggleSkipMonth,
    addMemory,
    updateMemory,
    deleteMemory,
    saveDiary,
    deleteDiary,
  } = useRecap();

  const [activeMonth, setActiveMonth] = useState(0);
  const [memoryModal, setMemoryModal] = useState<{
    open: boolean;
    monthIndex: number;
    editing: Memory | null;
  }>({ open: false, monthIndex: 0, editing: null });

  const [diaryModal, setDiaryModal] = useState<{
    open: boolean;
    monthIndex: number;
  }>({ open: false, monthIndex: 0 });

  const [lightbox, setLightbox] = useState<MediaItem | null>(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]) {
          const idx = Number((visible[0].target as HTMLElement).dataset.monthIndex);
          if (!Number.isNaN(idx)) setActiveMonth(idx);
        }
      },
      { rootMargin: '-28% 0px -45% 0px', threshold: [0.1, 0.35, 0.6] }
    );

    const sections = document.querySelectorAll('[data-month-index]');
    sections.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [viewMode]);

  const scrollToMonth = (index: number) => {
    setActiveMonth(index);
    const el = document.getElementById(`month-${index}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const currentMemoryMonth = state.months[memoryModal.monthIndex];
  const currentDiaryMonth = state.months[diaryModal.monthIndex];

  const monthsToShow = viewMode === 'shared'
    ? state.months.filter((m) => !m.skipped)
    : state.months;

  return (
    <section id="months" className="relative py-24 sm:py-32 px-5 sm:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Section header */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.7 }}
          className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-12"
        >
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.18em] text-terracotta mb-3">
              <span className="w-6 h-px bg-terracotta" />
              Chapter 01 — Monthly Recap
            </span>
            <h2 className="font-serif text-4xl sm:text-5xl lg:text-[3.4rem] leading-[1.08] tracking-[-0.02em] text-ink">
              Twelve months, folded into{' '}
              <span className="italic text-terracotta font-light">one story</span>.
            </h2>
            <p className="text-ink-soft mt-4 text-base sm:text-lg leading-relaxed">
              Move from January to December. Upload photos and videos, tuck private
              or shared diary notes beside each chapter, or gently skip any quiet month.
            </p>
          </div>

          {/* Animated year progress card */}
          <div className="rounded-3xl border border-border bg-paper p-5 sm:p-6 shadow-card min-w-[260px] lg:min-w-[300px]">
            <div className="flex items-baseline justify-between mb-2">
              <span className="text-xs font-mono uppercase tracking-[0.14em] text-ink-faint">
                Year Progress
              </span>
              <span className="font-serif text-2xl text-ink">
                {completionPercent}%
              </span>
            </div>
            <div className="h-2 rounded-full bg-muted overflow-hidden">
              <motion.div
                className="h-full rounded-full bg-terracotta"
                initial={{ width: 0 }}
                animate={{ width: `${completionPercent}%` }}
                transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
              />
            </div>
            <p className="text-xs text-ink-soft mt-2.5">
              <span className="font-medium text-ink">{completedMonthsCount}</span> of{' '}
              <span className="font-medium text-ink">{activeMonthsCount}</span> active
              months captured
              {state.months.some((m) => m.skipped) && (
                <span className="text-ink-faint">
                  {' '}
                  · {state.months.filter((m) => m.skipped).length} skipped
                </span>
              )}
            </p>
          </div>
        </motion.div>

        {/* Horizontal timeline navigation */}
        <div className="sticky top-[62px] z-30 -mx-2 px-2 py-2.5 mb-10 bg-cream/95 backdrop-blur-md border-y border-border/70">
          <div className="flex items-center justify-start xl:justify-center gap-1 overflow-x-auto no-scrollbar">
            {state.months.map((month) => {
              const hasContent =
                month.memories.length > 0 ||
                Boolean(month.diary && month.diary.contentHtml.replace(/<[^>]*>/g, '').trim());
              const isActive = activeMonth === month.index;
              return (
                <button
                  key={month.index}
                  type="button"
                  onClick={() => scrollToMonth(month.index)}
                  className={`relative shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs sm:text-[13px] font-medium transition-all ${
                    isActive
                      ? 'text-white'
                      : month.skipped
                        ? 'text-ink-faint line-through hover:text-ink-soft'
                        : 'text-ink-soft hover:text-ink hover:bg-muted/70'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="active-month-pill"
                      transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-terracotta shadow-card"
                    />
                  )}
                  <span className="relative z-10 font-mono text-[11px] opacity-80">
                    {String(month.index + 1).padStart(2, '0')}
                  </span>
                  <span className="relative z-10">{month.shortName}</span>
                  {hasContent && !month.skipped && (
                    <span
                      className={`relative z-10 w-1.5 h-1.5 rounded-full ${
                        isActive ? 'bg-cream' : 'bg-terracotta'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* 12 Monthly cards */}
        <div className="space-y-10 sm:space-y-14">
          {monthsToShow.map((month) => (
            <MonthCard
              key={month.index}
              month={month}
              viewMode={viewMode}
              onAddMemory={() =>
                setMemoryModal({ open: true, monthIndex: month.index, editing: null })
              }
              onEditMemory={(mem) =>
                setMemoryModal({ open: true, monthIndex: month.index, editing: mem })
              }
              onDeleteMemory={(id) => deleteMemory(month.index, id)}
              onOpenDiary={() =>
                setDiaryModal({ open: true, monthIndex: month.index })
              }
              onToggleSkip={() => toggleSkipMonth(month.index)}
              onOpenLightbox={setLightbox}
            />
          ))}
        </div>
      </div>

      {/* Memory Modal */}
      {currentMemoryMonth && (
        <MemoryModal
          open={memoryModal.open}
          monthIndex={memoryModal.monthIndex}
          monthName={currentMemoryMonth.name}
          initial={memoryModal.editing}
          onClose={() => setMemoryModal((prev) => ({ ...prev, open: false }))}
          onSave={(mem) => {
            if (memoryModal.editing) {
              updateMemory(memoryModal.monthIndex, mem);
            } else {
              addMemory(memoryModal.monthIndex, mem);
            }
          }}
        />
      )}

      {/* Diary Modal */}
      {currentDiaryMonth && (
        <DiaryModal
          open={diaryModal.open}
          monthIndex={diaryModal.monthIndex}
          monthName={currentDiaryMonth.name}
          initial={currentDiaryMonth.diary}
          onClose={() => setDiaryModal((prev) => ({ ...prev, open: false }))}
          onSave={(diary) => saveDiary(diaryModal.monthIndex, diary)}
          onDelete={() => deleteDiary(diaryModal.monthIndex)}
        />
      )}

      {/* Lightbox */}
      <AnimatePresence>
        {lightbox && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightbox(null)}
            className="fixed inset-0 z-50 bg-ink/85 backdrop-blur-md flex items-center justify-center p-5"
          >
            <button
              type="button"
              onClick={() => setLightbox(null)}
              className="absolute top-6 right-6 w-11 h-11 rounded-full bg-cream/15 hover:bg-cream/25 text-cream flex items-center justify-center transition-colors"
              aria-label="Close preview"
            >
              <X className="w-5 h-5" />
            </button>
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-4xl w-full flex flex-col items-center gap-4"
            >
              {lightbox.type === 'video' ? (
                <video
                  src={lightbox.src}
                  controls
                  autoPlay
                  className="max-h-[75vh] w-auto rounded-2xl shadow-lift"
                />
              ) : (
                <img
                  src={lightbox.src}
                  alt={lightbox.caption}
                  className="max-h-[75vh] w-auto rounded-2xl object-contain shadow-lift"
                />
              )}
              {lightbox.caption && (
                <p className="text-cream/90 text-sm sm:text-base font-serif italic text-center max-w-2xl">
                  “{lightbox.caption}”
                </p>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};

interface MonthCardProps {
  month: MonthData;
  viewMode: 'edit' | 'shared';
  onAddMemory: () => void;
  onEditMemory: (mem: Memory) => void;
  onDeleteMemory: (id: string) => void;
  onOpenDiary: () => void;
  onToggleSkip: () => void;
  onOpenLightbox: (item: MediaItem) => void;
}

const MonthCard: React.FC<MonthCardProps> = ({
  month,
  viewMode,
  onAddMemory,
  onEditMemory,
  onDeleteMemory,
  onOpenDiary,
  onToggleSkip,
  onOpenLightbox,
}) => {
  const showDiary =
    month.diary &&
    (viewMode === 'edit' || month.diary.visibility === 'shared');

  return (
    <motion.article
      id={`month-${month.index}`}
      data-month-index={month.index}
      initial={{ opacity: 0, y: 34 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 'some' }}
      transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
      className={`scroll-mt-36 rounded-[30px] border transition-all duration-300 overflow-hidden ${
        month.skipped
          ? 'border-dashed border-border bg-muted/35 opacity-80'
          : 'border-border bg-paper/90 shadow-editorial'
      }`}
    >
      {/* Month header bar */}
      <div className="px-6 sm:px-9 pt-7 pb-5 border-b border-border/70 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-terracotta-soft border border-sand/60 flex flex-col items-center justify-center shrink-0">
            <span className="font-mono text-[10px] tracking-[0.12em] text-terracotta">
              2026
            </span>
            <span className="font-serif text-lg leading-none text-ink font-medium">
              {String(month.index + 1).padStart(2, '0')}
            </span>
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h3 className="font-serif text-3xl sm:text-[2.15rem] leading-tight text-ink">
                {month.name}
              </h3>
              <span className="px-2.5 py-0.5 rounded-full bg-muted text-[11px] font-mono uppercase tracking-[0.1em] text-ink-soft">
                {month.season}
              </span>
              {month.skipped && (
                <span className="px-2.5 py-0.5 rounded-full bg-sand/50 text-[11px] font-medium text-ink-soft">
                  Skipped
                </span>
              )}
            </div>
            <p className="text-sm text-ink-soft mt-1">{month.prompt}</p>
          </div>
        </div>

        {/* Actions */}
        {viewMode === 'edit' && (
          <div className="flex flex-wrap items-center gap-2">
            {!month.skipped && (
              <>
                <button
                  type="button"
                  onClick={onAddMemory}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-terracotta text-white text-xs sm:text-sm font-medium hover:bg-terracotta-dark shadow-card transition-all"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Memory
                </button>
                <button
                  type="button"
                  onClick={onOpenDiary}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-border bg-cream text-xs sm:text-sm font-medium text-ink hover:border-terracotta/50 hover:bg-terracotta-soft/40 transition-colors"
                >
                  <span>Write My Monthly Diary ✍️</span>
                </button>
              </>
            )}
            {month.memories.length === 0 && !month.diary && (
              <button
                type="button"
                onClick={onToggleSkip}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-border/90 bg-paper text-xs font-medium text-ink-soft hover:text-ink transition-colors"
              >
                {month.skipped ? (
                  <>
                    <RotateCcw className="w-3.5 h-3.5" />
                    Restore Month
                  </>
                ) : (
                  <>
                    <SkipForward className="w-3.5 h-3.5" />
                    Skip Month
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Body */}
      {!month.skipped && (
        <div className="p-6 sm:p-9 space-y-8">
          {/* Memories */}
          {month.memories.length > 0 ? (
            <div className="space-y-8">
              {month.memories.map((mem, memIdx) => (
                <div
                  key={mem.id}
                  className={`grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start ${
                    memIdx > 0 ? 'pt-8 border-t border-border/60' : ''
                  }`}
                >
                  {/* Gallery column */}
                  <div
                    className={`${
                      mem.media.length > 0 ? 'lg:col-span-7' : 'hidden'
                    } ${memIdx % 2 === 1 ? 'lg:order-2' : ''}`}
                  >
                    <div
                      className={`grid gap-3 ${
                        mem.media.length === 1
                          ? 'grid-cols-1'
                          : mem.media.length === 2
                            ? 'grid-cols-1 sm:grid-cols-2'
                            : 'grid-cols-2 sm:grid-cols-3'
                      }`}
                    >
                      {mem.media.map((item) => (
                        <motion.figure
                          key={item.id}
                          initial={{ opacity: 0, scale: 0.96 }}
                          whileInView={{ opacity: 1, scale: 1 }}
                          viewport={{ once: true, amount: 0.2 }}
                          transition={{ duration: 0.5 }}
                          className="group space-y-2"
                        >
                          <button
                            type="button"
                            onClick={() => onOpenLightbox(item)}
                            className={`relative block w-full overflow-hidden rounded-2xl border border-border/80 bg-muted ${
                              mem.media.length === 1 ? 'aspect-[16/10]' : 'aspect-[4/3]'
                            }`}
                          >
                            {item.type === 'video' ? (
                              <>
                                <video
                                  src={item.src}
                                  className="w-full h-full object-cover"
                                  muted
                                  playsInline
                                />
                                <span className="absolute inset-0 flex items-center justify-center bg-ink/20 group-hover:bg-ink/30 transition-colors">
                                  <span className="w-11 h-11 rounded-full bg-cream/90 text-ink flex items-center justify-center shadow-card">
                                    <Play className="w-4 h-4 ml-0.5" />
                                  </span>
                                </span>
                              </>
                            ) : (
                              <img
                                src={item.src}
                                alt={item.caption || mem.title}
                                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                              />
                            )}
                          </button>
                          {item.caption && (
                            <figcaption className="text-xs text-ink-soft italic px-1 leading-relaxed">
                              {item.caption}
                            </figcaption>
                          )}
                        </motion.figure>
                      ))}
                    </div>
                  </div>

                  {/* Text column */}
                  <div
                    className={`${
                      mem.media.length > 0 ? 'lg:col-span-5' : 'lg:col-span-12'
                    } ${memIdx % 2 === 1 && mem.media.length > 0 ? 'lg:order-1' : ''} space-y-3`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      {mem.date ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-[0.12em] text-terracotta">
                          <Calendar className="w-3 h-3" />
                          {new Date(`${mem.date}T12:00:00`).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </span>
                      ) : (
                        <span className="text-xs font-mono uppercase tracking-[0.12em] text-ink-faint">
                          {month.name} Memory
                        </span>
                      )}

                      {viewMode === 'edit' && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditMemory(mem)}
                            title="Edit memory"
                            className="w-8 h-8 rounded-full text-ink-faint hover:text-ink hover:bg-muted flex items-center justify-center transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteMemory(mem.id)}
                            title="Delete memory"
                            className="w-8 h-8 rounded-full text-ink-faint hover:text-red-700 hover:bg-red-50 flex items-center justify-center transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    <h4 className="font-serif text-2xl text-ink leading-snug">
                      {mem.title}
                    </h4>
                    {mem.description && (
                      <p className="text-[15px] text-ink-soft leading-relaxed">
                        {mem.description}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-border bg-cream/60 py-10 px-6 text-center">
              <div className="w-11 h-11 rounded-full bg-muted flex items-center justify-center text-ink-faint mx-auto mb-3">
                <ImageIcon className="w-5 h-5" />
              </div>
              <p className="font-serif text-lg text-ink">
                {month.name} is still waiting for its story
              </p>
              <p className="text-sm text-ink-soft mt-1 max-w-md mx-auto">
                Add a photo, short video, or a few honest lines — or skip this month if it was simply quiet.
              </p>
              {viewMode === 'edit' && (
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={onAddMemory}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-terracotta text-white text-xs font-medium hover:bg-terracotta-dark transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add First Memory
                  </button>
                  <button
                    type="button"
                    onClick={onToggleSkip}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-border bg-paper text-xs font-medium text-ink-soft hover:text-ink transition-colors"
                  >
                    <SkipForward className="w-3.5 h-3.5" />
                    Skip {month.name}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Monthly Diary Card */}
          {showDiary && month.diary && (
            <div className="rounded-2xl border border-sand/80 bg-cream/85 p-6 sm:p-7 relative">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-border/70">
                <div className="flex items-center gap-2.5">
                  <span className="w-8 h-8 rounded-full bg-terracotta-soft text-terracotta flex items-center justify-center">
                    <BookOpen className="w-4 h-4" />
                  </span>
                  <div>
                    <p className="text-[11px] font-mono uppercase tracking-[0.14em] text-ink-faint">
                      Monthly Diary
                    </p>
                    <h5 className="font-serif text-lg text-ink leading-tight">
                      {month.diary.title}
                    </h5>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium ${
                      month.diary.visibility === 'private'
                        ? 'bg-ink text-cream'
                        : 'bg-terracotta-soft text-terracotta-dark'
                    }`}
                  >
                    {month.diary.visibility === 'private' ? (
                      <>
                        <Lock className="w-3 h-3" /> Private
                      </>
                    ) : (
                      <>
                        <Globe className="w-3 h-3" /> Shared Recap
                      </>
                    )}
                  </span>
                  {viewMode === 'edit' && (
                    <button
                      type="button"
                      onClick={onOpenDiary}
                      className="px-3 py-1 rounded-full border border-border bg-paper text-xs font-medium text-ink hover:border-terracotta/50 transition-colors"
                    >
                      Edit Diary
                    </button>
                  )}
                </div>
              </div>
              <div
                className="editorial-prose text-[15px] text-ink-soft max-w-none"
                dangerouslySetInnerHTML={{ __html: month.diary.contentHtml }}
              />
            </div>
          )}
        </div>
      )}
    </motion.article>
  );
};
