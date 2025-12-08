import { useMemo, useState } from 'react';
import type { Note } from '@/types';
import { SearchIcon, PlusIcon, TrashIcon } from '@/components/shared/Icons';

interface NoteListProps {
  notes: Note[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onAdd: () => void;
  onDelete: (id: string) => void;
}

export default function NoteList({ notes, selectedId, onSelect, onAdd, onDelete }: NoteListProps) {
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const lower = query.toLowerCase();
    const sorted = [...notes].sort(
      (a, b) => new Date(b.lastModified).getTime() - new Date(a.lastModified).getTime()
    );
    if (!query.trim()) return sorted;
    return sorted.filter((note) =>
      (note.title || 'Untitled Note').toLowerCase().includes(lower)
    );
  }, [notes, query]);

  return (
    <div className="w-80 flex-shrink-0 border-r border-surface-100 bg-white flex flex-col">
      <div className="p-3 flex gap-2">
        <div className="flex-1 relative">
          <SearchIcon className="w-4 h-4 text-surface-300 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search notes..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-surface-200 focus:border-primary-300 focus:ring-2 focus:ring-primary-100 text-sm"
          />
        </div>
        <button
          onClick={onAdd}
          className="btn-primary px-3 py-2 rounded-lg text-sm flex items-center gap-1"
        >
          <PlusIcon className="w-4 h-4" />
          New
        </button>
      </div>

      <div className="flex-1 overflow-y-auto">
        {filtered.length === 0 && (
          <div className="px-4 py-6 text-center text-surface-400 text-sm">
            No notes yet
          </div>
        )}
        <div className="space-y-2 p-3">
          {filtered.map((note) => {
            const isActive = selectedId === note.id;
            return (
              <div
                key={note.id}
                onClick={() => onSelect(note.id)}
                className={`group rounded-xl border transition-all cursor-pointer ${
                  isActive
                    ? 'border-primary-200 bg-primary-50 shadow-sm'
                    : 'border-surface-100 hover:border-primary-100 hover:bg-surface-50'
                }`}
              >
                <div className="w-full text-left p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-medium text-surface-800 truncate">
                        {note.title || 'Untitled Note'}
                      </div>
                      <div className="text-xs text-surface-400">
                        {new Date(note.lastModified).toLocaleString()}
                      </div>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(note.id);
                      }}
                      className="opacity-0 group-hover:opacity-100 text-surface-400 hover:text-red-500 transition"
                      title="Delete note"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

