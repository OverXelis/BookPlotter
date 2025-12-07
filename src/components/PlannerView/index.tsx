import { useState } from 'react';
import { useProjectStore } from '@/stores/projectStore';
import { useUIStore } from '@/stores/uiStore';
import ActPanel from './ActPanel';
import SceneEditor from './SceneEditor';
import EmptyState from '@/components/shared/EmptyState';
import { PlusIcon, BookIcon } from '@/components/shared/Icons';

export default function PlannerView() {
  const { project, addAct } = useProjectStore();
  const { selection } = useUIStore();
  const [editingProjectInfo, setEditingProjectInfo] = useState(false);
  
  const selectedScene = selection.sceneId && selection.actId && selection.chapterId
    ? project.acts
        .find(a => a.id === selection.actId)
        ?.chapters.find(c => c.id === selection.chapterId)
        ?.scenes.find(s => s.id === selection.sceneId)
    : null;
  
  return (
    <div className="flex h-full">
      {/* Left panel - Tree structure */}
      <div className="w-80 flex-shrink-0 bg-white border-r border-surface-100 flex flex-col">
        {/* Project info header */}
        <div className="p-4 border-b border-surface-100">
          <ProjectInfoHeader 
            editing={editingProjectInfo} 
            onToggleEdit={() => setEditingProjectInfo(!editingProjectInfo)} 
          />
        </div>
        
        {/* Tree panel */}
        <div className="flex-1 overflow-y-auto p-3">
          {project.acts.length === 0 ? (
            <div className="text-center py-8 text-surface-400">
              <p className="mb-4 text-sm">No acts yet</p>
              <button 
                onClick={addAct}
                className="btn-primary text-sm"
              >
                <PlusIcon className="w-4 h-4 mr-1" />
                Add First Act
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {project.acts.map((act) => (
                <ActPanel key={act.id} act={act} />
              ))}
              
              <button
                onClick={addAct}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-surface-500 hover:text-surface-700 hover:bg-surface-50 rounded-xl transition-colors"
              >
                <PlusIcon className="w-4 h-4" />
                Add Act
              </button>
            </div>
          )}
        </div>
      </div>
      
      {/* Right panel - Editor */}
      <div className="flex-1 overflow-y-auto bg-surface-50">
        {selectedScene ? (
          <SceneEditor
            scene={selectedScene}
            actId={selection.actId!}
            chapterId={selection.chapterId!}
          />
        ) : (
          <EmptyState
            icon={<BookIcon className="w-16 h-16" />}
            title="No Scene Selected"
            description="Select a scene from the tree on the left to view and edit its details, or create a new scene to get started."
          />
        )}
      </div>
    </div>
  );
}

function ProjectInfoHeader({ editing, onToggleEdit }: { editing: boolean; onToggleEdit: () => void }) {
  const { project, updateProjectInfo } = useProjectStore();
  
  if (editing) {
    return (
      <div className="space-y-3 animate-fade-in">
        <input
          type="text"
          value={project.name}
          onChange={(e) => updateProjectInfo({ name: e.target.value })}
          placeholder="Project Name"
          className="input text-sm"
        />
        <input
          type="text"
          value={project.author}
          onChange={(e) => updateProjectInfo({ author: e.target.value })}
          placeholder="Author"
          className="input text-sm"
        />
        <input
          type="text"
          value={project.genre}
          onChange={(e) => updateProjectInfo({ genre: e.target.value })}
          placeholder="Genre"
          className="input text-sm"
        />
        <textarea
          value={project.logline}
          onChange={(e) => updateProjectInfo({ logline: e.target.value })}
          placeholder="Logline / Summary"
          className="textarea text-sm"
          rows={2}
        />
        <button onClick={onToggleEdit} className="btn-secondary text-sm w-full">
          Done
        </button>
      </div>
    );
  }
  
  return (
    <div 
      className="cursor-pointer hover:bg-surface-50 rounded-xl p-2 -m-2 transition-colors"
      onClick={onToggleEdit}
    >
      <h2 className="font-display font-semibold text-surface-800 truncate">
        {project.name || 'Untitled Project'}
      </h2>
      {project.author && (
        <p className="text-sm text-surface-500 truncate">by {project.author}</p>
      )}
      {project.genre && (
        <p className="text-xs text-surface-400 mt-1">{project.genre}</p>
      )}
      <p className="text-xs text-primary-500 mt-2 hover:text-primary-600">
        Click to edit project info
      </p>
    </div>
  );
}

