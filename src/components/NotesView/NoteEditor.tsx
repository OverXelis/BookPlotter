import { useEffect, useRef, useState } from 'react';
import { useEditor, EditorContent, Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import { Note } from '@/types';
import { TrashIcon } from '@/components/shared/Icons';

// Formatting toolbar component
function EditorToolbar({ editor }: { editor: Editor | null }) {
  if (!editor) return null;

  return (
    <div className="flex items-center gap-1 p-2 border-b border-surface-100 bg-surface-50/50 flex-wrap">
      {/* Headings */}
      <button
        onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
        className={`toolbar-btn ${editor.isActive('heading', { level: 1 }) ? 'active' : ''}`}
        title="Heading 1 (Ctrl+Alt+1)"
      >
        H1
      </button>
      <button
        onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        className={`toolbar-btn ${editor.isActive('heading', { level: 2 }) ? 'active' : ''}`}
        title="Heading 2 (Ctrl+Alt+2)"
      >
        H2
      </button>
      <button
        onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        className={`toolbar-btn ${editor.isActive('heading', { level: 3 }) ? 'active' : ''}`}
        title="Heading 3 (Ctrl+Alt+3)"
      >
        H3
      </button>

      <div className="w-px h-5 bg-surface-200 mx-1" />

      {/* Text formatting */}
      <button
        onClick={() => editor.chain().focus().toggleBold().run()}
        className={`toolbar-btn font-bold ${editor.isActive('bold') ? 'active' : ''}`}
        title="Bold (Ctrl+B)"
      >
        B
      </button>
      <button
        onClick={() => editor.chain().focus().toggleItalic().run()}
        className={`toolbar-btn italic ${editor.isActive('italic') ? 'active' : ''}`}
        title="Italic (Ctrl+I)"
      >
        I
      </button>
      <button
        onClick={() => editor.chain().focus().toggleStrike().run()}
        className={`toolbar-btn line-through ${editor.isActive('strike') ? 'active' : ''}`}
        title="Strikethrough (Ctrl+Shift+X)"
      >
        S
      </button>
      <button
        onClick={() => editor.chain().focus().toggleCode().run()}
        className={`toolbar-btn font-mono text-xs ${editor.isActive('code') ? 'active' : ''}`}
        title="Inline Code (Ctrl+E)"
      >
        {'</>'}
      </button>

      <div className="w-px h-5 bg-surface-200 mx-1" />

      {/* Lists */}
      <button
        onClick={() => editor.chain().focus().toggleBulletList().run()}
        className={`toolbar-btn ${editor.isActive('bulletList') ? 'active' : ''}`}
        title="Bullet List (Ctrl+Shift+8)"
      >
        •
      </button>
      <button
        onClick={() => editor.chain().focus().toggleOrderedList().run()}
        className={`toolbar-btn ${editor.isActive('orderedList') ? 'active' : ''}`}
        title="Numbered List (Ctrl+Shift+7)"
      >
        1.
      </button>

      <div className="w-px h-5 bg-surface-200 mx-1" />

      {/* Block elements */}
      <button
        onClick={() => editor.chain().focus().toggleBlockquote().run()}
        className={`toolbar-btn ${editor.isActive('blockquote') ? 'active' : ''}`}
        title="Quote (Ctrl+Shift+B)"
      >
        "
      </button>
      <button
        onClick={() => editor.chain().focus().toggleCodeBlock().run()}
        className={`toolbar-btn font-mono text-xs ${editor.isActive('codeBlock') ? 'active' : ''}`}
        title="Code Block (Ctrl+Alt+C)"
      >
        {'{ }'}
      </button>
      <button
        onClick={() => editor.chain().focus().setHorizontalRule().run()}
        className="toolbar-btn"
        title="Horizontal Rule"
      >
        —
      </button>

      <div className="w-px h-5 bg-surface-200 mx-1" />

      {/* Undo/Redo */}
      <button
        onClick={() => editor.chain().focus().undo().run()}
        disabled={!editor.can().undo()}
        className="toolbar-btn disabled:opacity-40"
        title="Undo (Ctrl+Z)"
      >
        ↩
      </button>
      <button
        onClick={() => editor.chain().focus().redo().run()}
        disabled={!editor.can().redo()}
        className="toolbar-btn disabled:opacity-40"
        title="Redo (Ctrl+Y)"
      >
        ↪
      </button>
    </div>
  );
}

interface NoteEditorProps {
  note: Note | undefined;
  onUpdate: (updates: Partial<Note>) => void;
  onDelete: () => void;
}

// Minimal HTML -> Markdown converter for clean copy
function htmlToMarkdown(html: string): string {
  const tmp = document.createElement('div');
  tmp.innerHTML = html;

  const traverse = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) {
      return (node.textContent || '').replace(/\s+/g, ' ');
    }
    if (!(node instanceof HTMLElement)) return '';
    const tag = node.tagName.toLowerCase();
    const content = Array.from(node.childNodes).map(traverse).join('').trim();

    switch (tag) {
      case 'strong':
      case 'b':
        return content ? `**${content}**` : '';
      case 'em':
      case 'i':
        return content ? `*${content}*` : '';
      case 'code':
        return content ? `\`${content}\`` : '';
      case 'h1':
        return content ? `# ${content}\n\n` : '';
      case 'h2':
        return content ? `## ${content}\n\n` : '';
      case 'h3':
        return content ? `### ${content}\n\n` : '';
      case 'ul':
        return Array.from(node.children)
          .map((li) => `- ${traverse(li).trim()}`)
          .join('\n') + '\n\n';
      case 'ol':
        return Array.from(node.children)
          .map((li, idx) => `${idx + 1}. ${traverse(li).trim()}`)
          .join('\n') + '\n\n';
      case 'p':
        return content ? `${content}\n\n` : '\n';
      case 'br':
        return '  \n';
      default:
        return Array.from(node.childNodes).map(traverse).join('');
    }
  };

  return traverse(tmp).trim();
}

