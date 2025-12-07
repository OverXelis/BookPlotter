import { 
  db, 
  getSettings, 
  getSyncQueue, 
  removeSyncQueueItem, 
  incrementSyncRetry,
  markProjectSynced,
  markProjectConflict,
  saveProject,
  getProjectData,
} from './database';
import type { Project, SyncQueueItem, SyncMetadata } from '@/types';

// ============================================
// Sync Service Types
// ============================================

export interface SyncResult {
  success: boolean;
  error?: string;
  itemsProcessed: number;
  conflicts: string[]; // Project IDs with conflicts
}

export interface ServerResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  serverVersion?: number;
}

export interface PullResponse {
  projects: Array<{
    id: string;
    data: Project;
    version: number;
    deleted?: boolean;
  }>;
  serverTimestamp: string;
}

// ============================================
// Sync Configuration
// ============================================

const MAX_RETRY_COUNT = 3;
const SYNC_INTERVAL = 5 * 60 * 1000; // 5 minutes

// ============================================
// Sync Service State
// ============================================

let syncIntervalId: ReturnType<typeof setInterval> | null = null;
let isSyncing = false;
let lastSyncAttempt: Date | null = null;
let syncListeners: Array<(status: SyncStatus) => void> = [];

export type SyncStatus = 'idle' | 'syncing' | 'error' | 'offline' | 'disabled';

let currentStatus: SyncStatus = 'idle';

// ============================================
// Sync Status Management
// ============================================

export function getSyncStatus(): SyncStatus {
  return currentStatus;
}

export function onSyncStatusChange(listener: (status: SyncStatus) => void): () => void {
  syncListeners.push(listener);
  return () => {
    syncListeners = syncListeners.filter(l => l !== listener);
  };
}

function setSyncStatus(status: SyncStatus): void {
  currentStatus = status;
  syncListeners.forEach(listener => listener(status));
}

// ============================================
// Network Detection
// ============================================

export function isOnline(): boolean {
  return navigator.onLine;
}

export function onOnlineStatusChange(callback: (online: boolean) => void): () => void {
  const handleOnline = () => callback(true);
  const handleOffline = () => callback(false);
  
  window.addEventListener('online', handleOnline);
  window.addEventListener('offline', handleOffline);
  
  return () => {
    window.removeEventListener('online', handleOnline);
    window.removeEventListener('offline', handleOffline);
  };
}

// ============================================
// Server Communication (Abstract - implement when server exists)
// ============================================

async function pushToServer(item: SyncQueueItem): Promise<ServerResponse<{ version: number }>> {
  const settings = await getSettings();
  
  if (!settings.syncServerUrl) {
    return { success: false, error: 'No sync server configured' };
  }
  
  // TODO: Implement actual server communication
  // This is where you'd make fetch() calls to your NAS server
  
  // Example implementation structure:
  /*
  try {
    const endpoint = item.operation === 'delete' 
      ? `${settings.syncServerUrl}/projects/${item.projectId}`
      : `${settings.syncServerUrl}/projects`;
    
    const method = item.operation === 'delete' ? 'DELETE' 
      : item.operation === 'create' ? 'POST' : 'PUT';
    
    const response = await fetch(endpoint, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'X-Device-Id': settings.deviceId,
      },
      body: item.operation !== 'delete' ? JSON.stringify(item.data) : undefined,
    });
    
    if (!response.ok) {
      if (response.status === 409) {
        // Conflict
        return { success: false, error: 'conflict' };
      }
      throw new Error(`HTTP ${response.status}`);
    }
    
    const result = await response.json();
    return { success: true, data: result, serverVersion: result.version };
  } catch (error) {
    return { success: false, error: String(error) };
  }
  */
  
  // For now, simulate success (local-only mode)
  console.log('[Sync] Push to server (simulated):', item.operation, item.projectId);
  return { success: true, data: { version: 1 } };
}

