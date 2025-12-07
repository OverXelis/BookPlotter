import { create } from 'zustand';

export type ViewType = 'planner' | 'characters' | 'timeline' | 'mindmap';

interface Selection {
  actId: string | null;
  chapterId: string | null;
  sceneId: string | null;
}

interface UIState {
  // Current view
  currentView: ViewType;
  setCurrentView: (view: ViewType) => void;
  
  // Selection state
  selection: Selection;
  setSelection: (selection: Partial<Selection>) => void;
  clearSelection: () => void;
  
  // Sidebar state
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  
  // Tree expansion state (for planner view)
  expandedActs: Set<string>;
  expandedChapters: Set<string>;
  toggleActExpanded: (actId: string) => void;
  toggleChapterExpanded: (chapterId: string) => void;
  expandAll: () => void;
  collapseAll: () => void;
  setExpandedActs: (actIds: string[]) => void;
  setExpandedChapters: (chapterIds: string[]) => void;
  
  // Timeline filter state
  timelineFilters: {
    selectedTags: string[];
    showAllScenes: boolean;
  };
  setTimelineFilters: (filters: Partial<UIState['timelineFilters']>) => void;
  toggleTagFilter: (tagId: string) => void;
  
  // Modal/dialog state
  activeModal: string | null;
  modalData: unknown;
  openModal: (modalId: string, data?: unknown) => void;
  closeModal: () => void;
  
  // Search
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  
  // Mind map viewport state (zoom and pan)
  mindMapViewport: { x: number; y: number; zoom: number };
  setMindMapViewport: (viewport: { x: number; y: number; zoom: number }) => void;
}

export const useUIStore = create<UIState>((set) => ({
  // Current view
  currentView: 'planner',
  setCurrentView: (view) => set({ currentView: view }),
  
  // Selection state
  selection: {
    actId: null,
    chapterId: null,
    sceneId: null,
  },
  setSelection: (selection) => set((state) => ({
    selection: { ...state.selection, ...selection },
  })),
  clearSelection: () => set({
    selection: { actId: null, chapterId: null, sceneId: null },
  }),
  
  // Sidebar state
  sidebarCollapsed: false,
  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  setSidebarCollapsed: (collapsed) => set({ sidebarCollapsed: collapsed }),
  
  // Tree expansion state
  expandedActs: new Set<string>(),
  expandedChapters: new Set<string>(),
  
  toggleActExpanded: (actId) => set((state) => {
    const newExpanded = new Set(state.expandedActs);
    if (newExpanded.has(actId)) {
      newExpanded.delete(actId);
    } else {
      newExpanded.add(actId);
    }
    return { expandedActs: newExpanded };
  }),
  
  toggleChapterExpanded: (chapterId) => set((state) => {
    const newExpanded = new Set(state.expandedChapters);
    if (newExpanded.has(chapterId)) {
      newExpanded.delete(chapterId);
    } else {
      newExpanded.add(chapterId);
    }
    return { expandedChapters: newExpanded };
  }),
  
  expandAll: () => set({ expandedActs: new Set(), expandedChapters: new Set() }),
  collapseAll: () => set({ expandedActs: new Set(), expandedChapters: new Set() }),
  
  setExpandedActs: (actIds) => set({ expandedActs: new Set(actIds) }),
  setExpandedChapters: (chapterIds) => set({ expandedChapters: new Set(chapterIds) }),
  
  // Timeline filter state
  timelineFilters: {
    selectedTags: [],
    showAllScenes: true,
  },
  setTimelineFilters: (filters) => set((state) => ({
    timelineFilters: { ...state.timelineFilters, ...filters },
  })),
  toggleTagFilter: (tagId) => set((state) => {
    const newTags = state.timelineFilters.selectedTags.includes(tagId)
      ? state.timelineFilters.selectedTags.filter((t) => t !== tagId)
      : [...state.timelineFilters.selectedTags, tagId];
    return {
      timelineFilters: { ...state.timelineFilters, selectedTags: newTags },
    };
  }),
  
  // Modal/dialog state
  activeModal: null,
  modalData: null,
  openModal: (modalId, data) => set({ activeModal: modalId, modalData: data }),
  closeModal: () => set({ activeModal: null, modalData: null }),
  
  // Search
  searchQuery: '',
  setSearchQuery: (query) => set({ searchQuery: query }),
  
  // Mind map viewport state
  mindMapViewport: { x: 0, y: 0, zoom: 1 },
  setMindMapViewport: (viewport) => set({ mindMapViewport: viewport }),
}));


