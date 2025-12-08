import { useState, useCallback } from 'react';
import { useProjectStore } from '@/stores/projectStore';
import { useUIStore } from '@/stores/uiStore';
import EmptyState from '@/components/shared/EmptyState';
import { BookIcon } from '@/components/shared/Icons';
import type { MindMapViewMode, MindMapFilterState } from './types';
import MindMapFilters from './MindMapFilters';
import TagLanesView from './TagLanesView';
import ForceGraphView from './ForceGraphView';

const defaultFilters: MindMapFilterState = {
  selectedTags: [],
  showUntagged: true,
  highlightedSceneId: null,
};

export default function MindMapView() {
  const { project, getAllScenes } = useProjectStore();
  const { setCurrentView } = useUIStore();
  
  const [viewMode, setViewMode] = useState<MindMapViewMode>('tag-lanes');
  const [filters, setFilters] = useState<MindMapFilterState>(defaultFilters);
  
  const allScenes = getAllScenes();
  
  const handleFilterChange = useCallback((updates: Partial<MindMapFilterState>) => {
    setFilters(prev => ({ ...prev, ...updates }));
  }, []);
  
  // Show empty state if no scenes
  if (allScenes.length === 0) {
    return (
      <div className="h-full flex items-center justify-center bg-surface-50">
        <EmptyState
          icon={<BookIcon className="w-16 h-16" />}
          title="No Scenes Yet"
          description="Create scenes in the Planner view to visualize your story connections."
          action={{
            label: 'Go to Planner',
            onClick: () => setCurrentView('planner'),
          }}
        />
      </div>
    );
  }
  
  // Show message if no tags created yet
  if (project.tags.length === 0) {
    return (
      <div className="h-full flex items-center justify-center bg-surface-50">
        <EmptyState
          icon={<BookIcon className="w-16 h-16" />}
          title="No Tags Created"
          description="Create tags in the Characters & Tags view and assign them to scenes to see connections in the mind map."
          action={{
            label: 'Create Tags',
            onClick: () => setCurrentView('characters'),
          }}
        />
      </div>
    );
  }
  
  return (
    <div className="h-full flex flex-col bg-surface-50">
      {/* Filter bar */}
      <MindMapFilters
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        filters={filters}
        onFilterChange={handleFilterChange}
      />
      
      {/* View content */}
      <div className="flex-1 overflow-hidden">
        {viewMode === 'tag-lanes' ? (
          <TagLanesView 
            filters={filters} 
            onFilterChange={handleFilterChange}
          />
        ) : (
          <ForceGraphView 
            filters={filters} 
            onFilterChange={handleFilterChange}
          />
        )}
      </div>
    </div>
  );
}
