import { create } from 'zustand';

export type ViewType = 'projects' | 'planner' | 'characters' | 'timeline' | 'mindmap';

interface Selection {
  actId: string | null;
  chapterId: string | null;
  sceneId: string | null;
}

export interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info' | 'warning';
  duration?: number; // milliseconds, default 3000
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
  
  // Sync status for UI display
  syncStatus: 'idle' | 'syncing' | 'error' | 'offline' | 'disabled';
  setSyncStatus: (status: UIState['syncStatus']) => void;
  
  // Toast notifications
  toasts: Toast[];
  showToast: (message: string, type?: Toast['type'], duration?: number) => void;
  removeToast: (id: string) => void;
  
  // Unsaved changes confirmation
  confirmDialog: {
    isOpen: boolean;
    title: string;
    message: string;
    confirmLabel?: string;
    cancelLabel?: string;
    onConfirm?: () => void;
    onCancel?: () => void;
  };
  openConfirmDialog: (config: Omit<UIState['confirmDialog'], 'isOpen'>) => void;
  closeConfirmDialog: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  // Current view - start with projects view for multi-project support
  currentView: 'projects',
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
  
  // Sync status
  syncStatus: 'idle',
  setSyncStatus: (syncStatus) => set({ syncStatus }),
  
  // Toast notifications
  toasts: [],
  showToast: (message, type = 'info', duration = 3000) => set((state) => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    const newToasts = [...state.toasts, { id, message, type, duration }];
    
    // Auto-remove toast after duration
    if (duration && duration > 0) {
      setTimeout(() => {
        set((s) => ({
          toasts: s.toasts.filter((t) => t.id !== id),
        }));
      }, duration);
    }
    
    return { toasts: newToasts };
  }),
  removeToast: (id) => set((state) => ({
    toasts: state.toasts.filter((t) => t.id !== id),
  })),
  
  // Unsaved changes confirmation
  confirmDialog: {
    isOpen: false,
    title: '',
    message: '',
    confirmLabel: 'Continue',
    cancelLabel: 'Cancel',
  },
  openConfirmDialog: (config) => set({
    confirmDialog: {
      isOpen: true,
      ...config,
    },
  }),
  closeConfirmDialog: () => set((state) => ({
    confirmDialog: {
      ...state.confirmDialog,
      isOpen: false,
    },
  })),
}));

