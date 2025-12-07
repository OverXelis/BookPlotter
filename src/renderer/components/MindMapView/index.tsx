import { useCallback, useMemo, useEffect } from 'react';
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
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { useProjectStore } from '../../stores/projectStore';
import { useUIStore } from '../../stores/uiStore';
import EmptyState from '../shared/EmptyState';
import { BookIcon } from '../shared/Icons';

// Custom node components
function ProjectNode({ data }: NodeProps) {
  return (
    <div className="px-6 py-4 bg-gradient-to-br from-primary-400 to-secondary-500 rounded-bubble shadow-lg text-white min-w-[200px]">
      <Handle type="source" position={Position.Bottom} className="!bg-white" />
      <div className="font-display font-bold text-lg">{data.label as string}</div>
      {data.subtitle && <div className="text-sm opacity-80 mt-1">{data.subtitle as string}</div>}
    </div>
  );
}

function ActNode({ data }: NodeProps) {
  return (
    <div 
      className="px-5 py-3 bg-white rounded-bubble shadow-card border-2 min-w-[160px]"
      style={{ borderColor: data.color as string || '#7cc4ff' }}
    >
      <Handle type="target" position={Position.Top} className="!bg-primary-400" />
      <Handle type="source" position={Position.Bottom} className="!bg-primary-400" />
      <div className="flex items-center gap-2">
        <div 
          className="w-3 h-3 rounded-full"
          style={{ backgroundColor: data.color as string || '#7cc4ff' }}
        />
        <span className="font-semibold text-surface-700">{data.label as string}</span>
      </div>
    </div>
  );
}

function ChapterNode({ data }: NodeProps) {
  return (
    <div 
      className="px-4 py-2.5 bg-white rounded-xl shadow-card border min-w-[140px]"
      style={{ borderColor: data.color as string || '#f0abfc' }}
    >
      <Handle type="target" position={Position.Top} className="!bg-secondary-400" />
      <Handle type="source" position={Position.Bottom} className="!bg-secondary-400" />
      <div className="flex items-center gap-2">
        <div 
          className="w-2 h-2 rounded-full"
          style={{ backgroundColor: data.color as string || '#f0abfc' }}
        />
        <span className="text-sm font-medium text-surface-600">{data.label as string}</span>
      </div>
    </div>
  );
}

function SceneNode({ data }: NodeProps) {
  return (
    <div 
      className="px-3 py-2 bg-white rounded-lg shadow-sm border border-surface-200 min-w-[120px] cursor-pointer hover:shadow-md hover:border-accent-300 transition-all"
      onClick={() => data.onClick && (data.onClick as () => void)()}
    >
      <Handle type="target" position={Position.Top} className="!bg-accent-400" />
      <div className="text-xs font-medium text-surface-600">{data.label as string}</div>
      {data.hasSequel && (
        <div className="text-[10px] text-warm-500 mt-0.5">+ Sequel</div>
      )}
    </div>
  );
}

const nodeTypes = {
  project: ProjectNode,
  act: ActNode,
  chapter: ChapterNode,
  scene: SceneNode,
};

