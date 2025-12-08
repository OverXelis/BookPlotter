import { useCallback, useMemo, useEffect, useState } from 'react';
import {
  ReactFlow,
  Node,
  Edge,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  BackgroundVariant,
  NodeProps,
  Handle,
  Position,
  useReactFlow,
  ReactFlowProvider,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useProjectStore } from '@/stores/projectStore';
import { useUIStore } from '@/stores/uiStore';
import type { SceneWithContext, MindMapFilterState, MindMapNodeData } from './types';
import { calculateConnections, getConnectionColor, getConnectionWidth } from './connectionUtils';

// Custom Scene Node Component
function SceneNode({ data, selected }: NodeProps) {
  const nodeData = data as MindMapNodeData;
  const { isHighlighted, isConnected, tags, primaryColor, scene, onClick } = nodeData;
  
  const dimmed = nodeData.isHighlighted === false && nodeData.isConnected === false;
  
  return (
    <div
      className={`
        relative px-3 py-2 rounded-xl shadow-md cursor-pointer
        transition-all duration-200 min-w-[120px] max-w-[180px]
        border-2
        ${selected ? 'ring-2 ring-primary-400 ring-offset-2' : ''}
        ${isHighlighted ? 'scale-110 shadow-lg z-10' : ''}
        ${isConnected ? 'shadow-md' : ''}
        ${dimmed ? 'opacity-30' : 'opacity-100'}
      `}
      style={{
        backgroundColor: 'white',
        borderColor: primaryColor,
      }}
      onClick={onClick}
    >
      <Handle 
        type="target" 
        position={Position.Top} 
        className="!w-2 !h-2 !bg-surface-300"
      />
      <Handle 
        type="source" 
        position={Position.Bottom} 
        className="!w-2 !h-2 !bg-surface-300"
      />
      
      {/* Scene name */}
      <div className="font-medium text-sm text-surface-800 truncate">
        {scene.scene.name}
      </div>
      
      {/* Location info */}
      <div className="text-xs text-surface-400 truncate mt-0.5">
        {scene.actName} • {scene.chapterName}
      </div>
      
      {/* Tags */}
      {tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mt-2">
          {tags.slice(0, 3).map(tag => (
            <span
              key={tag.id}
              className="px-1.5 py-0.5 rounded text-[10px] font-medium"
              style={{
                backgroundColor: `${tag.color}20`,
                color: tag.color,
              }}
            >
              {tag.name}
            </span>
          ))}
          {tags.length > 3 && (
            <span className="px-1.5 py-0.5 rounded text-[10px] text-surface-400">
              +{tags.length - 3}
            </span>
          )}
        </div>
      )}
      
      {/* Sequel indicator */}
      {scene.scene.sequel && (
        <div className="absolute -top-1 -right-1 w-3 h-3 bg-warm-400 rounded-full border-2 border-white" />
      )}
      
      {/* Connection count badge */}
      {isHighlighted && nodeData.label && (
        <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-surface-800 text-white text-[10px] rounded-full whitespace-nowrap">
          {nodeData.label}
        </div>
      )}
    </div>
  );
}

const nodeTypes = {
  scene: SceneNode,
};

interface ForceGraphContentProps {
  filters: MindMapFilterState;
  onFilterChange: (filters: Partial<MindMapFilterState>) => void;
}

