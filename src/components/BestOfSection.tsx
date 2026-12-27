import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Pencil, Trash2, ImagePlus, Sparkles } from 'lucide-react';
import { useRecap } from '../context/RecapContext';
import { BestOfCategory, BestOfEntry } from '../types/recap';
import { Modal } from './Modal';
import { fileToStoredMedia, uid } from '../lib/storage';

export const BestOfSection: React.FC = () => {
  const { state, viewMode, addBestOfEntry, updateBestOfEntry, deleteBestOfEntry } =
    useRecap();

  const [selectedCategory, setSelectedCategory] = useState<BestOfCategory | null>(null);
  const [editingEntry, setEditingEntry] = useState<BestOfEntry | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState<string | undefined>(undefined);
  const [mediaId, setMediaId] = useState<string | undefined>(undefined);

  const fileRef = useRef<HTMLInputElement>(null);

  // Always keep selectedCategory in sync with latest state
  const activeCat = selectedCategory
    ? state.bestOf.find((c) => c.id === selectedCategory.id) || null
    : null;

  const openAddForm = (cat: BestOfCategory) => {
    setSelectedCategory(cat);
    setEditingEntry(null);
    setTitle('');
    setDescription('');
    setImage(undefined);
    setMediaId(undefined);
    setFormOpen(true);
  };

  const openEditForm = (cat: BestOfCategory, entry: BestOfEntry) => {
    setSelectedCategory(cat);
    setEditingEntry(entry);
    setTitle(entry.title);
    setDescription(entry.description);
    setImage(entry.image);
    setMediaId(entry.mediaId);
    setFormOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const saved = await fileToStoredMedia(file, 'bestof');
    setImage(saved.url);
    setMediaId(saved.mediaId);
    e.target.value = '';
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCat) return;
    if (!title.trim() && !description.trim() && !image) return;
    const payload: BestOfEntry = {
      id: editingEntry?.id || uid('bo'),
      title: title.trim() || activeCat.label,
      description: description.trim(),
      image,
      mediaId,
      createdAt: editingEntry?.createdAt || Date.now(),
    };
    if (editingEntry) {
      updateBestOfEntry(activeCat.id, payload);
    } else {
      addBestOfEntry(activeCat.id, payload);
    }
    setFormOpen(false);
    setEditingEntry(null);
  };

  const categoriesToDisplay =
    viewMode === 'shared'
      ? state.bestOf.filter((c) => c.entries.length > 0)
      : state.bestOf;

  return (
    <section
      id="best-of"
      className="relative py-24 sm:py-32 px-5 sm:px-8 bg-muted/35 border-y border-border/70"
    >
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 'some' }}
          transition={{ duration: 0.7 }}
          className="max-w-3xl mb-14"
        >
          <span className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.18em] text-terracotta mb-3">
            <span className="w-6 h-px bg-terracotta" />
            Chapter 02 — Best of My 2026
          </span>
          <h2 className="font-serif text-4xl sm:text-5xl lg:text-[3.4rem] leading-[1.08] tracking-[-0.02em] text-ink">
            The little things that made{' '}
            <span className="italic text-terracotta font-light">my year</span>.
          </h2>
          <p className="text-ink-soft mt-4 text-base sm:text-lg leading-relaxed">
            Thirteen curated keepsakes — click any card to read, add multiple favourites,
            or frame a photo beside the memory.
          </p>
        </motion.div>

        {/* Editorial gallery grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {categoriesToDisplay.map((cat, idx) => {
            const cover = cat.entries.find((e) => e.image)?.image;
            const lead = cat.entries[0];
            const isFeature = idx === 0 || idx === 5 || idx === 12;
            return (
              <motion.div
                key={cat.id}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 'some' }}
                transition={{ duration: 0.55, delay: Math.min(idx * 0.03, 0.22) }}
                onClick={() => setSelectedCategory(cat)}
                className={`group cursor-pointer rounded-[26px] border border-border bg-paper overflow-hidden shadow-card hover:shadow-lift hover:-translate-y-1 transition-all duration-300 flex flex-col ${
                  isFeature ? 'sm:col-span-2 lg:col-span-2' : ''
                }`}
              >
                {/* Preview visual */}
                <div
                  className={`relative overflow-hidden bg-cream ${
                    isFeature ? 'aspect-[16/8]' : 'aspect-[4/3]'
                  }`}
                >
                  {cover ? (
                    <img
                      src={cover}
                      alt={lead?.title || cat.label}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-[radial-gradient(circle_at_top_right,#F2E3D9,transparent_60%),#F8F4EE]">
                      <Sparkles className="w-5 h-5 text-terracotta/60 mb-2" />
                      <p className="font-serif italic text-sm text-ink-faint">
                        {viewMode === 'edit' ? 'Add a photo & note' : 'No entry yet'}
                      </p>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-ink/45 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-cream/95 border border-border/60 backdrop-blur-sm text-[10px] font-mono uppercase tracking-[0.12em] text-ink shadow-sm">
                    {String(idx + 1).padStart(2, '0')} · {cat.entries.length}{' '}
                    {cat.entries.length === 1 ? 'entry' : 'entries'}
                  </span>
                  {viewMode === 'edit' && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openAddForm(cat);
                      }}
                      title={`Add to ${cat.label}`}
                      className="absolute top-3 right-3 w-8 h-8 rounded-full bg-paper/95 text-ink hover:bg-terracotta hover:text-white flex items-center justify-center shadow-card transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Card body */}
                <div className="p-5 flex-1 flex flex-col justify-between gap-2">
                  <div>
                    <h3 className="font-serif text-xl text-ink group-hover:text-terracotta transition-colors">
                      {cat.label}
                    </h3>
                    {lead ? (
                      <>
                        <p className="text-sm font-medium text-ink mt-1.5 line-clamp-1">
                          {lead.title}
                        </p>
                        {lead.description && (
                          <p className="text-xs text-ink-soft mt-1 line-clamp-2 leading-relaxed">
                            {lead.description}
                          </p>
                        )}
                      </>
                    ) : (
                      <p className="text-xs text-ink-faint mt-1.5 leading-relaxed">
                        {cat.subtitle}
                      </p>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Category entries drawer/modal */}
      <Modal
        open={Boolean(activeCat && !formOpen)}
        onClose={() => setSelectedCategory(null)}
        title={activeCat?.label}
        subtitle={activeCat?.subtitle}
        maxWidthClass="max-w-2xl"
      >
        {activeCat && (
          <div className="space-y-4">
            {viewMode === 'edit' && (
              <button
                type="button"
                onClick={() => openAddForm(activeCat)}
                className="w-full py-3 rounded-2xl border border-dashed border-terracotta/50 bg-terracotta-soft/35 text-sm font-medium text-terracotta hover:bg-terracotta-soft/60 flex items-center justify-center gap-2 transition-colors"
              >
                <Plus className="w-4 h-4" />
                Add Another {activeCat.label}
              </button>
            )}

            {activeCat.entries.length === 0 ? (
              <p className="text-center text-sm text-ink-faint py-8">
                Nothing added here yet. Capture the first favourite whenever you feel ready.
              </p>
            ) : (
              <div className="space-y-4">
                {activeCat.entries.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-2xl border border-border bg-paper overflow-hidden flex flex-col sm:flex-row"
                  >
                    {entry.image && (
                      <div className="sm:w-44 h-40 sm:h-auto shrink-0 bg-muted">
                        <img
                          src={entry.image}
                          alt={entry.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                      <div>
                        <h4 className="font-serif text-xl text-ink">{entry.title}</h4>
                        {entry.description && (
                          <p className="text-sm text-ink-soft mt-1.5 leading-relaxed">
                            {entry.description}
                          </p>
                        )}
                      </div>
                      {viewMode === 'edit' && (
                        <div className="flex items-center justify-end gap-2 pt-2 border-t border-border/60">
                          <button
                            type="button"
                            onClick={() => openEditForm(activeCat, entry)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium text-ink-soft hover:text-ink hover:bg-muted transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" /> Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteBestOfEntry(activeCat.id, entry.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium text-ink-faint hover:text-red-700 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Delete
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Add / Edit Entry Form Modal */}
      <Modal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditingEntry(null);
        }}
        title={
          editingEntry
            ? `Edit ${activeCat?.label}`
            : `Add to ${activeCat?.label}`
        }
        subtitle="Add a short description and an optional photo."
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-mono uppercase tracking-[0.12em] text-ink-faint mb-1.5">
              Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={`e.g. Your ${activeCat?.label.toLowerCase()}`}
              className="w-full px-4 py-2.5 rounded-xl border border-border bg-paper text-ink focus:outline-none focus:border-terracotta/60 focus:ring-2 focus:ring-terracotta/10"
            />
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-[0.12em] text-ink-faint mb-1.5">
              Short Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              placeholder="Why did this deserve a spot in your 2026?"
              className="w-full px-4 py-3 rounded-xl border border-border bg-paper text-ink focus:outline-none focus:border-terracotta/60 focus:ring-2 focus:ring-terracotta/10 resize-none"
            />
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-[0.12em] text-ink-faint mb-1.5">
              Photo (optional)
            </label>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
            {image ? (
              <div className="relative rounded-2xl overflow-hidden border border-border aspect-[16/9] bg-muted">
                <img src={image} alt="Preview" className="w-full h-full object-cover" />
                <div className="absolute bottom-3 right-3 flex gap-2">
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="px-3 py-1.5 rounded-full bg-cream/95 text-xs font-medium text-ink shadow-card hover:bg-paper"
                  >
                    Replace
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setImage(undefined);
                      setMediaId(undefined);
                    }}
                    className="px-3 py-1.5 rounded-full bg-ink/80 text-xs font-medium text-cream shadow-card hover:bg-red-700"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="w-full py-7 rounded-2xl border border-dashed border-border bg-cream/70 hover:border-terracotta/50 hover:bg-terracotta-soft/25 flex flex-col items-center gap-1.5 text-ink-soft transition-colors"
              >
                <ImagePlus className="w-5 h-5 text-terracotta" />
                <span className="text-sm font-medium">Upload a photo</span>
              </button>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-border/70">
            <button
              type="button"
              onClick={() => {
                setFormOpen(false);
                setEditingEntry(null);
              }}
              className="px-5 py-2.5 rounded-full border border-border bg-paper text-sm font-medium text-ink-soft hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-full bg-terracotta text-white text-sm font-medium hover:bg-terracotta-dark shadow-card"
            >
              Save Entry
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
};