export default function MindMapView() {
  const { project, updateProjectInfo } = useProjectStore();
  const { setCurrentView, setSelection, setExpandedActs, setExpandedChapters, mindMapViewport, setMindMapViewport } = useUIStore();
  const { getNode, setCenter } = useReactFlow();
  
  const handleSceneClick = useCallback((actId: string, chapterId: string, sceneId: string) => {
    setExpandedActs([actId]);
    setExpandedChapters([chapterId]);
    setSelection({ actId, chapterId, sceneId });
    setCurrentView('planner');
  }, [setCurrentView, setSelection, setExpandedActs, setExpandedChapters]);
  
  // Generate nodes and edges from project structure
  const { initialNodes, initialEdges } = useMemo(() => {
    const nodes: Node[] = [];
    const edges: Edge[] = [];
    
    // Create a map of saved positions if they exist
    const savedPositions = new Map(
      project.mindMapLayout?.nodePositions?.map(np => [np.id, np.position]) || []
    );
    
    // Project node
    nodes.push({
      id: 'project',
      type: 'project',
      position: savedPositions.get('project') || { x: 400, y: 0 },
      data: { 
        label: project.name || 'Untitled Project',
        subtitle: project.author ? `by ${project.author}` : undefined,
      },
    });
    
    // Act nodes
    const actSpacing = 300;
    const actStartX = 400 - ((project.acts.length - 1) * actSpacing) / 2;
    
    project.acts.forEach((act, actIndex) => {
      const actId = `act-${act.id}`;
      const defaultX = actStartX + actIndex * actSpacing;
      const defaultY = 120;
      
      const actColors = ['#7cc4ff', '#f0abfc', '#86efac', '#fcd34d', '#fda4af'];
      const actColor = actColors[actIndex % actColors.length];
      
      nodes.push({
        id: actId,
        type: 'act',
        position: savedPositions.get(actId) || { x: defaultX, y: defaultY },
        data: { label: act.name, color: actColor },
      });
      
      edges.push({
        id: `project-${actId}`,
        source: 'project',
        target: actId,
        style: { stroke: '#d4d4d8' },
      });
      
      // Chapter nodes
      const chapterSpacing = 180;
      const chapterStartX = defaultX - ((act.chapters.length - 1) * chapterSpacing) / 2;
      
      act.chapters.forEach((chapter, chapterIndex) => {
        const chapterId = `chapter-${chapter.id}`;
        const defaultChapterX = chapterStartX + chapterIndex * chapterSpacing;
        const defaultChapterY = defaultY + 100;
        
        nodes.push({
          id: chapterId,
          type: 'chapter',
          position: savedPositions.get(chapterId) || { x: defaultChapterX, y: defaultChapterY },
          data: { label: chapter.name, color: actColor },
        });
        
        edges.push({
          id: `${actId}-${chapterId}`,
          source: actId,
          target: chapterId,
          style: { stroke: '#d4d4d8' },
        });
        
        // Scene nodes
        const sceneSpacing = 130;
        const sceneStartX = defaultChapterX - ((chapter.scenes.length - 1) * sceneSpacing) / 2;
        
        chapter.scenes.forEach((scene, sceneIndex) => {
          const sceneNodeId = `scene-${scene.id}`;
          const defaultSceneX = sceneStartX + sceneIndex * sceneSpacing;
          const defaultSceneY = defaultChapterY + 80;
          
          nodes.push({
            id: sceneNodeId,
            type: 'scene',
            position: savedPositions.get(sceneNodeId) || { x: defaultSceneX, y: defaultSceneY },
            data: { 
              label: scene.name,
              hasSequel: !!scene.sequel,
              onClick: () => handleSceneClick(act.id, chapter.id, scene.id),
            },
          });
          
          edges.push({
            id: `${chapterId}-${sceneNodeId}`,
            source: chapterId,
            target: sceneNodeId,
            style: { stroke: '#e4e4e7' },
          });
        });
      });
    });
    
    return { initialNodes: nodes, initialEdges: edges };
  }, [project, handleSceneClick]);
  
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  
  // Update nodes when project changes
  useMemo(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
  }, [initialNodes, initialEdges, setNodes, setEdges]);
  
  // Save mind map layout when nodes change
  useEffect(() => {
    const saveLayout = () => {
      const nodePositions = nodes.map(node => ({
        id: node.id,
        position: node.position,
      }));
      
      updateProjectInfo({
        mindMapLayout: {
          nodePositions,
          viewport: mindMapViewport,
        },
      });
    };
    
    // Debounce the save to avoid too many updates
    const timer = setTimeout(saveLayout, 500);
    return () => clearTimeout(timer);
  }, [nodes, mindMapViewport, updateProjectInfo]);
  
  // Handle React Flow events
  const handlePaneClick = useCallback(() => {
    // Could be used for other interactions
  }, []);
  
  const handleNodesChange = useCallback((changes: any) => {
    onNodesChange(changes);
  }, [onNodesChange]);
  
  if (project.acts.length === 0) {
    return (
      <div className="h-full flex items-center justify-center bg-surface-50">
        <EmptyState
          icon={<BookIcon className="w-16 h-16" />}
          title="No Structure Yet"
          description="Create acts, chapters, and scenes in the Planner view to visualize your story structure."
          action={{
            label: 'Go to Planner',
            onClick: () => setCurrentView('planner'),
          }}
        />
      </div>
    );
  }
  
  return (
    <div className="h-full w-full">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={handleNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        minZoom={0.3}
        maxZoom={1.5}
        proOptions={{ hideAttribution: true }}
        onMoveEnd={(event, viewport) => {
          setMindMapViewport({
            x: viewport.x,
            y: viewport.y,
            zoom: viewport.zoom,
          });
        }}
      >
        <Background variant={BackgroundVariant.Dots} gap={20} size={1} color="#e4e4e7" />
        <Controls 
          showInteractive={false}
          className="!bg-white !border-surface-200 !rounded-xl !shadow-soft"
        />
      </ReactFlow>
      
      {/* Legend */}
      <div className="absolute bottom-4 left-4 bg-white rounded-xl shadow-soft border border-surface-100 p-4">
        <div className="text-xs font-medium text-surface-600 mb-2">Legend</div>
        <div className="space-y-2 text-xs text-surface-500">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 rounded bg-gradient-to-br from-primary-400 to-secondary-500" />
            <span>Project</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-primary-400" />
            <span>Act</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-secondary-400" />
            <span>Chapter</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded bg-accent-400" />
            <span>Scene (click to edit)</span>
          </div>
        </div>
      </div>
    </div>
  );
}


