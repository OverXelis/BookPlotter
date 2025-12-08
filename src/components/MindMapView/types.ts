import type { Scene, Tag } from '@/types';

// View modes for the mind map
export type MindMapViewMode = 'tag-lanes' | 'force-graph';

// Scene with location context
export interface SceneWithContext {
  scene: Scene;
  actId: string;
  chapterId: string;
  actName: string;
  chapterName: string;
  actIndex: number;
  chapterIndex: number;
  sceneIndex: number;
}

// Connection between two scenes based on shared tags
export interface SceneConnection {
  sourceId: string;
  targetId: string;
  sharedTags: string[]; // Tag IDs
  strength: number; // Number of shared tags (for edge thickness)
}

// Node data for ReactFlow
export interface MindMapNodeData {
  label: string;
  scene: SceneWithContext;
  tags: Tag[];
  primaryColor: string;
  isHighlighted?: boolean;
  isConnected?: boolean;
  onClick?: () => void;
}

// Tag lane row data
export interface TagLaneData {
  tag: Tag;
  scenes: SceneWithContext[];
}

// Filter state for mind map
export interface MindMapFilterState {
  selectedTags: string[];
  showUntagged: boolean;
  highlightedSceneId: string | null;
}

// Position for Tag Lanes view (fixed grid positions)
export interface LanePosition {
  x: number;
  y: number;
  laneIndex: number;
  columnIndex: number;
}

// Connection calculation result
export interface ConnectionAnalysis {
  connections: SceneConnection[];
  connectionsByScene: Map<string, SceneConnection[]>;
  centralScenes: string[]; // Scenes with most connections
}

