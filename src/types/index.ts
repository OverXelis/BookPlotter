// ============================================
// BookPlotter - Core Data Types
// ============================================

export type SetbackType = 'YES' | 'YES_BUT' | 'NO' | 'NO_AND_FURTHERMORE';

export interface Sequel {
  emotionalReaction: string;
  reviewLogicReason: string;
  anticipation: string;
  choice: string;
}

export interface Scene {
  id: string;
  name: string;
  order: number;
  povCharacterId: string | null;
  goal: string;
  conflict: string;
  setbackType: SetbackType;
  setback: string;
  setting: string;
  notes: string;
  tags: string[];
  sequel: Sequel | null;
  // When true, this item is a standalone sequel (responding to a previous scene)
  // The sequel field contains the data, and scene-specific fields are ignored
  isStandaloneSequel?: boolean;
}

export interface Chapter {
  id: string;
  name: string;
  order: number;
  summary: string;
  scenes: Scene[];
}

export interface Act {
  id: string;
  name: string;
  order: number;
  description: string;
  chapters: Chapter[];
}

export interface Character {
  id: string;
  name: string;
  role: 'protagonist' | 'antagonist' | 'supporting' | 'minor';
  description: string;
  goals: string;
  backstory: string;
  notes: string;
  color: string;
}

export interface Tag {
  id: string;
  name: string;
  color: string;
  description: string;
}

// ============================================
// Notes
// ============================================

export interface Note {
  id: string;
  title: string;
  content: string; // tiptap HTML/JSON string
  createdAt: string;
  lastModified: string;
}

// ============================================
// Mind Map Layout Types
// ============================================

export interface MindMapNodePosition {
  id: string;
  position: { x: number; y: number };
}

export interface MindMapLayout {
  // Node positions for persisting user-customized layout
  nodePositions: MindMapNodePosition[];
  // Viewport state (zoom and pan)
  viewport?: {
    x: number;
    y: number;
    zoom: number;
  };
}

// ============================================
// Sync Metadata Types
// ============================================

export interface SyncMetadata {
  // Unique device ID for this installation
  deviceId: string;
  // Logical clock for this document
  version: number;
  // Last modified timestamp (for conflict resolution)
  lastModified: string;
  // Server sync status
  syncStatus: 'synced' | 'pending' | 'conflict' | 'local-only';
  // Last successful sync with server
  lastSyncedAt: string | null;
  // Server version (if different from local)
  serverVersion?: number;
}

// ============================================
// Project with Sync Support
// ============================================

export interface Project {
  id: string;
  name: string;
  author: string;
  genre: string;
  logline: string;
  createdAt: string;
  updatedAt: string;
  acts: Act[];
  characters: Character[];
  tags: Tag[];
  notes: Note[];
  // Mind map layout (optional for backwards compatibility)
  mindMapLayout?: MindMapLayout;
  // Sync metadata (optional for backwards compatibility)
  sync?: SyncMetadata;
}

// ============================================
// Database Record Types (for IndexedDB)
// ============================================

export interface ProjectRecord {
  id: string;
  data: Project;
  // Metadata for list display
  name: string;
  author: string;
  updatedAt: string;
  createdAt: string;
  // Sync fields
  syncStatus: SyncMetadata['syncStatus'];
  lastSyncedAt: string | null;
  version: number;
}

export interface SyncQueueItem {
  id: string;
  projectId: string;
  operation: 'create' | 'update' | 'delete';
  data?: Project;
  timestamp: string;
  retryCount: number;
}

export interface AppSettings {
  id: string;
  deviceId: string;
  syncServerUrl: string | null;
  syncEnabled: boolean;
  autoSaveInterval: number; // milliseconds
  theme: 'light' | 'dark' | 'system';
  lastOpenedProjectId: string | null;
}

// ============================================
// Factory Functions
// ============================================

export function generateId(): string {
  return crypto.randomUUID ? crypto.randomUUID() : Date.now().toString() + Math.random().toString(36).substr(2, 9);
}

export function createEmptyProject(name: string = 'Untitled Project'): Project {
  const now = new Date().toISOString();
  return {
    id: generateId(),
    name,
    author: '',
    genre: '',
    logline: '',
    createdAt: now,
    updatedAt: now,
    acts: [],
    characters: [],
    tags: [],
    notes: [],
    sync: {
      deviceId: '', // Will be set when saving
      version: 1,
      lastModified: now,
      syncStatus: 'local-only',
      lastSyncedAt: null,
    },
  };
}

export function createEmptyAct(order: number): Act {
  return {
    id: generateId(),
    name: `Act ${order}`,
    order,
    description: '',
    chapters: [],
  };
}

export function createEmptyChapter(order: number): Chapter {
  return {
    id: generateId(),
    name: `Chapter ${order}`,
    order,
    summary: '',
    scenes: [],
  };
}

export function createEmptyScene(order: number): Scene {
  return {
    id: generateId(),
    name: `Scene ${order}`,
    order,
    povCharacterId: null,
    goal: '',
    conflict: '',
    setbackType: 'NO_AND_FURTHERMORE',
    setback: '',
    setting: '',
    notes: '',
    tags: [],
    sequel: null,
  };
}

export function createEmptySequel(): Sequel {
  return {
    emotionalReaction: '',
    reviewLogicReason: '',
    anticipation: '',
    choice: '',
  };
}

export function createStandaloneSequel(order: number): Scene {
  return {
    id: generateId(),
    name: `Sequel ${order}`,
    order,
    povCharacterId: null,
    goal: '',
    conflict: '',
    setbackType: 'NO_AND_FURTHERMORE',
    setback: '',
    setting: '',
    notes: '',
    tags: [],
    sequel: createEmptySequel(),
    isStandaloneSequel: true,
  };
}

export function createEmptyCharacter(): Character {
  return {
    id: generateId(),
    name: 'New Character',
    role: 'supporting',
    description: '',
    goals: '',
    backstory: '',
    notes: '',
    color: '#7cc4ff',
  };
}

export function createEmptyTag(): Tag {
  return {
    id: generateId(),
    name: 'New Tag',
    color: '#f0abfc',
    description: '',
  };
}

export function createEmptyNote(): Note {
  const now = new Date().toISOString();
  return {
    id: generateId(),
    title: 'Untitled Note',
    content: '',
    createdAt: now,
    lastModified: now,
  };
}

export function createDefaultSettings(): AppSettings {
  return {
    id: 'app-settings',
    deviceId: generateId(),
    syncServerUrl: null,
    syncEnabled: false,
    autoSaveInterval: 10000, // 10 seconds
    theme: 'light',
    lastOpenedProjectId: null,
  };
}

