import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mail,
  MailOpen,
  Plus,
  Pencil,
  Trash2,
  Mic,
  Square,
  Upload,
  ImagePlus,
  Volume2,
  Eye,
} from 'lucide-react';
import { useRecap } from '../context/RecapContext';
import {
  Letter,
  LetterAttachment,
  RecipientType,
  VoiceNote,
} from '../types/recap';
import { Modal } from './Modal';
import { RichTextEditor } from './RichTextEditor';
import { blobToStoredMedia, fileToStoredMedia, formatTime, uid } from '../lib/storage';

const RECIPIENT_OPTIONS: { value: RecipientType; label: string }[] = [
  { value: 'Myself', label: 'Myself' },
  { value: 'Best Friend', label: 'Best Friend' },
  { value: 'Friends', label: 'Friends' },
  { value: 'Partner', label: 'Partner' },
  { value: 'Family', label: 'Family' },
  { value: 'Someone Special', label: 'Someone Special' },
  { value: 'Custom', label: 'Custom recipient' },
];

export const LetterSection: React.FC = () => {
  const { state, viewMode, saveLetter, deleteLetter } = useRecap();
  const [selectedId, setSelectedId] = useState<string>(state.letters[0]?.id || '');
  const [envelopeOpen, setEnvelopeOpen] = useState(false);

  // Editor modal state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingLetter, setEditingLetter] = useState<Letter | null>(null);
  const [recipientType, setRecipientType] = useState<RecipientType>('Someone Special');
  const [recipientName, setRecipientName] = useState('');
  const [title, setTitle] = useState('');
  const [bodyHtml, setBodyHtml] = useState('');
  const [photos, setPhotos] = useState<LetterAttachment[]>([]);
  const [voiceNotes, setVoiceNotes] = useState<VoiceNote[]>([]);

  // Voice recording state
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [recordError, setRecordError] = useState('');
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const photoInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);

  const activeLetter =
    state.letters.find((l) => l.id === selectedId) || state.letters[0] || null;

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (mediaRecorderRef.current?.state === 'recording') {
        mediaRecorderRef.current.stop();
      }
    };
  }, []);

  const openCreate = () => {
    setEditingLetter(null);
    setRecipientType('Someone Special');
    setRecipientName('');
    setTitle('');
    setBodyHtml('');
    setPhotos([]);
    setVoiceNotes([]);
    setRecordError('');
    setEditorOpen(true);
  };

  const openEdit = (letter: Letter) => {
    setEditingLetter(letter);
    setRecipientType(letter.recipientType);
    setRecipientName(letter.recipientName);
    setTitle(letter.title);
    setBodyHtml(letter.bodyHtml);
    setPhotos(letter.photos);
    setVoiceNotes(letter.voiceNotes);
    setRecordError('');
    setEditorOpen(true);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    for (const file of files) {
      const saved = await fileToStoredMedia(file, 'letter-img');
      setPhotos((prev) => [
        ...prev,
        { id: uid('la'), src: saved.url, mediaId: saved.mediaId, caption: '' },
      ]);
    }
    e.target.value = '';
  };

  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const saved = await fileToStoredMedia(file, 'letter-voice');
    setVoiceNotes((prev) => [
      ...prev,
      {
        id: uid('vn'),
        name: file.name.replace(/\.[^.]+$/, ''),
        src: saved.url,
        mediaId: saved.mediaId,
        source: 'uploaded',
      },
    ]);
    e.target.value = '';
  };

  const startRecording = async () => {
    setRecordError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        stream.getTracks().forEach((t) => t.stop());
        const saved = await blobToStoredMedia(blob, 'letter-rec');
        setVoiceNotes((prev) => [
          ...prev,
          {
            id: uid('vn'),
            name: `Voice note (${formatTime(recordSeconds)})`,
            src: saved.url,
            mediaId: saved.mediaId,
            duration: recordSeconds,
            source: 'recorded',
          },
        ]);
        setRecordSeconds(0);
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setRecordSeconds(0);
      timerRef.current = window.setInterval(() => {
        setRecordSeconds((s) => s + 1);
      }, 1000);
    } catch {
      setRecordError('Microphone permission unavailable — you can upload a voice note file instead.');
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    mediaRecorderRef.current?.stop();
    setRecording(false);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const id = editingLetter?.id || uid('letter');
    const saved: Letter = {
      id,
      recipientType,
      recipientName: recipientName.trim() || recipientType,
      title: title.trim() || 'A note before 2026 closes',
      bodyHtml,
      photos,
      voiceNotes,
      updatedAt: Date.now(),
    };
    saveLetter(saved);
    setSelectedId(id);
    setEditorOpen(false);
    setEnvelopeOpen(false);
  };

  return (
    <section
      id="letter"
      className="relative py-24 sm:py-32 px-5 sm:px-8 bg-muted/40 border-y border-border/70 overflow-hidden"
    >
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.7 }}
          className="text-center max-w-2xl mx-auto mb-12"
        >
          <span className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.18em] text-terracotta mb-3">
            <span className="w-6 h-px bg-terracotta" />
            Chapter 04 — Letter to Someone Special
            <span className="w-6 h-px bg-terracotta" />
          </span>
          <h2 className="font-serif text-4xl sm:text-5xl lg:text-[3.4rem] leading-[1.08] tracking-[-0.02em] text-ink">
            A letter from my{' '}
            <span className="italic text-terracotta font-light">heart</span>.
          </h2>
          <p className="text-ink-soft mt-4 text-base sm:text-lg leading-relaxed">
            Seal a note with photos and a voice memo — click the wax seal to open
            the envelope and let it unfold.
          </p>
        </motion.div>

        {/* Letter selector pills */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 mb-12">
          {state.letters.map((letter) => (
            <button
              key={letter.id}
              type="button"
              onClick={() => {
                setSelectedId(letter.id);
                setEnvelopeOpen(false);
              }}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium border transition-all ${
                activeLetter?.id === letter.id
                  ? 'bg-ink text-cream border-ink shadow-card'
                  : 'bg-paper text-ink-soft border-border hover:border-terracotta/50 hover:text-ink'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              <span>To: {letter.recipientName}</span>
            </button>
          ))}
          {viewMode === 'edit' && (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-terracotta text-white text-sm font-medium hover:bg-terracotta-dark shadow-card transition-all"
            >
              <Plus className="w-4 h-4" />
              Write New Letter
            </button>
          )}
        </div>

        {/* Animated Envelope Experience */}
        {activeLetter ? (
          <div className="relative max-w-3xl mx-auto">
            <AnimatePresence mode="wait">
              {!envelopeOpen ? (
                <motion.div
                  key={`closed-${activeLetter.id}`}
                  initial={{ opacity: 0, y: 24, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -16, scale: 0.96 }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  onClick={() => setEnvelopeOpen(true)}
                  className="group cursor-pointer relative mx-auto max-w-xl aspect-[16/10] rounded-[28px] bg-[#EFE5D8] border border-[#D8C5B0] shadow-envelope overflow-hidden flex items-center justify-center select-none hover:-translate-y-1 transition-transform duration-300"
                >
                  {/* Envelope flap lines */}
                  <svg
                    viewBox="0 0 600 375"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                    preserveAspectRatio="none"
                  >
                    <path
                      d="M0 0 L300 175 L600 0 L600 18 L300 192 L0 18 Z"
                      fill="#DFCCB7"
                      opacity="0.55"
                    />
                    <path
                      d="M0 0 L300 172 L600 0"
                      fill="#F4ECE1"
                      stroke="#D8C5B0"
                      strokeWidth="1.5"
                    />
                    <path
                      d="M0 375 L220 175 M600 375 L380 175"
                      stroke="#D8C5B0"
                      strokeWidth="1.2"
                      fill="none"
                    />
                  </svg>

                  {/* Recipient label on envelope */}
                  <div className="relative z-10 text-center self-end mb-6 sm:mb-8 px-6">
                    <p className="text-[11px] font-mono uppercase tracking-[0.2em] text-ink-soft">
                      For {activeLetter.recipientType}
                    </p>
                    <p className="font-serif italic text-2xl sm:text-3xl text-ink mt-1">
                      {activeLetter.recipientName}
                    </p>
                    <p className="text-xs text-ink-soft mt-2.5 inline-flex items-center gap-1.5 opacity-85 group-hover:opacity-100">
                      <Eye className="w-3.5 h-3.5 text-terracotta" />
                      Click seal to open letter
                    </p>
                  </div>

                  {/* Terracotta Wax Seal */}
                  <motion.button
                    type="button"
                    whileHover={{ scale: 1.09 }}
                    whileTap={{ scale: 0.94 }}
                    className="absolute top-[43%] left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 w-16 h-16 rounded-full bg-terracotta text-cream shadow-[0_8px_22px_rgba(165,86,54,0.45)] border-2 border-[#D98E6E]/60 flex items-center justify-center"
                    aria-label="Open envelope"
                  >
                    <span className="font-serif italic text-base tracking-tight">
                      26
                    </span>
                  </motion.button>
                </motion.div>
              ) : (
                <motion.div
                  key={`open-${activeLetter.id}`}
                  initial={{ opacity: 0, y: 55, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 30, scale: 0.97 }}
                  transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                  className="rounded-[28px] border border-border bg-paper shadow-envelope overflow-hidden"
                >
                  {/* Top flap accent bar */}
                  <div className="px-6 sm:px-10 py-4 bg-cream/90 border-b border-border/80 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 text-xs font-mono uppercase tracking-[0.14em] text-ink-soft">
                      <MailOpen className="w-4 h-4 text-terracotta" />
                      <span>
                        To {activeLetter.recipientName} · {activeLetter.recipientType}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setEnvelopeOpen(false)}
                        className="px-3 py-1.5 rounded-full border border-border bg-paper text-xs font-medium text-ink-soft hover:text-ink transition-colors"
                      >
                        Refold Envelope
                      </button>
                      {viewMode === 'edit' && (
                        <>
                          <button
                            type="button"
                            onClick={() => openEdit(activeLetter)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-border bg-paper text-xs font-medium text-ink hover:border-terracotta/50 transition-colors"
                          >
                            <Pencil className="w-3 h-3" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              deleteLetter(activeLetter.id);
                              setEnvelopeOpen(false);
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-border bg-paper text-xs font-medium text-ink-faint hover:text-red-700 hover:border-red-200 transition-colors"
                          >
                            <Trash2 className="w-3 h-3" /> Delete
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Letter paper body with staggered gentle text reveal */}
                  <motion.div
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.22, duration: 0.6 }}
                    className="p-7 sm:p-12 space-y-8"
                  >
                    <div>
                      <p className="text-xs font-mono uppercase tracking-[0.16em] text-terracotta mb-2">
                        December 2026
                      </p>
                      <h3 className="font-serif text-3xl sm:text-4xl text-ink leading-tight">
                        {activeLetter.title}
                      </h3>
                    </div>

                    <div
                      className="editorial-prose font-serif text-[17px] leading-[1.9] text-ink/90 max-w-none"
                      dangerouslySetInnerHTML={{
                        __html:
                          activeLetter.bodyHtml ||
                          '<p><em>(An empty page, waiting for your words.)</em></p>',
                      }}
                    />

                    {/* Attached Photos */}
                    {activeLetter.photos.length > 0 && (
                      <div className="pt-4 border-t border-border/70">
                        <p className="text-xs font-mono uppercase tracking-[0.14em] text-ink-faint mb-4">
                          Tucked Inside This Envelope
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          {activeLetter.photos.map((photo, idx) => (
                            <figure
                              key={photo.id}
                              className={`rounded-2xl border border-border bg-cream p-2.5 shadow-card ${
                                idx % 2 === 0 ? '-rotate-[0.8deg]' : 'rotate-[0.8deg]'
                              }`}
                            >
                              <img
                                src={photo.src}
                                alt={photo.caption || 'Letter attachment'}
                                className="w-full aspect-[4/3] object-cover rounded-xl"
                              />
                              {photo.caption && (
                                <figcaption className="text-xs font-serif italic text-ink-soft text-center mt-2 px-2">
                                  {photo.caption}
                                </figcaption>
                              )}
                            </figure>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Voice notes */}
                    {activeLetter.voiceNotes.length > 0 && (
                      <div className="pt-4 border-t border-border/70 space-y-3">
                        <p className="text-xs font-mono uppercase tracking-[0.14em] text-ink-faint flex items-center gap-1.5">
                          <Volume2 className="w-3.5 h-3.5 text-terracotta" />
                          Voice Notes
                        </p>
                        {activeLetter.voiceNotes.map((vn) => (
                          <div
                            key={vn.id}
                            className="rounded-2xl border border-border bg-cream/80 p-4 flex flex-col sm:flex-row sm:items-center gap-3"
                          >
                            <span className="text-sm font-medium text-ink shrink-0">
                              {vn.name}
                            </span>
                            <audio src={vn.src} controls className="w-full h-9" />
                          </div>
                        ))}
                      </div>
                    )}
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ) : (
          <div className="max-w-xl mx-auto rounded-3xl border border-dashed border-border bg-paper/70 p-10 text-center">
            <p className="font-serif text-2xl text-ink">No letters sealed yet</p>
            <p className="text-sm text-ink-soft mt-2">
              Write one to yourself, a best friend, family, or someone special.
            </p>
            {viewMode === 'edit' && (
              <button
                type="button"
                onClick={openCreate}
                className="mt-5 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-terracotta text-white text-sm font-medium hover:bg-terracotta-dark"
              >
                <Plus className="w-4 h-4" /> Write First Letter
              </button>
            )}
          </div>
        )}
      </div>

      {/* Letter Composer Modal */}
      <Modal
        open={editorOpen}
        onClose={() => {
          if (recording) stopRecording();
          setEditorOpen(false);
        }}
        title={editingLetter ? 'Edit Your Letter' : 'Write a Letter from the Heart'}
        subtitle="Choose your recipient, write freely, attach photos, or record a voice note."
        maxWidthClass="max-w-3xl"
      >
        <form onSubmit={handleSave} className="space-y-5">
          {/* Recipient type selector */}
          <div>
            <label className="block text-xs font-mono uppercase tracking-[0.12em] text-ink-faint mb-2">
              Choose Recipient
            </label>
            <div className="flex flex-wrap gap-2">
              {RECIPIENT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setRecipientType(opt.value)}
                  className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-medium border transition-all ${
                    recipientType === opt.value
                      ? 'bg-terracotta text-white border-terracotta shadow-card'
                      : 'bg-paper text-ink-soft border-border hover:border-terracotta/50 hover:text-ink'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono uppercase tracking-[0.12em] text-ink-faint mb-1.5">
                Recipient Name
              </label>
              <input
                type="text"
                value={recipientName}
                onChange={(e) => setRecipientName(e.target.value)}
                placeholder={recipientType === 'Custom' ? 'Enter name...' : `e.g. Maya / ${recipientType}`}
                className="w-full px-4 py-2.5 rounded-xl border border-border bg-paper text-ink focus:outline-none focus:border-terracotta/60 focus:ring-2 focus:ring-terracotta/10"
              />
            </div>
            <div>
              <label className="block text-xs font-mono uppercase tracking-[0.12em] text-ink-faint mb-1.5">
                Custom Letter Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Thank you for being my safe place"
                className="w-full px-4 py-2.5 rounded-xl border border-border bg-paper text-ink focus:outline-none focus:border-terracotta/60 focus:ring-2 focus:ring-terracotta/10"
              />
            </div>
          </div>

          <RichTextEditor
            value={bodyHtml}
            onChange={setBodyHtml}
            placeholder="Dear..."
            minHeight="240px"
            lined
          />

          {/* Photo attachments */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-mono uppercase tracking-[0.12em] text-ink-faint">
                Photo Attachments ({photos.length})
              </label>
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handlePhotoUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-border bg-paper text-xs font-medium text-ink hover:border-terracotta/50"
              >
                <ImagePlus className="w-3.5 h-3.5 text-terracotta" />
                Attach Photos
              </button>
            </div>
            {photos.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {photos.map((p) => (
                  <div
                    key={p.id}
                    className="flex gap-3 p-2.5 rounded-xl border border-border bg-paper items-center"
                  >
                    <img
                      src={p.src}
                      alt=""
                      className="w-16 h-14 rounded-lg object-cover shrink-0"
                    />
                    <input
                      type="text"
                      value={p.caption}
                      onChange={(e) =>
                        setPhotos((prev) =>
                          prev.map((x) =>
                            x.id === p.id ? { ...x, caption: e.target.value } : x
                          )
                        )
                      }
                      placeholder="Caption..."
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-border/80 bg-cream/60 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => setPhotos((prev) => prev.filter((x) => x.id !== p.id))}
                      className="p-1.5 text-ink-faint hover:text-red-700"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Voice Note Recording & Upload */}
          <div className="rounded-2xl border border-border bg-paper p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-mono uppercase tracking-[0.12em] text-ink-faint">
                Voice Notes ({voiceNotes.length})
              </label>
              <div className="flex items-center gap-2">
                <input
                  ref={audioInputRef}
                  type="file"
                  accept="audio/*"
                  onChange={handleAudioUpload}
                  className="hidden"
                />
                {!recording ? (
                  <button
                    type="button"
                    onClick={startRecording}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-terracotta-soft text-terracotta-dark text-xs font-medium hover:bg-sand/70 transition-colors"
                  >
                    <Mic className="w-3.5 h-3.5" /> Record Voice Note
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-red-600 text-white text-xs font-medium animate-pulse"
                  >
                    <Square className="w-3 h-3 fill-current" /> Stop ({formatTime(recordSeconds)})
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => audioInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-border bg-cream text-xs font-medium text-ink hover:border-terracotta/50"
                >
                  <Upload className="w-3.5 h-3.5" /> Upload Audio
                </button>
              </div>
            </div>
            {recordError && (
              <p className="text-xs text-red-700">{recordError}</p>
            )}
            {voiceNotes.map((vn) => (
              <div
                key={vn.id}
                className="flex items-center gap-3 p-2.5 rounded-xl bg-cream/80 border border-border/70"
              >
                <span className="text-xs font-medium text-ink truncate max-w-[140px]">
                  {vn.name}
                </span>
                <audio src={vn.src} controls className="flex-1 h-8" />
                <button
                  type="button"
                  onClick={() =>
                    setVoiceNotes((prev) => prev.filter((x) => x.id !== vn.id))
                  }
                  className="p-1.5 text-ink-faint hover:text-red-700"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-border/70">
            <button
              type="button"
              onClick={() => setEditorOpen(false)}
              className="px-5 py-2.5 rounded-full border border-border bg-paper text-sm font-medium text-ink-soft hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-full bg-terracotta text-white text-sm font-medium hover:bg-terracotta-dark shadow-card"
            >
              Seal & Preview Letter
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
};
