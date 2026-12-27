import React from 'react';
import { RecapProvider, useRecap } from './context/RecapContext';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { MonthlyRecapSection } from './components/MonthlyRecapSection';
import { BestOfSection } from './components/BestOfSection';
import { LessonsSection } from './components/LessonsSection';
import { LetterSection } from './components/LetterSection';
import { FinaleSection } from './components/FinaleSection';
import { MusicPlayer } from './components/MusicPlayer';

const Footer: React.FC = () => {
  const { resetToDemo, viewMode } = useRecap();
  return (
    <footer className="bg-cream border-t border-border/80 px-5 sm:px-8 pt-10 pb-24 sm:py-10 sm:pr-64">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-ink-faint">
        <div className="flex items-center gap-2.5">
          <span className="font-serif text-lg font-semibold text-ink">
            re:<span className="text-terracotta">2026</span>.
          </span>
          <span>— Saved privately in your browser</span>
        </div>
        <div className="flex items-center gap-5">
          <a href="#top" className="hover:text-terracotta transition-colors">
            Back to top
          </a>
          {viewMode === 'edit' && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Reset all edits back to the starter 2026 showcase?')) {
                  resetToDemo();
                }
              }}
              className="hover:text-ink transition-colors"
            >
              Reset demo data
            </button>
          )}
        </div>
      </div>
    </footer>
  );
};

export default function App() {
  return (
    <RecapProvider>
      <div className="relative min-h-screen bg-cream text-ink">
        <div className="paper-grain" aria-hidden="true" />
        <Navbar />
        <main>
          <HeroSection />
          <MonthlyRecapSection />
          <BestOfSection />
          <LessonsSection />
          <LetterSection />
          <FinaleSection />
        </main>
        <Footer />
        <MusicPlayer />
      </div>
    </RecapProvider>
  );
}
