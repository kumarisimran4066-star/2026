import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useInView } from 'framer-motion';
import { ArrowUp, RotateCcw, ImagePlus, Sparkles, Pencil, Check } from 'lucide-react';
import { useRecap } from '../context/RecapContext';
import { fileToStoredMedia } from '../lib/storage';

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  rotation: number;
  vRot: number;
  opacity: number;
  shape: 'rect' | 'circle';
}

interface FloatingParticle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
}

const CONFETTI_COLORS = ['#C16C49', '#E6C7AF', '#F8F4EE', '#D98E6E', '#E3B98D', '#FFFFFF'];

export const FinaleSection: React.FC = () => {
  const { state, viewMode, updateFinale } = useRecap();
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const bgInputRef = useRef<HTMLInputElement>(null);
  const isInView = useInView(sectionRef, { amount: 0.35, once: false });

  // 0: "Goodbye, 2026." -> 1: "Thank you for every little moment." -> 2: "Hello, 2027!"
  const [phase, setPhase] = useState(0);
  const [editingMsg, setEditingMsg] = useState(false);
  const [draftMsg, setDraftMsg] = useState(state.finale.closingMessage);
  const confettiRef = useRef<ConfettiPiece[]>([]);
  const particlesRef = useRef<FloatingParticle[]>([]);
  const burstFiredRef = useRef(false);

  useEffect(() => {
    setDraftMsg(state.finale.closingMessage);
  }, [state.finale.closingMessage]);

  const spawnConfetti = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = canvas.width;
    const h = canvas.height;
    const pieces: ConfettiPiece[] = [];
    for (let i = 0; i < 90; i++) {
      const fromLeft = i % 2 === 0;
      pieces.push({
        x: fromLeft ? w * (0.15 + Math.random() * 0.25) : w * (0.6 + Math.random() * 0.25),
        y: h * (0.45 + Math.random() * 0.2),
        vx: (fromLeft ? 1 : -1) * (1.2 + Math.random() * 3.8) + (Math.random() - 0.5) * 2,
        vy: -(3.2 + Math.random() * 4.5),
        size: 4 + Math.random() * 6,
        color: CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.12,
        opacity: 0.9,
        shape: Math.random() > 0.45 ? 'rect' : 'circle',
      });
    }
    confettiRef.current = [...confettiRef.current, ...pieces];
  };

  // Trigger phase sequence when entering view
  useEffect(() => {
    if (!isInView) return;
    if (phase === 2 && burstFiredRef.current) return;

    const t1 = window.setTimeout(() => setPhase(1), 2200);
    const t2 = window.setTimeout(() => {
      setPhase(2);
      if (!burstFiredRef.current) {
        burstFiredRef.current = true;
        spawnConfetti();
      }
    }, 4700);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [isInView]);

  // Ambient dust particles + gentle confetti animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      canvas.width = parent.clientWidth;
      canvas.height = parent.clientHeight;
      if (particlesRef.current.length === 0) {
        particlesRef.current = Array.from({ length: 42 }, () => ({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          r: 1 + Math.random() * 2.4,
          vx: (Math.random() - 0.5) * 0.25,
          vy: -(0.12 + Math.random() * 0.28),
          alpha: 0.18 + Math.random() * 0.42,
        }));
      }
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Subtle floating light motes
      for (const p of particlesRef.current) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -8) {
          p.y = canvas.height + 8;
          p.x = Math.random() * canvas.width;
        }
        if (p.x < -8) p.x = canvas.width + 8;
        if (p.x > canvas.width + 8) p.x = -8;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(248, 232, 214, ${p.alpha})`;
        ctx.fill();
      }

      // Gentle confetti pieces
      confettiRef.current = confettiRef.current.filter((c) => c.opacity > 0.02 && c.y < canvas.height + 40);
      for (const c of confettiRef.current) {
        c.x += c.vx;
        c.y += c.vy;
        c.vy += 0.065; // gentle gravity
        c.vx *= 0.992;
        c.rotation += c.vRot;
        c.opacity -= 0.0045;

        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rotation);
        ctx.globalAlpha = Math.max(0, c.opacity);
        ctx.fillStyle = c.color;
        if (c.shape === 'rect') {
          ctx.fillRect(-c.size / 2, -c.size * 0.3, c.size, c.size * 0.6);
        } else {
          ctx.beginPath();
          ctx.arc(0, 0, c.size * 0.42, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const handleBgChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const saved = await fileToStoredMedia(file, 'finale-bg');
    updateFinale({ backgroundImage: saved.url, backgroundMediaId: saved.mediaId });
    e.target.value = '';
  };

  const replaySequence = () => {
    burstFiredRef.current = false;
    setPhase(0);
    window.setTimeout(() => setPhase(1), 1900);
    window.setTimeout(() => {
      setPhase(2);
      burstFiredRef.current = true;
      spawnConfetti();
    }, 4100);
  };

  const replayJourney = () => {
    const topEl = document.getElementById('top');
    if (topEl) topEl.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <section
      id="finale"
      ref={sectionRef}
      className="relative min-h-[92vh] w-full flex items-center justify-center overflow-hidden bg-ink text-cream px-5 sm:px-8 py-24"
    >
      {/* Full-screen photo background */}
      <motion.img
        src={state.finale.backgroundImage}
        alt="Horizon closing 2026"
        initial={{ scale: 1.06 }}
        whileInView={{ scale: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1.8, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-0 w-full h-full object-cover"
      />

      {/* Warm filmic dark veil for serene readability */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#2B241F]/65 via-[#2B241F]/48 to-[#241E1A]/80" />

      {/* Subtle particles + confetti canvas */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 w-full h-full z-10"
      />

      {/* Background upload button */}
      {viewMode === 'edit' && (
        <>
          <input
            ref={bgInputRef}
            type="file"
            accept="image/*"
            onChange={handleBgChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => bgInputRef.current?.click()}
            className="absolute top-24 right-6 z-30 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-cream/15 backdrop-blur-md border border-cream/25 text-xs font-medium text-cream hover:bg-cream/25 transition-colors"
          >
            <ImagePlus className="w-3.5 h-3.5" />
            Change Background Photo
          </button>
        </>
      )}

      {/* Center cinematic typography */}
      <div className="relative z-20 max-w-4xl mx-auto text-center space-y-7">
        <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-cream/10 backdrop-blur-sm border border-cream/20 text-[11px] font-mono uppercase tracking-[0.22em] text-sand">
          <Sparkles className="w-3.5 h-3.5 text-sand" />
          The Closing Page
        </span>

        {/* Smooth animated headline transitions */}
        <div className="min-h-[170px] sm:min-h-[210px] flex flex-col items-center justify-center">
          <AnimatePresence mode="wait">
            {phase === 0 && (
              <motion.h2
                key="goodbye"
                initial={{ opacity: 0, y: 26, filter: 'blur(4px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -18, filter: 'blur(4px)' }}
                transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                className="font-serif text-[clamp(3rem,7.2vw,6rem)] leading-[1.04] tracking-[-0.025em] font-light text-cream"
              >
                Goodbye, <span className="italic text-sand">2026</span>.
              </motion.h2>
            )}
            {phase === 1 && (
              <motion.h2
                key="thankyou"
                initial={{ opacity: 0, y: 26, filter: 'blur(4px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -18, filter: 'blur(4px)' }}
                transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                className="font-serif italic text-[clamp(2.2rem,5vw,4.2rem)] leading-[1.16] tracking-[-0.015em] font-light text-cream max-w-3xl"
              >
                Thank you for every little moment.
              </motion.h2>
            )}
            {phase === 2 && (
              <motion.div
                key="hello"
                initial={{ opacity: 0, scale: 0.92, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
                className="space-y-4"
              >
                <p className="font-serif text-lg sm:text-xl text-sand/90 italic">
                  Goodbye, 2026 — thank you for every little moment.
                </p>
                <h2 className="font-serif text-[clamp(3.2rem,8vw,6.8rem)] leading-[1.02] tracking-[-0.03em] font-normal text-cream">
                  Hello, <span className="italic text-sand">2027</span>!
                </h2>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Optional editable final message */}
        <div className="max-w-xl mx-auto">
          {editingMsg ? (
            <div className="flex flex-col items-center gap-3">
              <textarea
                value={draftMsg}
                onChange={(e) => setDraftMsg(e.target.value)}
                rows={2}
                className="w-full px-4 py-3 rounded-2xl bg-cream/15 backdrop-blur-md border border-cream/30 text-cream text-center text-sm sm:text-base placeholder:text-cream/50 focus:outline-none focus:border-sand"
                placeholder="Write a final wish for 2027..."
              />
              <button
                type="button"
                onClick={() => {
                  updateFinale({ closingMessage: draftMsg.trim() });
                  setEditingMsg(false);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-terracotta text-white text-xs font-medium hover:bg-terracotta-dark"
              >
                <Check className="w-3.5 h-3.5" /> Save Message
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2">
              {state.finale.closingMessage && (
                <p className="text-base sm:text-lg text-cream/85 leading-relaxed font-light">
                  {state.finale.closingMessage}
                </p>
              )}
              {viewMode === 'edit' && (
                <button
                  type="button"
                  onClick={() => setEditingMsg(true)}
                  className="inline-flex items-center gap-1 text-xs text-sand/80 hover:text-cream transition-colors"
                >
                  <Pencil className="w-3 h-3" /> Edit final message
                </button>
              )}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
          <button
            type="button"
            onClick={replayJourney}
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-cream text-ink font-medium text-sm sm:text-[15px] shadow-lift hover:bg-sand hover:-translate-y-0.5 transition-all"
          >
            <ArrowUp className="w-4 h-4" />
            Replay Journey
          </button>
          <button
            type="button"
            onClick={replaySequence}
            className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-cream/30 bg-cream/10 backdrop-blur-sm text-cream font-medium text-sm sm:text-[15px] hover:bg-cream/20 transition-all"
          >
            <RotateCcw className="w-4 h-4" />
            Replay Celebration
          </button>
        </div>

        {/* Subtle chapter jump dots for manual replay */}
        <div className="flex items-center justify-center gap-2 pt-2">
          {[
            { idx: 0, label: 'Goodbye' },
            { idx: 1, label: 'Gratitude' },
            { idx: 2, label: '2027' },
          ].map((item) => (
            <button
              key={item.idx}
              type="button"
              onClick={() => {
                setPhase(item.idx);
                if (item.idx === 2) spawnConfetti();
              }}
              className={`px-3 py-1 rounded-full text-[11px] font-mono uppercase tracking-[0.12em] transition-colors ${
                phase === item.idx
                  ? 'bg-sand/25 text-sand border border-sand/40'
                  : 'text-cream/45 hover:text-cream/80'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};
