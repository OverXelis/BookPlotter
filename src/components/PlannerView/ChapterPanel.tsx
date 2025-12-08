import { useState } from 'react';
import type { Chapter } from '@/types';
import { useProjectStore } from '@/stores/projectStore';
import { useUIStore } from '@/stores/uiStore';
import { ChevronRightIcon, ChevronDownIcon, PlusIcon, TrashIcon, EditIcon, SceneIcon, DownloadIcon } from '@/components/shared/Icons';
import { formatChapterForExport, downloadTextFile } from '@/utils/exportUtils';

// Sequel icon component
function SequelIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
    </svg>
  );
}

interface ChapterPanelProps {
  chapter: Chapter;
  actId: string;
}

export default function ChapterPanel({ chapter, actId }: ChapterPanelProps) {
  const { updateChapter, deleteChapter, addScene, addStandaloneSequel, project, getAct } = useProjectStore();
  const { expandedChapters, toggleChapterExpanded, selection, setSelection } = useUIStore();
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(chapter.name);
  
  const isExpanded = expandedChapters.has(chapter.id);
  const isSelected = selection.chapterId === chapter.id && !selection.sceneId;
  
  const handleToggle = () => {
    toggleChapterExpanded(chapter.id);
  };
  
  const handleSelect = () => {
    setSelection({ actId, chapterId: chapter.id, sceneId: null });
  };
  
  const handleSaveName = () => {
    updateChapter(actId, chapter.id, { name: editName });
    setIsEditing(false);
  };
  
  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm(`Delete "${chapter.name}" and all its scenes?`)) {
      deleteChapter(actId, chapter.id);
    }
  };
  
  const handleExport = (e: React.MouseEvent) => {
    e.stopPropagation();
    const act = getAct(actId);
    if (act) {
      const content = formatChapterForExport(chapter, act, project);
      const filename = `${chapter.name.replace(/[^a-z0-9]/gi, '_')}.txt`;
      downloadTextFile(content, filename);
    }
  };
  
  const handleAddScene = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    addScene(actId, chapter.id);
    if (!isExpanded) {
      toggleChapterExpanded(chapter.id);
    }
  };
  
  const handleAddSequel = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    addStandaloneSequel(actId, chapter.id);
    if (!isExpanded) {
      toggleChapterExpanded(chapter.id);
    }
  };
  
  const handleSceneClick = (sceneId: string) => {
    setSelection({ actId, chapterId: chapter.id, sceneId });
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
        
        <div className="w-2 h-2 rounded-full bg-secondary-400 flex-shrink-0" />
        
        {isEditing ? (
          <input
            type="text"
            value={editName}
            onChange={(e) => setEditName(e.target.value)}
            onBlur={handleSaveName}
            onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
            className="flex-1 px-2 py-0.5 text-sm border-2 border-secondary-500 bg-secondary-50 rounded focus:outline-none focus:ring-2 focus:ring-secondary-400 focus:ring-offset-1 font-medium text-surface-800"
            autoFocus
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <span className="flex-1 text-sm truncate">{chapter.name}</span>
        )}
        
        <div className="hidden group-hover:flex items-center gap-1">
          <button
            onClick={(e) => { e.stopPropagation(); setIsEditing(true); setEditName(chapter.name); }}
            className="p-1 text-surface-400 hover:text-surface-600 rounded"
            title="Rename"
          >
            <EditIcon className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleExport}
            className="p-1 text-surface-400 hover:text-primary-600 rounded"
            title="Export Chapter"
          >
            <DownloadIcon className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleAddScene}
            className="p-1 text-surface-400 hover:text-accent-600 rounded"
            title="Add Scene"
          >
            <PlusIcon className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleDelete}
            className="p-1 text-surface-400 hover:text-red-500 rounded"
            title="Delete Chapter"
          >
            <TrashIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
      
      {isExpanded && (
        <div className="tree-children">
          {chapter.scenes.length === 0 ? (
            <div className="flex gap-2 w-[calc(100%-1rem)]">
              <button
                onClick={() => handleAddScene()}
                className="flex-1 py-2 text-sm text-surface-500 hover:text-accent-600 hover:bg-accent-50 rounded-xl border border-dashed border-surface-200 hover:border-accent-300 transition-colors flex items-center justify-center gap-1.5"
              >
                <SceneIcon className="w-4 h-4" />
                Scene
              </button>
              <button
                onClick={() => handleAddSequel()}
                className="flex-1 py-2 text-sm text-surface-500 hover:text-warm-600 hover:bg-warm-50 rounded-xl border border-dashed border-surface-200 hover:border-warm-300 transition-colors flex items-center justify-center gap-1.5"
              >
                <SequelIcon className="w-4 h-4" />
                Sequel
              </button>
            </div>
          ) : (
            <>
              {chapter.scenes.map((scene) => (
                <div
                  key={scene.id}
                  className={`tree-item-content group cursor-pointer ${
                    selection.sceneId === scene.id ? 'active' : ''
                  }`}
                  onClick={() => handleSceneClick(scene.id)}
                >
                  {scene.isStandaloneSequel ? (
                    <SequelIcon className="w-4 h-4 text-warm-500 flex-shrink-0" />
                  ) : (
                    <SceneIcon className="w-4 h-4 text-accent-500 flex-shrink-0" />
                  )}
                  <span className="flex-1 text-sm truncate">{scene.name}</span>
                  {!scene.isStandaloneSequel && scene.sequel && (
                    <span className="text-xs text-warm-500 bg-warm-50 px-1.5 py-0.5 rounded-full">
                      +S
                    </span>
                  )}
                </div>
              ))}
              <div className="flex gap-2 w-[calc(100%-1rem)] mt-1">
                <button
                  onClick={() => handleAddScene()}
                  className="flex-1 py-2 text-sm text-surface-500 hover:text-accent-600 hover:bg-accent-50 rounded-xl border border-dashed border-surface-200 hover:border-accent-300 transition-colors flex items-center justify-center gap-1.5"
                >
                  <SceneIcon className="w-4 h-4" />
                  Scene
                </button>
                <button
                  onClick={() => handleAddSequel()}
                  className="flex-1 py-2 text-sm text-surface-500 hover:text-warm-600 hover:bg-warm-50 rounded-xl border border-dashed border-surface-200 hover:border-warm-300 transition-colors flex items-center justify-center gap-1.5"
                >
                  <SequelIcon className="w-4 h-4" />
                  Sequel
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

