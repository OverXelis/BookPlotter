import { useEffect, useRef, useCallback } from 'react';
import { useProjectStore } from '../stores/projectStore';

const AUTOSAVE_KEY = 'bookplotter_autosave';
const AUTOSAVE_TIMESTAMP_KEY = 'bookplotter_autosave_timestamp';
const AUTOSAVE_INTERVAL = 60 * 1000; // 1 minute (improved from 2 minutes)

interface AutoSaveData {
  project: ReturnType<typeof useProjectStore.getState>['project'];
  filePath: string | null;
  savedAt: string;
}

export function useAutoSave() {
  const { project, filePath, isDirty } = useProjectStore();
  const lastSaveRef = useRef<number>(Date.now());
  
  // Save to localStorage
  const saveToLocalStorage = useCallback(() => {
    try {
      const data: AutoSaveData = {
        project,
        filePath,
        savedAt: new Date().toISOString(),
      };
      localStorage.setItem(AUTOSAVE_KEY, JSON.stringify(data));
      localStorage.setItem(AUTOSAVE_TIMESTAMP_KEY, data.savedAt);
      lastSaveRef.current = Date.now();
      console.log('[AutoSave] Project saved to localStorage at', data.savedAt);
    } catch (error) {
      console.error('[AutoSave] Failed to save:', error);
    }
  }, [project, filePath]);
  
  // Auto-save on interval when dirty
  useEffect(() => {
    if (!isDirty) return;
    
    const interval = setInterval(() => {
      const timeSinceLastSave = Date.now() - lastSaveRef.current;
      if (timeSinceLastSave >= AUTOSAVE_INTERVAL) {
        saveToLocalStorage();
      }
    }, 30000); // Check every 30 seconds
    
    return () => clearInterval(interval);
  }, [isDirty, saveToLocalStorage]);
  
  // Save immediately when leaving/closing
  useEffect(() => {
    const handleBeforeUnload = () => {
      if (isDirty) {
        saveToLocalStorage();
      }
    };
    
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty, saveToLocalStorage]);
  
  // Save when project changes significantly (debounced)
  useEffect(() => {
    if (!isDirty) return;
    
    const timeout = setTimeout(() => {
      saveToLocalStorage();
    }, 10000); // Save 10 seconds after last change
    
    return () => clearTimeout(timeout);
  }, [project, isDirty, saveToLocalStorage]);
  
  return { saveToLocalStorage };
}

// Check for recovered data on app start
export function checkForRecoveredData(): AutoSaveData | null {
  try {
    const saved = localStorage.getItem(AUTOSAVE_KEY);
    if (!saved) return null;
    
    const data: AutoSaveData = JSON.parse(saved);
    return data;
  } catch (error) {
    console.error('[AutoSave] Failed to read recovered data:', error);
    return null;
  }
}

// Clear auto-save data (call after successful manual save)
export function clearAutoSave() {
  try {
    localStorage.removeItem(AUTOSAVE_KEY);
    localStorage.removeItem(AUTOSAVE_TIMESTAMP_KEY);
    console.log('[AutoSave] Cleared auto-save data');
  } catch (error) {
    console.error('[AutoSave] Failed to clear:', error);
  }
}

// Get formatted time since auto-save
export function getAutoSaveAge(): string | null {
  try {
    const timestamp = localStorage.getItem(AUTOSAVE_TIMESTAMP_KEY);
    if (!timestamp) return null;
    
    const savedDate = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - savedDate.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);
    
    if (diffDays > 0) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    if (diffHours > 0) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffMins > 0) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
    return 'just now';
  } catch {
    return null;
  }
}


