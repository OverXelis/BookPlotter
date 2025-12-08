import { useEffect, useMemo, useState } from 'react';
import { useProjectStore } from '@/stores/projectStore';
import NoteList from './NoteList';
import NoteEditor from './NoteEditor';
import EmptyState from '@/components/shared/EmptyState';
import { DocumentIcon } from '@/components/shared/Icons';

export default function NotesView() {
  const { project, addNote, updateNote, deleteNote } = useProjectStore();
  const notes = project.notes;
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    if (notes.length > 0 && !selectedId) {
      setSelectedId(notes[0].id);
    } else if (notes.length === 0) {
      setSelectedId(null);
    }
  }, [notes.length, selectedId]);

  const selectedNote = useMemo(
    () => notes.find((n) => n.id === selectedId),
    [notes, selectedId]
  );

  const handleAddNote = () => {
    const newNote = addNote();
    setSelectedId(newNote.id);
  };

  const handleDeleteNote = (noteId: string) => {
    const proceed = window.confirm('Delete this note?');
    if (!proceed) return;
    deleteNote(noteId);
    if (selectedId === noteId) {
      const remaining = notes.filter((n) => n.id !== noteId);
      setSelectedId(remaining[0]?.id || null);
    }
  };

  const handleUpdateNote = (updates: Partial<typeof selectedNote>) => {
    if (!selectedId) return;
    updateNote(selectedId, updates);
  };

  if (notes.length === 0) {
    return (
      <div className="h-full flex items-center justify-center bg-surface-50">
        <EmptyState
          icon={<DocumentIcon className="w-16 h-16" />}
          title="No Notes Yet"
          description="Create your first note to jot quick ideas or references."
          action={{
            label: 'New Note',
            onClick: handleAddNote,
          }}
        />
      </div>
    );
  }

  return (
    <div className="h-full flex overflow-hidden">
      <NoteList
        notes={notes}
        selectedId={selectedId}
        onSelect={setSelectedId}
        onAdd={handleAddNote}
        onDelete={handleDeleteNote}
      />
      <NoteEditor
        note={selectedNote}
        onUpdate={handleUpdateNote}
        onDelete={() => selectedId && handleDeleteNote(selectedId)}
      />
    </div>
  );
}

