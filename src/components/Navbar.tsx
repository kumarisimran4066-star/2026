import React, { useEffect, useState } from 'react';
import { Eye, PenLine, Menu, X } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useRecap } from '../context/RecapContext';

const NAV_LINKS = [
  { label: 'Months', href: '#months' },
  { label: 'Best of 2026', href: '#best-of' },
  { label: 'Lessons', href: '#lessons' },
  { label: 'Letter', href: '#letter' },
  { label: '2027', href: '#finale' },
];

export const Navbar: React.FC = () => {
  const { viewMode, setViewMode, completionPercent } = useRecap();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 ${
        scrolled
          ? 'bg-cream/85 backdrop-blur-md border-b border-border/80 py-3'
          : 'bg-transparent py-5'
      }`}
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 flex items-center justify-between gap-4">
        {/* Logo */}
        <a
          href="#top"
          className="group flex items-baseline gap-1.5 shrink-0"
        >
          <span className="font-serif text-xl sm:text-2xl font-semibold tracking-tight text-ink">
            re:<span className="text-terracotta">2026</span>.
          </span>
          <span className="hidden sm:inline-block text-[11px] font-mono uppercase tracking-[0.14em] text-ink-faint">
            Edition
          </span>
        </a>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-1 rounded-full border border-border/90 bg-paper/75 backdrop-blur-sm px-2 py-1.5 shadow-card">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="px-3.5 py-1.5 rounded-full text-sm text-ink-soft hover:text-ink hover:bg-muted/70 transition-colors"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Right controls */}
        <div className="flex items-center gap-2.5">
          <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-full bg-muted/70 border border-border/70 text-xs font-medium text-ink-soft">
            <span className="w-1.5 h-1.5 rounded-full bg-terracotta" />
            <span className="font-mono">{completionPercent}%</span>
            <span>captured</span>
          </div>

          <button
            type="button"
            onClick={() => setViewMode(viewMode === 'edit' ? 'shared' : 'edit')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-full text-xs sm:text-sm font-medium border transition-all ${
              viewMode === 'shared'
                ? 'bg-terracotta text-white border-terracotta shadow-card hover:bg-terracotta-dark'
                : 'bg-paper text-ink border-border hover:border-terracotta/50 hover:bg-terracotta-soft/40'
            }`}
            title={
              viewMode === 'shared'
                ? 'Viewing Shared Recap — private diary entries are hidden'
                : 'Switch to Shared Recap preview (hides private diary entries)'
            }
          >
            {viewMode === 'shared' ? (
              <>
                <Eye className="w-3.5 h-3.5" />
                <span>Shared View</span>
              </>
            ) : (
              <>
                <PenLine className="w-3.5 h-3.5 text-terracotta" />
                <span className="hidden sm:inline">Creator Mode</span>
                <span className="sm:hidden">Edit</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden w-9 h-9 rounded-full border border-border bg-paper flex items-center justify-center text-ink"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="md:hidden mx-5 mt-3 rounded-2xl border border-border bg-paper/95 backdrop-blur-md p-3 shadow-editorial"
          >
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-sm font-medium text-ink-soft hover:text-ink hover:bg-muted/70 transition-colors"
                >
                  {link.label}
                </a>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};
