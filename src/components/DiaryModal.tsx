import React, { useEffect, useState } from 'react';
import { Globe, Lock, Trash2 } from 'lucide-react';
import { Modal } from './Modal';
import { RichTextEditor } from './RichTextEditor';
import { DiaryEntry } from '../types/recap';

interface DiaryModalProps {
  open: boolean;
  monthIndex: number;
  monthName: string;
  initial?: DiaryEntry;
  onClose: () => void;
  onSave: (diary: DiaryEntry) => void;
  onDelete?: () => void;
}

export const DiaryModal: React.FC<DiaryModalProps> = ({
  open,
  monthIndex,
  monthName,
  initial,
  onClose,
  onSave,
  onDelete,
}) => {
  const [title, setTitle] = useState('');
  const [contentHtml, setContentHtml] = useState('');
  const [visibility, setVisibility] = useState<'shared' | 'private'>('shared');

  useEffect(() => {
    if (!open) return;
    setTitle(initial?.title || `${monthName}, in my own words`);
    setContentHtml(initial?.contentHtml || '');
    setVisibility(initial?.visibility || 'shared');
  }, [open, initial, monthName]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      monthIndex,
      title: title.trim() || `${monthName} Diary`,
      contentHtml,
      visibility,
      updatedAt: Date.now(),
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`${monthName} Diary ✍️`}
      subtitle="A quiet page for longer reflections, headings, and honest notes."
      maxWidthClass="max-w-3xl"
    >
      <form onSubmit={handleSave} className="space-y-5">
        <div>
          <label className="block text-xs font-mono uppercase tracking-[0.12em] text-ink-faint mb-1.5">
            Entry Heading
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={`How did ${monthName} feel?`}
            className="w-full px-4 py-3 rounded-xl border border-border bg-paper font-serif text-xl text-ink placeholder:text-ink-faint/70 focus:outline-none focus:border-terracotta/60 focus:ring-2 focus:ring-terracotta/10 transition-all"
          />
        </div>

        <RichTextEditor
          value={contentHtml}
          onChange={setContentHtml}
          placeholder={`Pour ${monthName} onto the page — add headings, paragraphs, quotes, or lists...`}
          minHeight="170px"
        />

        {/* Visibility control */}
        <div className="rounded-2xl border border-border bg-paper p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-ink">Recap visibility</p>
            <p className="text-xs text-ink-soft mt-0.5">
              {visibility === 'shared'
                ? 'This diary entry appears when viewing the Shared Recap.'
                : 'Private — hidden automatically whenever you switch to Shared View.'}
            </p>
          </div>
          <div className="inline-flex rounded-full border border-border bg-cream p-1 shrink-0">
            <button
              type="button"
              onClick={() => setVisibility('shared')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${
                visibility === 'shared'
                  ? 'bg-terracotta text-white shadow-card'
                  : 'text-ink-soft hover:text-ink'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              Shared
            </button>
            <button
              type="button"
              onClick={() => setVisibility('private')}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${
                visibility === 'private'
                  ? 'bg-ink text-cream shadow-card'
                  : 'text-ink-soft hover:text-ink'
              }`}
            >
              <Lock className="w-3.5 h-3.5" />
              Private
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border/70">
          <div>
            {initial && onDelete && (
              <button
                type="button"
                onClick={() => {
                  onDelete();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium text-ink-faint hover:text-red-700 hover:bg-red-50 transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Entry
              </button>
            )}
          </div>
          <div className="flex items-center gap-3">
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
              Save Diary Entry
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
