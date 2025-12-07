import { useEffect, useRef, useCallback } from 'react';
import { useProjectStore } from '@/stores/projectStore';
import { useUIStore } from '@/stores/uiStore';

const DEFAULT_AUTOSAVE_INTERVAL = 10000; // 10 seconds

/**
 * Auto-save hook that persists changes to IndexedDB
 * Much simpler than localStorage-based approach since IndexedDB handles persistence
 */
export function useAutoSave(interval: number = DEFAULT_AUTOSAVE_INTERVAL) {
  const { project, projectId, isDirty, saveCurrentProject } = useProjectStore();
  const { showToast } = useUIStore();
  const lastSaveRef = useRef<number>(Date.now());
  const pendingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  // Debounced save function
  const debouncedSave = useCallback(async () => {
    if (!isDirty || !projectId) return;
    
    try {
      await saveCurrentProject();
      lastSaveRef.current = Date.now();
      console.log('[AutoSave] Project saved to IndexedDB');
      showToast('Work saved automatically', 'success', 1500);
    } catch (error) {
      console.error('[AutoSave] Failed to save:', error);
      showToast('Failed to auto-save', 'error', 2000);
    }
  }, [isDirty, projectId, saveCurrentProject, showToast]);
  
  // Save on interval when dirty
  useEffect(() => {
    if (!isDirty || !projectId) return;
    
    // Clear any pending timeout
    if (pendingTimeoutRef.current) {
      clearTimeout(pendingTimeoutRef.current);
    }
    
    // Set new timeout
    pendingTimeoutRef.current = setTimeout(debouncedSave, interval);
    
    return () => {
      if (pendingTimeoutRef.current) {
        clearTimeout(pendingTimeoutRef.current);
      }
    };
  }, [project, isDirty, projectId, interval, debouncedSave]);
  
  // Save immediately when leaving/closing
  useEffect(() => {
    const handleBeforeUnload = async (e: BeforeUnloadEvent) => {
      if (isDirty && projectId) {
        // Synchronously prevent unload to give time for save
        e.preventDefault();
        e.returnValue = '';
        
        // Try to save
        await debouncedSave();
      }
    };
    
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty, projectId, debouncedSave]);
  
  // Save when visibility changes (tab hidden)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && isDirty && projectId) {
        debouncedSave();
      }
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [isDirty, projectId, debouncedSave]);
  
  return { 
    saveNow: debouncedSave,
    lastSaveTime: lastSaveRef.current,
  };
}

/**
 * Hook to track time since last auto-save
 */
export function useAutoSaveAge(): string | null {
  const { isDirty } = useProjectStore();
  
  if (!isDirty) return null;
  
  // This is simplified - could be enhanced with actual timestamp tracking
  return 'changes pending';
}

