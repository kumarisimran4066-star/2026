import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Feather } from 'lucide-react';
import { useRecap } from '../context/RecapContext';

export const LessonsSection: React.FC = () => {
  const { state, viewMode, updateLesson } = useRecap();
  const [activeId, setActiveId] = useState(state.lessons[0]?.id || 'les-1');

  const activeIndex = state.lessons.findIndex((l) => l.id === activeId);
  const activeLesson = state.lessons[activeIndex >= 0 ? activeIndex : 0];
  const answeredCount = state.lessons.filter((l) => l.answer.trim().length > 0).length;

  return (
    <section id="lessons" className="relative py-24 sm:py-32 px-5 sm:px-8">
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.7 }}
          className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14"
        >
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.18em] text-terracotta mb-3">
              <span className="w-6 h-px bg-terracotta" />
              Chapter 03 — Lessons of the Year
            </span>
            <h2 className="font-serif text-4xl sm:text-5xl lg:text-[3.4rem] leading-[1.08] tracking-[-0.02em] text-ink">
              Every year leaves us a little{' '}
              <span className="italic text-terracotta font-light">wiser</span>.
            </h2>
            <p className="text-ink-soft mt-4 text-base sm:text-lg leading-relaxed">
              Slow down with seven journal prompts and leave honest footprints for the
              person you are becoming.
            </p>
          </div>

          <div className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full border border-border bg-paper shadow-card self-start md:self-auto">
            <Feather className="w-4 h-4 text-terracotta" />
            <span className="text-sm font-medium text-ink">
              {answeredCount} / {state.lessons.length} reflections written
            </span>
          </div>
        </motion.div>

        {/* Premium Digital Journal Spread */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.7 }}
          className="rounded-[32px] border border-border bg-paper shadow-editorial overflow-hidden grid grid-cols-1 lg:grid-cols-12"
        >
          {/* Left index column */}
          <div className="lg:col-span-5 bg-cream/75 border-b lg:border-b-0 lg:border-r border-border p-5 sm:p-7 space-y-2">
            <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-ink-faint px-3 mb-3">
              Journal Prompts
            </p>
            {state.lessons.map((lesson, idx) => {
              const isSelected = activeLesson?.id === lesson.id;
              const isFilled = lesson.answer.trim().length > 0;
              return (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => setActiveId(lesson.id)}
                  className={`w-full text-left px-4 py-3.5 rounded-2xl transition-all flex items-start gap-3.5 ${
                    isSelected
                      ? 'bg-paper border border-border shadow-card'
                      : 'border border-transparent hover:bg-muted/55'
                  }`}
                >
                  <span
                    className={`mt-0.5 w-6 h-6 rounded-full text-[11px] font-mono flex items-center justify-center shrink-0 transition-colors ${
                      isFilled
                        ? 'bg-terracotta text-white'
                        : isSelected
                          ? 'bg-terracotta-soft text-terracotta'
                          : 'bg-muted text-ink-faint'
                    }`}
                  >
                    {isFilled ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={`font-serif text-[16px] leading-snug ${
                        isSelected ? 'text-ink font-medium' : 'text-ink-soft'
                      }`}
                    >
                      {lesson.prompt}
                    </p>
                    {isFilled && (
                      <p className="text-xs text-ink-faint truncate mt-1">
                        {lesson.answer}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right lined journal page */}
          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between bg-paper relative">
            <AnimatePresence mode="wait">
              {activeLesson && (
                <motion.div
                  key={activeLesson.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.28 }}
                  className="flex-1 flex flex-col"
                >
                  <div className="flex items-center justify-between gap-4 pb-5 border-b border-border/70">
                    <span className="text-xs font-mono uppercase tracking-[0.16em] text-terracotta">
                      Reflection {String(activeIndex + 1).padStart(2, '0')} of 07
                    </span>
                    {activeLesson.answer.trim() && (
                      <span className="text-[11px] font-mono text-sage flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> Saved
                      </span>
                    )}
                  </div>

                  <h3 className="font-serif text-2xl sm:text-3xl text-ink mt-6 leading-snug">
                    {activeLesson.prompt}
                  </h3>
                  <p className="text-sm text-ink-faint italic mt-2 mb-6">
                    {activeLesson.hint}
                  </p>

                  {viewMode === 'edit' ? (
                    <textarea
                      value={activeLesson.answer}
                      onChange={(e) => updateLesson(activeLesson.id, e.target.value)}
                      placeholder="Take a quiet breath and write whatever comes to mind..."
                      rows={8}
                      className="letter-lined w-full flex-1 bg-transparent font-serif text-[17px] leading-[32px] text-ink placeholder:text-ink-faint/60 focus:outline-none resize-none pt-1"
                    />
                  ) : (
                    <div className="letter-lined flex-1 min-h-[240px] pt-1 font-serif text-[17px] leading-[32px] text-ink whitespace-pre-wrap">
                      {activeLesson.answer.trim() ? (
                        activeLesson.answer
                      ) : (
                        <span className="italic text-ink-faint">
                          Left quietly blank for now.
                        </span>
                      )}
                    </div>
                  )}

                  {/* Quick next/prev navigation */}
                  <div className="flex items-center justify-between pt-6 mt-6 border-t border-border/70">
                    <button
                      type="button"
                      disabled={activeIndex === 0}
                      onClick={() => setActiveId(state.lessons[activeIndex - 1].id)}
                      className="text-xs sm:text-sm font-medium text-ink-soft hover:text-terracotta disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                    >
                      ← Previous prompt
                    </button>
                    <button
                      type="button"
                      disabled={activeIndex === state.lessons.length - 1}
                      onClick={() => setActiveId(state.lessons[activeIndex + 1].id)}
                      className="text-xs sm:text-sm font-medium text-terracotta hover:text-terracotta-dark disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                    >
                      Next prompt →
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
