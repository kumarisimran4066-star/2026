import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
  Upload,
  Music2,
  ChevronDown,
  ChevronUp,
  Repeat,
  Trash2,
} from 'lucide-react';
import { useRecap } from '../context/RecapContext';
import { ambientEngine } from '../lib/ambientAudio';
import { fileToStoredMedia, formatTime, uid } from '../lib/storage';

export const MusicPlayer: React.FC = () => {
  const { state, addTrack, removeTrack, setActiveTrack } = useRecap();
  const [expanded, setExpanded] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.6);
  const [muted, setMuted] = useState(false);
  const [loop, setLoop] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(240);

  const audioRef = useRef<HTMLAudioElement>(null);
  const uploadRef = useRef<HTMLInputElement>(null);
  const ambientTimerRef = useRef<number | null>(null);

  const tracks = state.tracks;
  const activeIdx = Math.max(
    0,
    tracks.findIndex((t) => t.id === state.activeTrackId)
  );
  const currentTrack = tracks[activeIdx] || null;
  const effectiveVolume = muted ? 0 : volume;

  // Sync audio element volume & ambient volume
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = effectiveVolume;
    }
    ambientEngine.setVolume(effectiveVolume);
  }, [effectiveVolume]);

  // Handle play/pause switching between ambient engine and real audio file
  useEffect(() => {
    if (ambientTimerRef.current) {
      clearInterval(ambientTimerRef.current);
      ambientTimerRef.current = null;
    }

    if (!currentTrack) {
      ambientEngine.stop();
      audioRef.current?.pause();
      return;
    }

    if (currentTrack.isAmbient) {
      audioRef.current?.pause();
      setDuration(currentTrack.duration || 240);
      if (isPlaying) {
        ambientEngine.start(effectiveVolume);
        ambientTimerRef.current = window.setInterval(() => {
          setCurrentTime((t) => (t + 1) % (currentTrack.duration || 240));
        }, 1000);
      } else {
        ambientEngine.stop();
      }
    } else {
      ambientEngine.stop();
      const el = audioRef.current;
      if (el && currentTrack.src) {
        if (el.src !== currentTrack.src) {
          el.src = currentTrack.src;
          el.load();
        }
        el.loop = loop;
        if (isPlaying) {
          el.play().catch(() => setIsPlaying(false));
        } else {
          el.pause();
        }
      }
    }

    return () => {
      if (ambientTimerRef.current) clearInterval(ambientTimerRef.current);
    };
  }, [isPlaying, currentTrack?.id, currentTrack?.src, loop]);

  useEffect(() => {
    return () => {
      ambientEngine.stop();
    };
  }, []);

  const handleTogglePlay = () => {
    if (!currentTrack) return;
    setIsPlaying((p) => !p);
  };

  const handleNext = () => {
    if (tracks.length === 0) return;
    const next = tracks[(activeIdx + 1) % tracks.length];
    setCurrentTime(0);
    setActiveTrack(next.id);
    setIsPlaying(true);
  };

  const handlePrev = () => {
    if (tracks.length === 0) return;
    const prev = tracks[(activeIdx - 1 + tracks.length) % tracks.length];
    setCurrentTime(0);
    setActiveTrack(prev.id);
    setIsPlaying(true);
  };

  const handleSeek = (val: number) => {
    setCurrentTime(val);
    if (currentTrack && !currentTrack.isAmbient && audioRef.current) {
      audioRef.current.currentTime = val;
    }
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    for (const file of files) {
      const saved = await fileToStoredMedia(file, 'track');
      const cleanName = file.name.replace(/\.[^.]+$/, '');
      addTrack({
        id: uid('trk'),
        title: cleanName,
        artist: 'Uploaded Audio',
        src: saved.url,
        mediaId: saved.mediaId,
        isAmbient: false,
        coverImage: '/images/vinyl-mood.jpg',
      });
    }
    setCurrentTime(0);
    setIsPlaying(true);
    setExpanded(true);
    e.target.value = '';
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end">
      <audio
        ref={audioRef}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          if (Number.isFinite(e.currentTarget.duration)) {
            setDuration(e.currentTarget.duration);
          }
        }}
        onEnded={() => {
          if (!loop) handleNext();
        }}
      />

      <input
        ref={uploadRef}
        type="file"
        accept="audio/*"
        multiple
        onChange={handleUpload}
        className="hidden"
      />

      {/* Expanded player panel */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="mb-3 w-[320px] sm:w-[344px] rounded-[24px] border border-border bg-paper/95 backdrop-blur-md shadow-lift p-5 space-y-4"
          >
            {/* Header / Track info */}
            <div className="flex items-center gap-3.5">
              <div className="relative w-12 h-12 rounded-full overflow-hidden border border-border shrink-0 bg-muted">
                <img
                  src={currentTrack?.coverImage || '/images/vinyl-mood.jpg'}
                  alt=""
                  className={`w-full h-full object-cover ${isPlaying ? 'animate-spin-slow' : ''}`}
                />
                <span className="absolute inset-0 m-auto w-2.5 h-2.5 rounded-full bg-paper border border-border" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-serif text-base text-ink truncate leading-tight">
                  {currentTrack?.title || 'No track selected'}
                </p>
                <p className="text-xs text-ink-faint truncate mt-0.5">
                  {currentTrack?.artist || 'Upload your 2026 soundtrack'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                className="w-7 h-7 rounded-full hover:bg-muted text-ink-soft flex items-center justify-center"
                aria-label="Minimize player"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>

            {/* Seek bar */}
            <div className="space-y-1">
              <input
                type="range"
                min={0}
                max={duration || 100}
                step={0.5}
                value={Math.min(currentTime, duration || 100)}
                onChange={(e) => handleSeek(Number(e.target.value))}
                className="warm-range w-full"
              />
              <div className="flex justify-between text-[10px] font-mono text-ink-faint">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            {/* Transport controls */}
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setLoop((l) => !l)}
                title={loop ? 'Loop on' : 'Loop off'}
                className={`p-2 rounded-full transition-colors ${
                  loop ? 'text-terracotta bg-terracotta-soft/70' : 'text-ink-faint hover:text-ink'
                }`}
              >
                <Repeat className="w-3.5 h-3.5" />
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrev}
                  className="w-8 h-8 rounded-full text-ink-soft hover:text-ink hover:bg-muted flex items-center justify-center"
                  aria-label="Previous track"
                >
                  <SkipBack className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleTogglePlay}
                  className="w-11 h-11 rounded-full bg-terracotta text-white hover:bg-terracotta-dark shadow-card flex items-center justify-center transition-all active:scale-95"
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                >
                  {isPlaying ? (
                    <Pause className="w-4 h-4 fill-current" />
                  ) : (
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  className="w-8 h-8 rounded-full text-ink-soft hover:text-ink hover:bg-muted flex items-center justify-center"
                  aria-label="Next track"
                >
                  <SkipForward className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                className="p-2 rounded-full text-ink-soft hover:text-ink"
                aria-label={muted ? 'Unmute' : 'Mute'}
              >
                {muted || volume === 0 ? (
                  <VolumeX className="w-3.5 h-3.5" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            {/* Volume slider */}
            <div className="flex items-center gap-2.5 px-1">
              <span className="text-[10px] font-mono uppercase tracking-[0.12em] text-ink-faint">
                Vol
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={effectiveVolume}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setVolume(v);
                  if (v > 0 && muted) setMuted(false);
                }}
                className="warm-range flex-1"
              />
            </div>

            {/* Playlist & Upload */}
            <div className="pt-3 border-t border-border/70 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-ink-faint">
                  Soundtrack ({tracks.length})
                </span>
                <button
                  type="button"
                  onClick={() => uploadRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cream border border-border text-xs font-medium text-ink hover:border-terracotta/50 hover:text-terracotta transition-colors"
                >
                  <Upload className="w-3 h-3" />
                  Upload Audio
                </button>
              </div>

              <div className="max-h-32 overflow-y-auto space-y-1 pr-0.5">
                {tracks.map((track) => {
                  const active = track.id === currentTrack?.id;
                  return (
                    <div
                      key={track.id}
                      onClick={() => {
                        setCurrentTime(0);
                        setActiveTrack(track.id);
                        setIsPlaying(true);
                      }}
                      className={`group cursor-pointer flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs transition-colors ${
                        active
                          ? 'bg-terracotta-soft/75 text-ink font-medium'
                          : 'hover:bg-muted/65 text-ink-soft'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Music2
                          className={`w-3 h-3 shrink-0 ${
                            active ? 'text-terracotta' : 'text-ink-faint'
                          }`}
                        />
                        <span className="truncate">{track.title}</span>
                      </div>
                      {!track.isAmbient && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeTrack(track.id);
                          }}
                          className="opacity-0 group-hover:opacity-100 p-1 text-ink-faint hover:text-red-700"
                          title="Remove track"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Compact persistent pill */}
      <div className="flex items-center gap-2 rounded-full border border-border bg-paper/95 backdrop-blur-md pl-2 pr-3 py-1.5 shadow-editorial">
        <button
          type="button"
          onClick={handleTogglePlay}
          className="w-9 h-9 rounded-full bg-terracotta text-white hover:bg-terracotta-dark flex items-center justify-center shrink-0 transition-all active:scale-95"
          aria-label={isPlaying ? 'Pause music' : 'Play music'}
        >
          {isPlaying ? (
            <Pause className="w-3.5 h-3.5 fill-current" />
          ) : (
            <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          className="flex items-center gap-2.5 text-left pr-1"
        >
          <div className="max-w-[130px] sm:max-w-[160px]">
            <p className="text-xs font-medium text-ink truncate leading-tight">
              {currentTrack?.title || '2026 Soundtrack'}
            </p>
            <p className="text-[10px] font-mono text-ink-faint truncate leading-tight mt-0.5">
              {isPlaying ? 'Now Playing' : 'Tap to listen'}
            </p>
          </div>
          {expanded ? (
            <ChevronDown className="w-3.5 h-3.5 text-ink-faint" />
          ) : (
            <ChevronUp className="w-3.5 h-3.5 text-ink-faint" />
          )}
        </button>
      </div>
    </div>
  );
};