export default function NoteEditor({ note, onUpdate, onDelete }: NoteEditorProps) {
  const [title, setTitle] = useState(note?.title || '');
  const debounceRef = useRef<number>();

  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({
        placeholder: 'Start writing... Use toolbar or shortcuts (Ctrl+B bold, Ctrl+I italic)',
      }),
    ],
    content: note?.content || '',
    autofocus: 'end',
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      window.clearTimeout(debounceRef.current);
      debounceRef.current = window.setTimeout(() => {
        onUpdate({ content: html });
      }, 250);
    },
  }, [note?.id]);

  // Sync title when note changes
  useEffect(() => {
    setTitle(note?.title || '');
    if (editor && note) {
      editor.commands.setContent(note.content || '', false);
    }
  }, [note?.id]);

  const handleTitleChange = (value: string) => {
    setTitle(value);
    onUpdate({ title: value });
  };

  const handleCopyMarkdown = async () => {
    if (!note) return;
    const markdown = htmlToMarkdown(note.content || '');
    await navigator.clipboard.writeText(markdown || note.title || '');
  };

  const handleCopyHtml = async () => {
    if (!note) return;
    await navigator.clipboard.writeText(note.content || '');
  };

  const disabled = !note;

  return (
    <div className="flex-1 flex flex-col bg-surface-50 overflow-hidden">
      <div className="flex items-center gap-2 px-6 py-4 border-b border-surface-100 bg-white">
        <input
          value={title}
          onChange={(e) => handleTitleChange(e.target.value)}
          placeholder="Note title"
          disabled={disabled}
          className="flex-1 text-lg font-semibold bg-transparent border-none focus:outline-none focus:ring-0 disabled:opacity-60"
        />
        <div className="flex items-center gap-2">
          <button
            onClick={handleCopyMarkdown}
            disabled={disabled}
            className="btn-secondary text-sm px-3 py-2 disabled:opacity-60"
          >
            Copy MD
          </button>
          <button
            onClick={handleCopyHtml}
            disabled={disabled}
            className="btn-secondary text-sm px-3 py-2 disabled:opacity-60"
          >
            Copy HTML
          </button>
          <button
            onClick={onDelete}
            disabled={disabled}
            className="btn-icon text-surface-400 hover:text-red-500 disabled:opacity-60"
            title="Delete note"
          >
            <TrashIcon className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto">
        <div className="p-6">
          <div className="bg-white rounded-2xl border border-surface-100 shadow-sm overflow-hidden">
            <EditorToolbar editor={editor} />
            <div className="p-6">
              {editor ? (
                <EditorContent editor={editor} />
              ) : (
                <div className="text-surface-400 text-sm">Loading editor...</div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