function ForceGraphContent({ filters, onFilterChange }: ForceGraphContentProps) {
  const { project, getAllScenes } = useProjectStore();
  const { setCurrentView, setSelection, setExpandedActs, setExpandedChapters } = useUIStore();
  const { fitView } = useReactFlow();
  const [initialized, setInitialized] = useState(false);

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

  // Filter scenes by selected tags
  const filteredScenes = useMemo(() => {
    if (filters.selectedTags.length === 0) return scenesWithContext;
    
    return scenesWithContext.filter(s => {
      if (s.scene.tags.length === 0 && filters.showUntagged) return true;
      return s.scene.tags.some(tagId => filters.selectedTags.includes(tagId));
    });
  }, [scenesWithContext, filters.selectedTags, filters.showUntagged]);

  // Calculate connections
  const connectionAnalysis = useMemo(() => 
    calculateConnections(filteredScenes),
    [filteredScenes]
  );

  // Build tag lookup
  const tagMap = useMemo(() => {
    const map = new Map(project.tags.map(t => [t.id, t]));
    return map;
  }, [project.tags]);

  // Build tag color map
  const tagColors = useMemo(() => {
    const map = new Map<string, string>();
    project.tags.forEach(tag => map.set(tag.id, tag.color));
    return map;
  }, [project.tags]);

  // Handle scene click - navigate to planner
  const handleSceneClick = useCallback((ctx: SceneWithContext) => {
    setExpandedActs([ctx.actId]);
    setExpandedChapters([ctx.chapterId]);
    setSelection({ actId: ctx.actId, chapterId: ctx.chapterId, sceneId: ctx.scene.id });
    setCurrentView('planner');
  }, [setCurrentView, setSelection, setExpandedActs, setExpandedChapters]);

  // Get connected scene IDs for highlighting
  const connectedSceneIds = useMemo(() => {
    if (!filters.highlightedSceneId) return new Set<string>();
    const connections = connectionAnalysis.connectionsByScene.get(filters.highlightedSceneId) || [];
    return new Set(connections.map(c => c.targetId));
  }, [filters.highlightedSceneId, connectionAnalysis.connectionsByScene]);

  // Generate nodes with force-directed initial positions
  const initialNodes: Node[] = useMemo(() => {
    const nodes: Node[] = [];
    const sceneCount = filteredScenes.length;
    
    // Calculate positions in a grid with some randomization for organic feel
    const cols = Math.ceil(Math.sqrt(sceneCount));
    const spacing = 250;
    
    filteredScenes.forEach((ctx, index) => {
      const row = Math.floor(index / cols);
      const col = index % cols;
      
      // Add some variation based on connections
      const connectionCount = connectionAnalysis.connectionsByScene.get(ctx.scene.id)?.length || 0;
      const isCentral = connectionAnalysis.centralScenes.includes(ctx.scene.id);
      
      // Central scenes get positioned more toward center
      const centerOffset = isCentral ? 0.3 : 1;
      const randomOffset = () => (Math.random() - 0.5) * 60;
      
      const x = (col - cols / 2) * spacing * centerOffset + randomOffset();
      const y = (row - Math.ceil(sceneCount / cols) / 2) * spacing * centerOffset + randomOffset();
      
      // Get tags for this scene
      const sceneTags = ctx.scene.tags.map(tagId => tagMap.get(tagId)).filter(Boolean) as typeof project.tags;
      const primaryColor = sceneTags.length > 0 ? sceneTags[0].color : '#9ca3af';
      
      // Determine highlight state
      const isHighlighted = filters.highlightedSceneId === ctx.scene.id;
      const isConnected = connectedSceneIds.has(ctx.scene.id);
      
      const nodeData: MindMapNodeData = {
        label: isHighlighted 
          ? `${connectionCount} connection${connectionCount !== 1 ? 's' : ''}`
          : '',
        scene: ctx,
        tags: sceneTags,
        primaryColor,
        isHighlighted: filters.highlightedSceneId ? isHighlighted : undefined,
        isConnected: filters.highlightedSceneId ? isConnected : undefined,
        onClick: () => handleSceneClick(ctx),
      };

      nodes.push({
        id: ctx.scene.id,
        type: 'scene',
        position: { x, y },
        data: nodeData,
      });
    });

    return nodes;
  }, [filteredScenes, connectionAnalysis, tagMap, filters.highlightedSceneId, connectedSceneIds, handleSceneClick]);

  // Generate edges from connections
  const initialEdges: Edge[] = useMemo(() => {
    return connectionAnalysis.connections.map((conn, idx) => {
      const isHighlighted = filters.highlightedSceneId === conn.sourceId || 
                           filters.highlightedSceneId === conn.targetId;
      const color = getConnectionColor(conn.sharedTags, tagColors);
      
      return {
        id: `edge-${idx}`,
        source: conn.sourceId,
        target: conn.targetId,
        style: {
          stroke: color,
          strokeWidth: isHighlighted ? getConnectionWidth(conn.strength) + 1 : getConnectionWidth(conn.strength),
          opacity: isHighlighted ? 0.8 : (filters.highlightedSceneId ? 0.1 : 0.3),
        },
        animated: isHighlighted,
        type: 'default',
      };
    });
  }, [connectionAnalysis.connections, filters.highlightedSceneId, tagColors]);

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // Update nodes when data changes
  useEffect(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
  }, [initialNodes, initialEdges, setNodes, setEdges]);

  // Fit view on initial load
  useEffect(() => {
    if (!initialized && nodes.length > 0) {
      setTimeout(() => {
        fitView({ padding: 0.2 });
        setInitialized(true);
      }, 100);
    }
  }, [nodes.length, initialized, fitView]);

  // Handle node hover for highlighting
  const onNodeMouseEnter = useCallback((_event: React.MouseEvent, node: Node) => {
    onFilterChange({ highlightedSceneId: node.id });
  }, [onFilterChange]);

  const onNodeMouseLeave = useCallback(() => {
    onFilterChange({ highlightedSceneId: null });
  }, [onFilterChange]);

  return (
    <div className="h-full w-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        onNodeMouseEnter={onNodeMouseEnter}
        onNodeMouseLeave={onNodeMouseLeave}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.2}
        maxZoom={2}
        proOptions={{ hideAttribution: true }}
        nodesDraggable={true}
        nodesConnectable={false}
        elementsSelectable={true}
      >
        <Background 
          variant={BackgroundVariant.Dots} 
          gap={24} 
          size={1.5} 
          color="#e4e4e7" 
        />
        <Controls 
          showInteractive={false}
          className="!bg-white !border-surface-200 !rounded-xl !shadow-soft"
        />
      </ReactFlow>

      {/* Legend */}
      <div className="absolute bottom-4 left-4 bg-white rounded-xl shadow-soft border border-surface-100 p-4 max-w-xs">
        <div className="text-xs font-medium text-surface-600 mb-3">Legend</div>
        <div className="space-y-2 text-xs text-surface-500">
          <div className="flex items-center gap-2">
            <div className="w-8 h-0.5 bg-gradient-to-r from-primary-400 to-secondary-400 rounded" />
            <span>Connection (shared tags)</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-warm-400 rounded-full" />
            <span>Has sequel</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded border-2 border-primary-400 bg-white" />
            <span>Scene node (drag to rearrange)</span>
          </div>
        </div>
        <div className="mt-3 pt-3 border-t border-surface-100 text-xs text-surface-400">
          {filteredScenes.length} scenes • {connectionAnalysis.connections.length} connections
        </div>
      </div>

      {/* Central scenes indicator */}
      {connectionAnalysis.centralScenes.length > 0 && (
        <div className="absolute top-4 left-4 bg-white rounded-xl shadow-soft border border-surface-100 p-3">
          <div className="text-xs font-medium text-surface-600 mb-2">Most Connected Scenes</div>
          <div className="space-y-1 max-h-32 overflow-y-auto">
            {connectionAnalysis.centralScenes.slice(0, 5).map(sceneId => {
              const scene = filteredScenes.find(s => s.scene.id === sceneId);
              const connCount = connectionAnalysis.connectionsByScene.get(sceneId)?.length || 0;
              if (!scene) return null;
              
              return (
                <div 
                  key={sceneId}
                  className="flex items-center justify-between gap-2 text-xs hover:bg-surface-50 px-2 py-1 rounded cursor-pointer"
                  onMouseEnter={() => onFilterChange({ highlightedSceneId: sceneId })}
                  onMouseLeave={() => onFilterChange({ highlightedSceneId: null })}
                  onClick={() => handleSceneClick(scene)}
                >
                  <span className="truncate text-surface-600">{scene.scene.name}</span>
                  <span className="text-surface-400 flex-shrink-0">{connCount}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

interface ForceGraphViewProps {
  filters: MindMapFilterState;
  onFilterChange: (filters: Partial<MindMapFilterState>) => void;
}

export default function ForceGraphView(props: ForceGraphViewProps) {
  return (
    <ReactFlowProvider>
      <ForceGraphContent {...props} />
    </ReactFlowProvider>
  );
}

