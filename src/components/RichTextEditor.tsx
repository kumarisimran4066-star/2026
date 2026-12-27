import React, { useEffect, useRef } from 'react';
import {
  Bold,
  Italic,
  Underline,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Pilcrow,
  Undo2,
  Redo2,
} from 'lucide-react';

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: string;
  lined?: boolean;
}

export const RichTextEditor: React.FC<RichTextEditorProps> = ({
  value,
  onChange,
  placeholder = 'Write your thoughts freely...',
  minHeight = '220px',
  lined = false,
}) => {
  const editorRef = useRef<HTMLDivElement>(null);
  const lastHtmlRef = useRef<string>(value);

  useEffect(() => {
    if (editorRef.current && value !== lastHtmlRef.current) {
      editorRef.current.innerHTML = value;
      lastHtmlRef.current = value;
    }
  }, [value]);

  useEffect(() => {
    if (editorRef.current && editorRef.current.innerHTML !== value) {
      editorRef.current.innerHTML = value;
      lastHtmlRef.current = value;
    }
  }, []);

  const exec = (command: string, arg?: string) => {
    editorRef.current?.focus();
    document.execCommand(command, false, arg);
    const html = editorRef.current?.innerHTML || '';
    lastHtmlRef.current = html;
    onChange(html);
  };

  const handleInput = () => {
    const html = editorRef.current?.innerHTML || '';
    lastHtmlRef.current = html;
    onChange(html);
  };

  const toolClass =
    'p-2 rounded-lg text-ink-soft hover:text-ink hover:bg-muted/80 transition-colors active:scale-95';

  return (
    <div className="rounded-2xl border border-border bg-paper overflow-hidden focus-within:border-terracotta/60 focus-within:ring-2 focus-within:ring-terracotta/10 transition-all">
      <div className="flex flex-wrap items-center gap-0.5 px-3 py-2 border-b border-border/80 bg-cream/70">
        <button type="button" title="Heading 2" onClick={() => exec('formatBlock', '<h2>')} className={toolClass}>
          <Heading2 className="w-4 h-4" />
        </button>
        <button type="button" title="Heading 3" onClick={() => exec('formatBlock', '<h3>')} className={toolClass}>
          <Heading3 className="w-4 h-4" />
        </button>
        <button type="button" title="Paragraph" onClick={() => exec('formatBlock', '<p>')} className={toolClass}>
          <Pilcrow className="w-4 h-4" />
        </button>
        <div className="w-px h-5 bg-border mx-1.5" />
        <button type="button" title="Bold" onClick={() => exec('bold')} className={toolClass}>
          <Bold className="w-4 h-4" />
        </button>
        <button type="button" title="Italic" onClick={() => exec('italic')} className={toolClass}>
          <Italic className="w-4 h-4" />
        </button>
        <button type="button" title="Underline" onClick={() => exec('underline')} className={toolClass}>
          <Underline className="w-4 h-4" />
        </button>
        <div className="w-px h-5 bg-border mx-1.5" />
        <button type="button" title="Bullet list" onClick={() => exec('insertUnorderedList')} className={toolClass}>
          <List className="w-4 h-4" />
        </button>
        <button type="button" title="Numbered list" onClick={() => exec('insertOrderedList')} className={toolClass}>
          <ListOrdered className="w-4 h-4" />
        </button>
        <button type="button" title="Quote" onClick={() => exec('formatBlock', '<blockquote>')} className={toolClass}>
          <Quote className="w-4 h-4" />
        </button>
        <div className="w-px h-5 bg-border mx-1.5" />
        <button type="button" title="Undo" onClick={() => exec('undo')} className={toolClass}>
          <Undo2 className="w-4 h-4" />
        </button>
        <button type="button" title="Redo" onClick={() => exec('redo')} className={toolClass}>
          <Redo2 className="w-4 h-4" />
        </button>
      </div>

      <div
        ref={editorRef}
        contentEditable
        suppressContentEditableWarning
        onInput={handleInput}
        data-placeholder={placeholder}
        style={{ minHeight }}
        className={`editorial-editor px-5 py-4 text-[15px] text-ink leading-relaxed ${
          lined ? 'letter-lined font-serif text-[16px] leading-[32px]' : ''
        }`}
      />
    </div>
  );
};
