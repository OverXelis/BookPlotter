import { useMemo, useState } from 'react';
import { useProjectStore } from '@/stores/projectStore';
import { useUIStore } from '@/stores/uiStore';
import EmptyState from '@/components/shared/EmptyState';
import { TagIcon, SceneIcon } from '@/components/shared/Icons';

export default function TimelineView() {
  const { project, getAllScenes } = useProjectStore();
  const { timelineFilters, toggleTagFilter, setTimelineFilters, setCurrentView, setSelection } = useUIStore();
  const [hoveredScene, setHoveredScene] = useState<string | null>(null);
  
  const allScenes = getAllScenes();
  
  // Group scenes by tag
  const scenesByTag = useMemo(() => {
    const groups: Record<string, typeof allScenes> = {
      untagged: [],
    };
    
    // Initialize groups for each tag
    project.tags.forEach(tag => {
      groups[tag.id] = [];
    });
    
    // Assign scenes to groups
    allScenes.forEach(sceneData => {
      if (sceneData.scene.tags.length === 0) {
        groups.untagged.push(sceneData);
      } else {
        sceneData.scene.tags.forEach(tagId => {
          if (groups[tagId]) {
            groups[tagId].push(sceneData);
          }
        });
      }
    });
    
    return groups;
  }, [allScenes, project.tags]);
  
  const handleSceneClick = (actId: string, chapterId: string, sceneId: string) => {
    setSelection({ actId, chapterId, sceneId });
    setCurrentView('planner');
  };
  
  // Filter tags based on selection
  const visibleTags = timelineFilters.selectedTags.length > 0
    ? project.tags.filter(t => timelineFilters.selectedTags.includes(t.id))
    : project.tags;
  
  const showUntagged = timelineFilters.selectedTags.length === 0 || timelineFilters.showAllScenes;
  
  if (allScenes.length === 0) {
    return (
      <div className="h-full flex items-center justify-center">
        <EmptyState
          icon={<SceneIcon className="w-16 h-16" />}
          title="No Scenes Yet"
          description="Create scenes in the Planner view to see them appear in the timeline."
          action={{
            label: 'Go to Planner',
            onClick: () => setCurrentView('planner'),
          }}
        />
      </div>
    );
  }
  
  return (
    <div className="h-full flex flex-col">
      {/* Filter bar */}
      <div className="flex-shrink-0 px-6 py-4 bg-white border-b border-surface-100">
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium text-surface-600">Filter by tag:</span>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setTimelineFilters({ selectedTags: [], showAllScenes: true })}
              className={`badge transition-all ${
                timelineFilters.selectedTags.length === 0
                  ? 'bg-primary-100 text-primary-700 ring-2 ring-primary-300'
                  : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
              }`}
            >
              All
            </button>
            {project.tags.map(tag => (
              <button
                key={tag.id}
                onClick={() => toggleTagFilter(tag.id)}
                className={`badge transition-all ${
                  timelineFilters.selectedTags.includes(tag.id)
                    ? 'ring-2 ring-offset-1'
                    : 'opacity-60 hover:opacity-80'
                }`}
                style={{
                  backgroundColor: `${tag.color}30`,
                  color: tag.color,
                  ...(timelineFilters.selectedTags.includes(tag.id) ? { 
                    boxShadow: `0 0 0 2px ${tag.color}40` 
                  } : {}),
                }}
              >
                {tag.name}
              </button>
            ))}
          </div>
        </div>
      </div>
      
      {/* Timeline content */}
      <div className="flex-1 overflow-auto p-6">
        <div className="min-w-[800px]">
          {/* Act/Chapter headers */}
          <div className="flex mb-4 border-b border-surface-200 pb-2">
            <div className="w-40 flex-shrink-0" />
            <div className="flex-1 flex">
              {project.acts.map(act => (
                <div key={act.id} className="flex-1 min-w-0">
                  <div className="font-display font-semibold text-surface-700 text-sm px-2">
                    {act.name}
                  </div>
                  <div className="flex text-xs text-surface-400 mt-1">
                    {act.chapters.map(chapter => (
                      <div key={chapter.id} className="flex-1 px-2 truncate">
                        {chapter.name}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
          
          {/* Tag rows */}
          {visibleTags.map(tag => {
            const tagScenes = scenesByTag[tag.id] || [];
            if (tagScenes.length === 0) return null;
            
            return (
              <div key={tag.id} className="timeline-row group">
                <div 
                  className="timeline-label flex items-center gap-2"
                  style={{ borderLeftColor: tag.color, borderLeftWidth: 4 }}
                >
                  <div 
                    className="w-3 h-3 rounded-full flex-shrink-0"
                    style={{ backgroundColor: tag.color }}
                  />
                  <span className="truncate">{tag.name}</span>
                </div>
                <div className="timeline-content">
                  {project.acts.map(act => (
                    <div key={act.id} className="flex-1 flex">
                      {act.chapters.map(chapter => {
                        const chapterScenes = tagScenes.filter(
                          s => s.actId === act.id && s.chapterId === chapter.id
                        );
                        return (
                          <div key={chapter.id} className="flex-1 flex flex-wrap gap-1 px-1">
                            {chapterScenes.map(({ scene, actId, chapterId }) => (
                              <button
                                key={scene.id}
                                onClick={() => handleSceneClick(actId, chapterId, scene.id)}
                                onMouseEnter={() => setHoveredScene(scene.id)}
                                onMouseLeave={() => setHoveredScene(null)}
                                className="timeline-item relative"
                                style={{
                                  backgroundColor: `${tag.color}20`,
                                  color: tag.color,
                                  borderLeft: `3px solid ${tag.color}`,
                                }}
                              >
                                {scene.name}
                                {hoveredScene === scene.id && (
                                  <div className="absolute bottom-full left-0 mb-2 p-3 bg-white rounded-xl shadow-lg border border-surface-100 z-10 w-64 text-left">
                                    <div className="font-medium text-surface-800 text-sm">{scene.name}</div>
                                    {scene.goal && (
                                      <p className="text-xs text-surface-500 mt-1 line-clamp-2">
                                        <strong>Goal:</strong> {scene.goal}
                                      </p>
                                    )}
                                    {scene.sequel && (
                                      <div className="mt-1 text-xs text-warm-600">Has sequel</div>
                                    )}
                                  </div>
                                )}
                              </button>
                            ))}
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
          
          {/* Untagged row */}
          {showUntagged && scenesByTag.untagged.length > 0 && (
            <div className="timeline-row group">
              <div className="timeline-label flex items-center gap-2 text-surface-400 italic">
                <TagIcon className="w-4 h-4" />
                <span>Untagged</span>
              </div>
              <div className="timeline-content">
                {project.acts.map(act => (
                  <div key={act.id} className="flex-1 flex">
                    {act.chapters.map(chapter => {
                      const chapterScenes = scenesByTag.untagged.filter(
                        s => s.actId === act.id && s.chapterId === chapter.id
                      );
                      return (
                        <div key={chapter.id} className="flex-1 flex flex-wrap gap-1 px-1">
                          {chapterScenes.map(({ scene, actId, chapterId }) => (
                            <button
                              key={scene.id}
                              onClick={() => handleSceneClick(actId, chapterId, scene.id)}
                              onMouseEnter={() => setHoveredScene(scene.id)}
                              onMouseLeave={() => setHoveredScene(null)}
                              className="timeline-item bg-surface-100 text-surface-600 border-l-3 border-surface-300 relative"
                            >
                              {scene.name}
                              {hoveredScene === scene.id && (
                                <div className="absolute bottom-full left-0 mb-2 p-3 bg-white rounded-xl shadow-lg border border-surface-100 z-10 w-64 text-left">
                                  <div className="font-medium text-surface-800 text-sm">{scene.name}</div>
                                  {scene.goal && (
                                    <p className="text-xs text-surface-500 mt-1 line-clamp-2">
                                      <strong>Goal:</strong> {scene.goal}
                                    </p>
                                  )}
                                </div>
                              )}
                            </button>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      
      {/* Legend */}
      <div className="flex-shrink-0 px-6 py-3 bg-white border-t border-surface-100">
        <div className="flex items-center gap-6 text-xs text-surface-500">
          <span>Click a scene to edit it in the Planner view</span>
          <span>•</span>
          <span>{allScenes.length} total scenes</span>
          <span>•</span>
          <span>{project.tags.length} tags</span>
        </div>
      </div>
    </div>
  );
}

