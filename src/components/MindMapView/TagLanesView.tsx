import { useMemo, useState, useCallback, useRef, useEffect } from 'react';
import { useProjectStore } from '@/stores/projectStore';
import { useUIStore } from '@/stores/uiStore';
import type { SceneWithContext, MindMapFilterState, SceneConnection } from './types';
import { calculateConnections, getConnectedSceneIds, filterConnectionsByTags, getConnectionColor, getConnectionWidth } from './connectionUtils';

interface TagLanesViewProps {
  filters: MindMapFilterState;
  onFilterChange: (filters: Partial<MindMapFilterState>) => void;
}

export default function TagLanesView({ filters, onFilterChange }: TagLanesViewProps) {
  const { project, getAllScenes } = useProjectStore();
  const { setCurrentView, setSelection, setExpandedActs, setExpandedChapters } = useUIStore();
  const containerRef = useRef<HTMLDivElement>(null);
  const [nodePositions, setNodePositions] = useState<Map<string, { x: number; y: number }>>(new Map());

  // Get all scenes with context
  const scenesWithContext: SceneWithContext[] = useMemo(() => {
    const scenes: SceneWithContext[] = [];
    project.acts.forEach((act, actIndex) => {
      act.chapters.forEach((chapter, chapterIndex) => {
        chapter.scenes.forEach((scene, sceneIndex) => {
          scenes.push({
            scene,
            actId: act.id,
            chapterId: chapter.id,
            actName: act.name,
            chapterName: chapter.name,
            actIndex,
            chapterIndex,
            sceneIndex,
          });
        });
      });
    });
    return scenes;
  }, [project.acts]);

  // Calculate connections
  const connectionAnalysis = useMemo(() => 
    calculateConnections(scenesWithContext),
    [scenesWithContext]
  );

  // Filter connections based on selected tags
  const visibleConnections = useMemo(() => {
    let connections = connectionAnalysis.connections;
    if (filters.selectedTags.length > 0) {
      connections = filterConnectionsByTags(connections, filters.selectedTags);
    }
    return connections;
  }, [connectionAnalysis.connections, filters.selectedTags]);

  // Build tag color map
  const tagColors = useMemo(() => {
    const map = new Map<string, string>();
    project.tags.forEach(tag => map.set(tag.id, tag.color));
    return map;
  }, [project.tags]);

  // Group scenes by tag for lanes
  const tagLanes = useMemo(() => {
    const lanes: { tagId: string; tagName: string; tagColor: string; scenes: SceneWithContext[] }[] = [];
    
    // Create a lane for each tag
    const filteredTags = filters.selectedTags.length > 0
      ? project.tags.filter(t => filters.selectedTags.includes(t.id))
      : project.tags;

    filteredTags.forEach(tag => {
      const tagScenes = scenesWithContext.filter(s => s.scene.tags.includes(tag.id));
      if (tagScenes.length > 0) {
        lanes.push({
          tagId: tag.id,
          tagName: tag.name,
          tagColor: tag.color,
          scenes: tagScenes,
        });
      }
    });

    // Add untagged lane if showing all or explicitly requested
    if (filters.showUntagged || filters.selectedTags.length === 0) {
      const untaggedScenes = scenesWithContext.filter(s => s.scene.tags.length === 0);
      if (untaggedScenes.length > 0) {
        lanes.push({
          tagId: 'untagged',
          tagName: 'Untagged',
          tagColor: '#9ca3af',
          scenes: untaggedScenes,
        });
      }
    }

    return lanes;
  }, [project.tags, scenesWithContext, filters.selectedTags, filters.showUntagged]);

  // Calculate total columns (chapters across all acts)
  const columns = useMemo(() => {
    const cols: { actId: string; actName: string; chapterId: string; chapterName: string; actIndex: number }[] = [];
    project.acts.forEach((act, actIndex) => {
      act.chapters.forEach(chapter => {
        cols.push({
          actId: act.id,
          actName: act.name,
          chapterId: chapter.id,
          chapterName: chapter.name,
          actIndex,
        });
      });
    });
    return cols;
  }, [project.acts]);

  // Connected scenes for highlighting
  const connectedSceneIds = useMemo(() => {
    if (!filters.highlightedSceneId) return new Set<string>();
    const ids = getConnectedSceneIds(filters.highlightedSceneId, connectionAnalysis.connectionsByScene);
    return new Set(ids);
  }, [filters.highlightedSceneId, connectionAnalysis.connectionsByScene]);

  // Handle scene click
  const handleSceneClick = useCallback((ctx: SceneWithContext) => {
    setExpandedActs([ctx.actId]);
    setExpandedChapters([ctx.chapterId]);
    setSelection({ actId: ctx.actId, chapterId: ctx.chapterId, sceneId: ctx.scene.id });
    setCurrentView('planner');
  }, [setCurrentView, setSelection, setExpandedActs, setExpandedChapters]);

  // Handle scene hover
  const handleSceneHover = useCallback((sceneId: string | null) => {
    onFilterChange({ highlightedSceneId: sceneId });
  }, [onFilterChange]);

  // Calculate node positions after render
  useEffect(() => {
    if (!containerRef.current) return;
    
    const positions = new Map<string, { x: number; y: number }>();
    const nodes = containerRef.current.querySelectorAll('[data-scene-id]');
    const containerRect = containerRef.current.getBoundingClientRect();
    
    nodes.forEach(node => {
      const sceneId = node.getAttribute('data-scene-id');
      if (sceneId) {
        const rect = node.getBoundingClientRect();
        positions.set(sceneId, {
          x: rect.left - containerRect.left + rect.width / 2,
          y: rect.top - containerRect.top + rect.height / 2,
        });
      }
    });
    
    setNodePositions(positions);
  }, [tagLanes, columns]);

  // Get act colors for column headers
  const actColors = ['#7cc4ff', '#f0abfc', '#86efac', '#fcd34d', '#fda4af'];

  const LANE_HEIGHT = 80;
  const HEADER_HEIGHT = 70;
  const LABEL_WIDTH = 160;
  const COLUMN_WIDTH = 140;

  return (
    <div className="h-full flex flex-col bg-surface-50">
      {/* Scrollable content */}
      <div className="flex-1 overflow-auto" ref={containerRef}>
        <div 
          className="relative"
          style={{ 
            minWidth: LABEL_WIDTH + columns.length * COLUMN_WIDTH + 40,
            minHeight: HEADER_HEIGHT + tagLanes.length * LANE_HEIGHT + 40,
          }}
        >
          {/* SVG layer for connection lines */}
          <svg 
            className="absolute inset-0 pointer-events-none"
            style={{ 
              width: '100%', 
              height: '100%',
              overflow: 'visible',
            }}
          >
            <defs>
              {/* Gradient definitions for connections */}
              {visibleConnections.map((conn, idx) => {
                const color = getConnectionColor(conn.sharedTags, tagColors);
                return (
                  <linearGradient 
                    key={`gradient-${idx}`} 
                    id={`conn-gradient-${conn.sourceId}-${conn.targetId}`}
                  >
                    <stop offset="0%" stopColor={color} stopOpacity="0.6" />
                    <stop offset="50%" stopColor={color} stopOpacity="0.3" />
                    <stop offset="100%" stopColor={color} stopOpacity="0.6" />
                  </linearGradient>
                );
              })}
            </defs>
            
            {/* Connection curves */}
            {visibleConnections.map((conn, idx) => {
              const sourcePos = nodePositions.get(conn.sourceId);
              const targetPos = nodePositions.get(conn.targetId);
              
              if (!sourcePos || !targetPos) return null;
              
              const isHighlighted = filters.highlightedSceneId === conn.sourceId || 
                                   filters.highlightedSceneId === conn.targetId;
              
              // Calculate bezier curve
              const dx = targetPos.x - sourcePos.x;
              const dy = targetPos.y - sourcePos.y;
              const controlOffset = Math.min(Math.abs(dx) * 0.3, 100);
              
              const path = `M ${sourcePos.x} ${sourcePos.y} 
                           C ${sourcePos.x + controlOffset} ${sourcePos.y},
                             ${targetPos.x - controlOffset} ${targetPos.y},
                             ${targetPos.x} ${targetPos.y}`;
              
              return (
                <path
                  key={`conn-${idx}`}
                  d={path}
                  fill="none"
                  stroke={`url(#conn-gradient-${conn.sourceId}-${conn.targetId})`}
                  strokeWidth={isHighlighted ? getConnectionWidth(conn.strength) + 1 : getConnectionWidth(conn.strength)}
                  opacity={isHighlighted ? 1 : (filters.highlightedSceneId ? 0.15 : 0.4)}
                  className="transition-opacity duration-200"
                />
              );
            })}
          </svg>

          {/* Column headers (Acts/Chapters) */}
          <div 
            className="sticky top-0 z-20 bg-white border-b border-surface-200 flex"
            style={{ height: HEADER_HEIGHT }}
          >
            <div style={{ width: LABEL_WIDTH }} className="flex-shrink-0" />
            <div className="flex">
              {columns.map((col, idx) => {
                const actColor = actColors[col.actIndex % actColors.length];
                const isFirstInAct = idx === 0 || columns[idx - 1]?.actId !== col.actId;
                
                return (
                  <div 
                    key={`${col.actId}-${col.chapterId}`}
                    style={{ width: COLUMN_WIDTH }}
                    className={`flex flex-col justify-end px-2 pb-2 ${isFirstInAct ? 'border-l-2' : ''}`}
                  >
                    {isFirstInAct && (
                      <div 
                        className="text-xs font-semibold mb-1 truncate"
                        style={{ color: actColor }}
                      >
                        {col.actName}
                      </div>
                    )}
                    <div className="text-xs text-surface-500 truncate">
                      {col.chapterName}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Tag lanes */}
          {tagLanes.map((lane, laneIdx) => (
            <div 
              key={lane.tagId}
              className="flex border-b border-surface-100 hover:bg-surface-50/50 transition-colors"
              style={{ height: LANE_HEIGHT }}
            >
              {/* Lane label */}
              <div 
                className="flex-shrink-0 flex items-center gap-2 px-4 bg-white border-r border-surface-100 sticky left-0 z-10"
                style={{ 
                  width: LABEL_WIDTH,
                  borderLeftWidth: 4,
                  borderLeftColor: lane.tagColor,
                }}
              >
                <div 
                  className="w-3 h-3 rounded-full flex-shrink-0"
                  style={{ backgroundColor: lane.tagColor }}
                />
                <span className="text-sm font-medium text-surface-700 truncate">
                  {lane.tagName}
                </span>
              </div>

              {/* Scenes grid */}
              <div className="flex relative">
                {columns.map(col => {
                  const scenesInCell = lane.scenes.filter(
                    s => s.actId === col.actId && s.chapterId === col.chapterId
                  );
                  
                  return (
                    <div 
                      key={`${col.actId}-${col.chapterId}`}
                      style={{ width: COLUMN_WIDTH }}
                      className="flex flex-wrap items-center justify-center gap-1 p-1 border-l border-surface-50"
                    >
                      {scenesInCell.map(ctx => {
                        const isHighlighted = filters.highlightedSceneId === ctx.scene.id;
                        const isConnected = connectedSceneIds.has(ctx.scene.id);
                        const dimmed = filters.highlightedSceneId && !isHighlighted && !isConnected;
                        
                        return (
                          <button
                            key={ctx.scene.id}
                            data-scene-id={ctx.scene.id}
                            onClick={() => handleSceneClick(ctx)}
                            onMouseEnter={() => handleSceneHover(ctx.scene.id)}
                            onMouseLeave={() => handleSceneHover(null)}
                            className={`
                              relative px-2 py-1.5 rounded-lg text-xs font-medium
                              transition-all duration-200 cursor-pointer
                              border-l-3 shadow-sm hover:shadow-md
                              ${isHighlighted 
                                ? 'ring-2 ring-offset-1 scale-105 z-10' 
                                : isConnected 
                                  ? 'ring-1 ring-offset-1' 
                                  : ''
                              }
                              ${dimmed ? 'opacity-30' : 'opacity-100'}
                            `}
                            style={{
                              backgroundColor: `${lane.tagColor}15`,
                              borderLeftColor: lane.tagColor,
                              color: lane.tagColor,
                              ...(isHighlighted || isConnected ? {
                                ringColor: lane.tagColor,
                              } : {}),
                            }}
                          >
                            <span className="truncate max-w-[100px] block">
                              {ctx.scene.name}
                            </span>
                            {ctx.scene.sequel && (
                              <span className="absolute -top-1 -right-1 w-2 h-2 bg-warm-400 rounded-full" />
                            )}
                            
                            {/* Tooltip on hover */}
                            {isHighlighted && (
                              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 p-3 bg-white rounded-xl shadow-lg border border-surface-100 z-50 w-56 text-left pointer-events-none">
                                <div className="font-semibold text-surface-800 text-sm mb-1">
                                  {ctx.scene.name}
                                </div>
                                <div className="text-xs text-surface-500 mb-2">
                                  {ctx.actName} → {ctx.chapterName}
                                </div>
                                {ctx.scene.goal && (
                                  <p className="text-xs text-surface-600 line-clamp-2">
                                    <strong>Goal:</strong> {ctx.scene.goal}
                                  </p>
                                )}
                                {connectionAnalysis.connectionsByScene.get(ctx.scene.id)?.length ? (
                                  <div className="mt-2 pt-2 border-t border-surface-100 text-xs text-surface-500">
                                    Connected to {connectionAnalysis.connectionsByScene.get(ctx.scene.id)?.length} other scenes
                                  </div>
                                ) : null}
                              </div>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}

          {/* Empty state */}
          {tagLanes.length === 0 && (
            <div className="flex items-center justify-center h-64 text-surface-400">
              <div className="text-center">
                <div className="text-lg mb-2">No tagged scenes found</div>
                <div className="text-sm">Add tags to your scenes in the Planner view</div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer legend */}
      <div className="flex-shrink-0 px-6 py-3 bg-white border-t border-surface-100">
        <div className="flex items-center gap-6 text-xs text-surface-500">
          <span>Hover to see connections</span>
          <span>•</span>
          <span>Click scene to edit in Planner</span>
          <span>•</span>
          <span>{visibleConnections.length} connections</span>
          <span>•</span>
          <span>{scenesWithContext.length} scenes</span>
        </div>
      </div>
    </div>
  );
}