async function pullFromServer(lastSyncTime: string | null): Promise<ServerResponse<PullResponse>> {
  const settings = await getSettings();
  
  if (!settings.syncServerUrl) {
    return { success: false, error: 'No sync server configured' };
  }
  
  // TODO: Implement actual server communication
  // Example:
  /*
  try {
    const url = new URL(`${settings.syncServerUrl}/projects/changes`);
    if (lastSyncTime) {
      url.searchParams.set('since', lastSyncTime);
    }
    
    const response = await fetch(url.toString(), {
      headers: {
        'X-Device-Id': settings.deviceId,
      },
    });
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    
    const data = await response.json();
    return { success: true, data };
  } catch (error) {
    return { success: false, error: String(error) };
  }
  */
  
  // For now, return empty (local-only mode)
  console.log('[Sync] Pull from server (simulated)');
  return { 
    success: true, 
    data: { 
      projects: [], 
      serverTimestamp: new Date().toISOString() 
    } 
  };
}

// ============================================
// Conflict Resolution
// ============================================

export type ConflictResolution = 'keep-local' | 'keep-server' | 'keep-both';

export async function resolveConflict(
  projectId: string, 
  resolution: ConflictResolution,
  serverData?: Project
): Promise<void> {
  const localProject = await getProjectData(projectId);
  
  switch (resolution) {
    case 'keep-local':
      // Mark as pending to push local version
      if (localProject) {
        await saveProject({
          ...localProject,
          sync: {
            ...localProject.sync!,
            syncStatus: 'pending',
          },
        });
      }
      break;
      
    case 'keep-server':
      // Replace local with server version
      if (serverData) {
        await saveProject(serverData);
        await markProjectSynced(projectId);
      }
      break;
      
    case 'keep-both':
      // Create a copy of local, then replace with server
      if (localProject && serverData) {
        const { duplicateProject } = await import('./database');
        await duplicateProject(projectId, `${localProject.name} (Local Copy)`);
        await saveProject(serverData);
        await markProjectSynced(projectId);
      }
      break;
  }
}

// ============================================
// Main Sync Operations
// ============================================

export async function pushChanges(): Promise<SyncResult> {
  const queue = await getSyncQueue();
  const conflicts: string[] = [];
  let processed = 0;
  
  for (const item of queue) {
    // Skip items that have exceeded retry limit
    if (item.retryCount >= MAX_RETRY_COUNT) {
      console.warn('[Sync] Skipping item with too many retries:', item.id);
      continue;
    }
    
    const result = await pushToServer(item);
    
    if (result.success) {
      await removeSyncQueueItem(item.id);
      if (item.operation !== 'delete') {
        await markProjectSynced(item.projectId, result.serverVersion);
      }
      processed++;
    } else if (result.error === 'conflict') {
      await markProjectConflict(item.projectId);
      conflicts.push(item.projectId);
      await removeSyncQueueItem(item.id);
    } else {
      await incrementSyncRetry(item.id);
    }
  }
  
  return {
    success: conflicts.length === 0,
    itemsProcessed: processed,
    conflicts,
  };
}

