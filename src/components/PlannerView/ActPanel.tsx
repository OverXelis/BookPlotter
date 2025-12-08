import { useState } from 'react';
import type { Act } from '@/types';
import { useProjectStore } from '@/stores/projectStore';
import { useUIStore } from '@/stores/uiStore';
import ChapterPanel from './ChapterPanel';
import { ChevronRightIcon, ChevronDownIcon, PlusIcon, TrashIcon, EditIcon, DownloadIcon } from '@/components/shared/Icons';
import { formatActForExport, downloadTextFile } from '@/utils/exportUtils';

interface ActPanelProps {
  act: Act;
}

export default function ActPanel({ act }: ActPanelProps) {
  const { updateAct, deleteAct, addChapter, project } = useProjectStore();
  const { expandedActs, toggleActExpanded, selection, setSelection } = useUIStore();
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(act.name);
  
  const isExpanded = expandedActs.has(act.id);
  const isSelected = selection.actId === act.id && !selection.chapterId;
  
  const handleToggle = () => {
    toggleActExpanded(act.id);
  };
  
  const handleSelect = () => {
    setSelection({ actId: act.id, chapterId: null, sceneId: null });
  };
  
  const handleSaveName = () => {
    updateAct(act.id, { name: editName });
    setIsEditing(false);
  };
  
  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm(`Delete "${act.name}" and all its chapters and scenes?`)) {
      deleteAct(act.id);
    }
  };
  
  const handleAddChapter = (e: React.MouseEvent) => {
    e.stopPropagation();
    addChapter(act.id);
    if (!isExpanded) {
      toggleActExpanded(act.id);
    }
  };
  
  const handleExport = (e: React.MouseEvent) => {
    e.stopPropagation();
    const content = formatActForExport(act, project);
    const filename = `${act.name.replace(/[^a-z0-9]/gi, '_')}.txt`;
    downloadTextFile(content, filename);
  };
  
  return (
    <div className="tree-item">
      <div
        className={`tree-item-content group ${isSelected ? 'active' : ''}`}
        onClick={handleSelect}
      >
        <button
          onClick={(e) => { e.stopPropagation(); handleToggle(); }}
          className="tree-expand-btn"
        >
          {isExpanded ? (
            <ChevronDownIcon className="w-4 h-4 text-surface-400" />
          ) : (
            <ChevronRightIcon className="w-4 h-4 text-surface-400" />
          )}
        </button>
        
        <div className="w-2 h-2 rounded-full bg-primary-400 flex-shrink-0" />
        
        {isEditing ? (
          <input
            type="text"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            onBlur={handleSaveName}
            onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
            className="flex-1 px-2 py-0.5 text-sm border-2 border-primary-500 bg-primary-50 rounded focus:outline-none focus:ring-2 focus:ring-primary-400 focus:ring-offset-1 font-medium text-surface-800"
            autoFocus
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <span className="flex-1 text-sm font-medium truncate">{act.name}</span>
        )}
        
        <div className="hidden group-hover:flex items-center gap-1">
          <button
            onClick={(e) => { e.stopPropagation(); setIsEditing(true); setEditName(act.name); }}
            className="p-1 text-surface-400 hover:text-surface-600 rounded"
            title="Rename"
          >
            <EditIcon className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleExport}
            className="p-1 text-surface-400 hover:text-primary-600 rounded"
            title="Export Act"
          >
            <DownloadIcon className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleAddChapter}
            className="p-1 text-surface-400 hover:text-primary-600 rounded"
            title="Add Chapter"
          >
            <PlusIcon className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleDelete}
            className="p-1 text-surface-400 hover:text-red-500 rounded"
            title="Delete Act"
          >
            <TrashIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
      
      {isExpanded && (
        <div className="tree-children">
          {act.chapters.length === 0 ? (
            <button
              onClick={handleAddChapter}
              className="w-[calc(100%-1rem)] py-2 text-sm text-surface-500 hover:text-secondary-600 hover:bg-secondary-50 rounded-xl border border-dashed border-surface-200 hover:border-secondary-300 transition-colors flex items-center justify-center gap-2"
            >
              <PlusIcon className="w-4 h-4" />
              Create Chapter
            </button>
          ) : (
            <>
              {act.chapters.map((chapter) => (
                <ChapterPanel key={chapter.id} chapter={chapter} actId={act.id} />
              ))}
              <button
                onClick={handleAddChapter}
                className="w-[calc(100%-1rem)] py-2 text-sm text-surface-500 hover:text-secondary-600 hover:bg-secondary-50 rounded-xl border border-dashed border-surface-200 hover:border-secondary-300 transition-colors flex items-center justify-center gap-2"
              >
                <PlusIcon className="w-4 h-4" />
                Create Chapter
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

