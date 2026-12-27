import React, { useEffect, useRef, useState } from 'react';
import { ImagePlus, Video, Trash2, Calendar } from 'lucide-react';
import { Modal } from './Modal';
import { MediaItem, Memory } from '../types/recap';
import { fileToStoredMedia, uid } from '../lib/storage';

interface MemoryModalProps {
  open: boolean;
  monthIndex: number;
  monthName: string;
  initial?: Memory | null;
  onClose: () => void;
  onSave: (memory: Memory) => void;
}

export const MemoryModal: React.FC<MemoryModalProps> = ({
  open,
  monthIndex,
  monthName,
  initial,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState('');
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [uploading, setUploading] = useState(false);

  const photoInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setTitle(initial.title);
      setDescription(initial.description);
      setDate(initial.date || '');
      setMedia(initial.media);
    } else {
      setTitle('');
      setDescription('');
      setDate('');
      setMedia([]);
    }
  }, [open, initial]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: 'image' | 'video') => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);
    try {
      const added: MediaItem[] = [];
      for (const file of files) {
        const { mediaId, url } = await fileToStoredMedia(file, type);
        added.push({
          id: uid('med'),
          type,
          src: url,
          mediaId,
          caption: '',
          name: file.name,
        });
      }
      setMedia((prev) => [...prev, ...added]);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const updateCaption = (id: string, caption: string) => {
    setMedia((prev) => prev.map((m) => (m.id === id ? { ...m, caption } : m)));
  };

  const removeMedia = (id: string) => {
    setMedia((prev) => prev.filter((m) => m.id !== id));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && media.length === 0) return;
    onSave({
      id: initial?.id || uid('mem'),
      monthIndex,
      title: title.trim() || `A ${monthName} moment`,
      description: description.trim(),
      date: date || undefined,
      media,
      createdAt: initial?.createdAt || Date.now(),
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initial ? `Edit ${monthName} memory` : `Add a memory to ${monthName}`}
      subtitle="Upload photos or videos, write a caption for each frame, and keep the story alive."
      maxWidthClass="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className="block text-xs font-mono uppercase tracking-[0.12em] text-ink-faint mb-1.5">
              Memory Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Coffee before the morning train"
              className="w-full px-4 py-2.5 rounded-xl border border-border bg-paper text-ink placeholder:text-ink-faint/70 focus:outline-none focus:border-terracotta/60 focus:ring-2 focus:ring-terracotta/10 transition-all"
            />
          </div>
          <div>
            <label className="flex items-center gap-1.5 text-xs font-mono uppercase tracking-[0.12em] text-ink-faint mb-1.5">
              <Calendar className="w-3 h-3" />
              Date (optional)
            </label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              min="2026-01-01"
              max="2026-12-31"
              className="w-full px-3 py-2.5 rounded-xl border border-border bg-paper text-ink text-sm focus:outline-none focus:border-terracotta/60 focus:ring-2 focus:ring-terracotta/10 transition-all"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-mono uppercase tracking-[0.12em] text-ink-faint mb-1.5">
            Memory Description
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="What happened, who was there, and how did it feel?"
            className="w-full px-4 py-3 rounded-xl border border-border bg-paper text-ink placeholder:text-ink-faint/70 focus:outline-none focus:border-terracotta/60 focus:ring-2 focus:ring-terracotta/10 transition-all resize-none leading-relaxed"
          />
        </div>

        {/* Media uploads */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-xs font-mono uppercase tracking-[0.12em] text-ink-faint">
              Photos & Videos ({media.length})
            </label>
            <div className="flex items-center gap-2">
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => handleUpload(e, 'image')}
                className="hidden"
              />
              <input
                ref={videoInputRef}
                type="file"
                accept="video/*"
                multiple
                onChange={(e) => handleUpload(e, 'video')}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-border bg-paper text-xs font-medium text-ink hover:border-terracotta/50 hover:text-terracotta transition-colors"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                <span>Add Photos</span>
              </button>
              <button
                type="button"
                onClick={() => videoInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-border bg-paper text-xs font-medium text-ink hover:border-terracotta/50 hover:text-terracotta transition-colors"
              >
                <Video className="w-3.5 h-3.5" />
                <span>Add Video</span>
              </button>
            </div>
          </div>

          {uploading && (
            <p className="text-xs text-terracotta font-medium">Saving media safely to your browser…</p>
          )}

          {media.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-border bg-muted/35 p-6 text-center">
              <p className="text-sm text-ink-soft">
                Add one or more photos or short videos from this moment.
              </p>
              <p className="text-xs text-ink-faint mt-1">
                Each file supports its own individual caption.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {media.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row gap-3 p-3 rounded-2xl border border-border bg-paper"
                >
                  <div className="relative w-full sm:w-28 h-24 rounded-xl overflow-hidden bg-muted shrink-0">
                    {item.type === 'video' ? (
                      <video
                        src={item.src}
                        className="w-full h-full object-cover"
                        muted
                        playsInline
                      />
                    ) : (
                      <img
                        src={item.src}
                        alt={item.caption || 'Memory preview'}
                        className="w-full h-full object-cover"
                      />
                    )}
                    <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-ink/70 text-[10px] font-mono uppercase text-cream">
                      {item.type}
                    </span>
                  </div>
                  <div className="flex-1 flex flex-col justify-between gap-2">
                    <input
                      type="text"
                      value={item.caption}
                      onChange={(e) => updateCaption(item.id, e.target.value)}
                      placeholder="Write a caption for this frame..."
                      className="w-full px-3 py-2 rounded-lg border border-border/80 bg-cream/60 text-sm text-ink placeholder:text-ink-faint/80 focus:outline-none focus:border-terracotta/60"
                    />
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => removeMedia(item.id)}
                        className="inline-flex items-center gap-1 text-xs text-ink-faint hover:text-red-700 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-border/70">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-full border border-border bg-paper text-sm font-medium text-ink-soft hover:text-ink transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-full bg-terracotta text-white text-sm font-medium hover:bg-terracotta-dark shadow-card transition-all"
          >
            {initial ? 'Save Changes' : 'Save Memory'}
          </button>
        </div>
      </form>
    </Modal>
  );
};