export async function pullChanges(): Promise<SyncResult> {
  const settings = await getSettings();
  const conflicts: string[] = [];
  let processed = 0;
  
  // Get last sync time from most recently synced project
  const projects = await db.projects.orderBy('lastSyncedAt').reverse().first();
  const lastSyncTime = projects?.lastSyncedAt ?? null;
  
  const result = await pullFromServer(lastSyncTime);
  
  if (!result.success || !result.data) {
    return {
      success: false,
      error: result.error,
      itemsProcessed: 0,
      conflicts: [],
    };
  }
  
  for (const serverProject of result.data.projects) {
    const localRecord = await db.projects.get(serverProject.id);
    
    if (serverProject.deleted) {
      // Handle server-side deletion
      if (localRecord) {
        const localVersion = localRecord.data.sync?.version ?? 0;
        if (localVersion <= serverProject.version) {
          // Safe to delete locally
          await db.projects.delete(serverProject.id);
        } else {
          // Local has newer changes - conflict
          conflicts.push(serverProject.id);
        }
      }
    } else if (!localRecord) {
      // New project from server
      await saveProject(serverProject.data);
      await markProjectSynced(serverProject.id, serverProject.version);
      processed++;
    } else {
      // Existing project - check for conflicts
      const localVersion = localRecord.data.sync?.version ?? 0;
      const localModified = new Date(localRecord.data.sync?.lastModified ?? 0).getTime();
      const serverModified = new Date(serverProject.data.sync?.lastModified ?? 0).getTime();
      
      if (localRecord.syncStatus === 'pending') {
        // Local has unsaved changes - potential conflict
        if (serverProject.version > (localRecord.data.sync?.serverVersion ?? 0)) {
          conflicts.push(serverProject.id);
          await markProjectConflict(serverProject.id);
        }
      } else {
        // Safe to update from server
        await saveProject(serverProject.data);
        await markProjectSynced(serverProject.id, serverProject.version);
        processed++;
      }
    }
  }
  
  return {
    success: conflicts.length === 0,
    itemsProcessed: processed,
    conflicts,
  };
}

export async function syncNow(): Promise<SyncResult> {
  const settings = await getSettings();
  
  if (!settings.syncEnabled) {
    setSyncStatus('disabled');
    return { success: true, itemsProcessed: 0, conflicts: [] };
  }
  
  if (!isOnline()) {
    setSyncStatus('offline');
    return { success: false, error: 'Offline', itemsProcessed: 0, conflicts: [] };
  }
  
  if (isSyncing) {
    return { success: false, error: 'Sync already in progress', itemsProcessed: 0, conflicts: [] };
  }
  
  isSyncing = true;
  setSyncStatus('syncing');
  lastSyncAttempt = new Date();
  
  try {
    // Push local changes first
    const pushResult = await pushChanges();
    
    // Then pull server changes
    const pullResult = await pullChanges();
    
    const allConflicts = [...pushResult.conflicts, ...pullResult.conflicts];
    const totalProcessed = pushResult.itemsProcessed + pullResult.itemsProcessed;
    
    setSyncStatus(allConflicts.length > 0 ? 'error' : 'idle');
    
    return {
      success: pushResult.success && pullResult.success,
      itemsProcessed: totalProcessed,
      conflicts: allConflicts,
    };
  } catch (error) {
    setSyncStatus('error');
    return {
      success: false,
      error: String(error),
      itemsProcessed: 0,
      conflicts: [],
    };
  } finally {
    isSyncing = false;
  }
}

// ============================================
// Background Sync Management
// ============================================

export async function startBackgroundSync(): Promise<void> {
  const settings = await getSettings();
  
  if (!settings.syncEnabled || syncIntervalId) {
    return;
  }
  
  // Initial sync
  await syncNow();
  
  // Set up periodic sync
  syncIntervalId = setInterval(async () => {
    if (isOnline()) {
      await syncNow();
    }
  }, SYNC_INTERVAL);
  
  // Sync when coming back online
  onOnlineStatusChange(async (online) => {
    if (online) {
      await syncNow();
    } else {
      setSyncStatus('offline');
    }
  });
  
  console.log('[Sync] Background sync started');
}

export function stopBackgroundSync(): void {
  if (syncIntervalId) {
    clearInterval(syncIntervalId);
    syncIntervalId = null;
    console.log('[Sync] Background sync stopped');
  }
}

// ============================================
// Manual Sync Trigger (for UI)
// ============================================

export async function triggerManualSync(): Promise<SyncResult> {
  console.log('[Sync] Manual sync triggered');
  return syncNow();
}

// ============================================
// Debug/Development Helpers
// ============================================

export async function getSyncDebugInfo(): Promise<{
  status: SyncStatus;
  lastAttempt: Date | null;
  queueLength: number;
  isOnline: boolean;
}> {
  const queue = await getSyncQueue();
  
  return {
    status: currentStatus,
    lastAttempt: lastSyncAttempt,
    queueLength: queue.length,
    isOnline: isOnline(),
  };
}

