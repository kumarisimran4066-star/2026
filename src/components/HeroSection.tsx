import React, { useRef } from 'react';
import { motion, type MotionStyle } from 'framer-motion';
import { ArrowRight, ArrowDown, Plus, Sparkles, Camera } from 'lucide-react';
import { useRecap } from '../context/RecapContext';
import { fileToStoredMedia, uid } from '../lib/storage';

const CARD_LAYOUT = [
  'col-span-7 row-span-6 -rotate-[1.5deg] z-10',
  'col-span-5 row-span-5 rotate-[2deg] translate-y-4 z-20',
  'col-span-6 row-span-5 -rotate-[1deg] -translate-y-2 z-20',
  'col-span-6 row-span-4 rotate-[1.8deg] translate-y-2 z-10',
];

export const HeroSection: React.FC = () => {
  const { state, viewMode, addHeroItem, updateHeroItem } = useRecap();
  const uploadRef = useRef<HTMLInputElement>(null);
  const replaceIdRef = useRef<string | null>(null);

  const visiblePhotos = state.heroCollage.slice(0, 4);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const { mediaId, url } = await fileToStoredMedia(file, 'hero');
    if (replaceIdRef.current) {
      updateHeroItem(replaceIdRef.current, { src: url, mediaId });
      replaceIdRef.current = null;
    } else {
      addHeroItem({
        id: uid('hc'),
        src: url,
        mediaId,
        caption: file.name.replace(/\.[^.]+$/, ''),
        monthTag: '2026',
      });
    }
    e.target.value = '';
  };

  const triggerReplace = (id: string) => {
    replaceIdRef.current = id;
    uploadRef.current?.click();
  };

  const totalMemories = state.months.reduce((sum, m) => sum + m.memories.length, 0);
  const totalDiaries = state.months.filter((m) => m.diary && m.diary.contentHtml.trim()).length;

  return (
    <section
      id="top"
      className="relative min-h-screen flex flex-col justify-between pt-28 sm:pt-32 pb-10 px-5 sm:px-8 overflow-x-clip"
    >
      {/* Subtle decorative warm circle */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-[-120px] w-[540px] h-[540px] rounded-full bg-sand/30 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-10 -left-32 w-[380px] h-[380px] rounded-full bg-terracotta-soft/60 blur-3xl"
      />

      <input
        ref={uploadRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="max-w-7xl mx-auto w-full my-auto grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center relative z-10">
        {/* Left editorial copy */}
        <div className="lg:col-span-6 space-y-7">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full border border-border bg-paper/80 shadow-card"
          >
            <span className="font-serif font-semibold text-sm tracking-tight text-ink">
              re:<span className="text-terracotta">2026</span>.
            </span>
            <span className="w-1 h-1 rounded-full bg-border" />
            <span className="text-xs font-medium text-ink-soft tracking-wide">
              Your Year, Your Story
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
            className="font-serif text-[clamp(2.8rem,5.4vw,5rem)] leading-[1.03] tracking-[-0.025em] text-ink font-normal"
          >
            Welcome to my{' '}
            <span className="italic text-terracotta font-light">journey</span> of
            2026
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="text-base sm:text-lg text-ink-soft leading-relaxed max-w-xl font-normal"
          >
            365 days, countless memories, people, places and little moments that
            made this year mine.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.34, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-wrap items-center gap-3.5 pt-2"
          >
            <a
              href="#months"
              className="group inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-terracotta text-white font-medium text-[15px] shadow-editorial hover:bg-terracotta-dark hover:-translate-y-0.5 transition-all duration-200"
            >
              <span>Start My Journey</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </a>

            <a
              href="#best-of"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-border bg-paper/90 text-ink font-medium text-[15px] hover:border-terracotta/50 hover:bg-terracotta-soft/40 hover:-translate-y-0.5 transition-all duration-200 shadow-card"
            >
              <Sparkles className="w-4 h-4 text-terracotta" />
              <span>Explore Memories</span>
            </a>
          </motion.div>

          {/* Minimal editorial stats strip */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.48, ease: [0.22, 1, 0.36, 1] }}
            className="pt-6 border-t border-border/80 flex flex-wrap items-center gap-x-8 gap-y-3"
          >
            <div>
              <p className="font-serif text-2xl font-medium text-ink">12</p>
              <p className="text-xs uppercase tracking-[0.12em] text-ink-faint font-mono">
                Chapters
              </p>
            </div>
            <div>
              <p className="font-serif text-2xl font-medium text-ink">{totalMemories}</p>
              <p className="text-xs uppercase tracking-[0.12em] text-ink-faint font-mono">
                Memories
              </p>
            </div>
            <div>
              <p className="font-serif text-2xl font-medium text-ink">{totalDiaries}</p>
              <p className="text-xs uppercase tracking-[0.12em] text-ink-faint font-mono">
                Diary Notes
              </p>
            </div>
            <div>
              <p className="font-serif text-2xl font-medium text-ink">365</p>
              <p className="text-xs uppercase tracking-[0.12em] text-ink-faint font-mono">
                Days Lived
              </p>
            </div>
          </motion.div>
        </div>

        {/* Right asymmetrical animated photo collage */}
        <div className="lg:col-span-6 relative">
          <div className="relative mx-auto max-w-[560px] grid grid-cols-12 auto-rows-[42px] sm:auto-rows-[48px] gap-3 sm:gap-4 p-2">
            {visiblePhotos.map((item, idx) => (
              <motion.figure
                key={item.id}
                initial={{ opacity: 0, y: 36, scale: 0.94 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{
                  duration: 0.78,
                  delay: 0.25 + idx * 0.14,
                  ease: [0.22, 1, 0.36, 1],
                }}
                style={{ '--tilt': idx % 2 === 0 ? '-1.2deg' : '1.6deg' } as MotionStyle}
                className={`group relative rounded-[24px] overflow-hidden bg-paper p-2 border border-border/90 shadow-editorial hover:shadow-lift transition-shadow duration-300 ${
                  CARD_LAYOUT[idx] || 'col-span-6 row-span-5'
                } ${idx % 2 === 0 ? 'animate-float-slow' : 'animate-float-slower'}`}
              >
                <div className="relative w-full h-full rounded-[17px] overflow-hidden bg-muted">
                  <img
                    src={item.src}
                    alt={item.caption}
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/55 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-cream/90 backdrop-blur-sm text-[10px] font-mono tracking-[0.12em] text-ink">
                    {item.monthTag}
                  </span>
                  {viewMode === 'edit' && (
                    <button
                      type="button"
                      onClick={() => triggerReplace(item.id)}
                      title="Replace photo"
                      className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-paper/90 backdrop-blur-sm text-ink hover:bg-terracotta hover:text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all shadow-card"
                    >
                      <Camera className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <figcaption className="absolute bottom-2.5 left-3 right-3 text-xs text-cream font-medium truncate opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                    {item.caption}
                  </figcaption>
                </div>
              </motion.figure>
            ))}

            {/* Small floating editorial note badge */}
            <motion.div
              initial={{ opacity: 0, scale: 0.85, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.85 }}
              className="hidden sm:flex absolute -bottom-4 -left-4 z-30 items-center gap-3 px-4 py-3 rounded-2xl bg-paper border border-border shadow-editorial"
            >
              <div className="w-9 h-9 rounded-full bg-terracotta-soft flex items-center justify-center text-terracotta font-serif italic text-base">
                “
              </div>
              <div>
                <p className="font-serif text-sm text-ink leading-tight">
                  Keep the quiet days too.
                </p>
                <p className="text-[11px] font-mono text-ink-faint mt-0.5">
                  VOLUME NO. 26
                </p>
              </div>
            </motion.div>

            {/* Upload collage action chip */}
            {viewMode === 'edit' && (
              <motion.button
                type="button"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.95 }}
                onClick={() => {
                  replaceIdRef.current = null;
                  uploadRef.current?.click();
                }}
                className="hidden sm:inline-flex absolute -top-3 right-2 z-30 items-center gap-1.5 px-3.5 py-2 rounded-full bg-paper border border-border text-xs font-medium text-ink-soft hover:text-terracotta hover:border-terracotta/50 shadow-card transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Replace / Add Collage</span>
              </motion.button>
            )}
          </div>
        </div>
      </div>

      {/* Bouncing scroll indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.0 }}
        className="mt-10 flex justify-center"
      >
        <a
          href="#months"
          className="group flex flex-col items-center gap-2 text-ink-faint hover:text-terracotta transition-colors"
        >
          <span className="text-[11px] font-mono uppercase tracking-[0.2em]">
            Scroll to begin
          </span>
          <motion.span
            animate={{ y: [0, 6, 0] }}
            transition={{ duration: 1.9, repeat: Infinity, ease: 'easeInOut' }}
            className="w-8 h-8 rounded-full border border-border bg-paper/70 flex items-center justify-center group-hover:border-terracotta/40"
          >
            <ArrowDown className="w-3.5 h-3.5" />
          </motion.span>
        </a>
      </motion.div>
    </section>
  );
};
