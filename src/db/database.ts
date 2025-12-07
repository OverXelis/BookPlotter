import Dexie, { type EntityTable } from 'dexie';
import type { ProjectRecord, SyncQueueItem, AppSettings, Project } from '@/types';
import { createDefaultSettings, generateId } from '@/types';

// ============================================
// BookPlotter Database Schema
// ============================================

export class BookPlotterDB extends Dexie {
  projects!: EntityTable<ProjectRecord, 'id'>;
  syncQueue!: EntityTable<SyncQueueItem, 'id'>;
  settings!: EntityTable<AppSettings, 'id'>;

  constructor() {
    super('BookPlotterDB');
    
    // Database schema version 1
    this.version(1).stores({
      // Projects table with indexes for listing and syncing
      projects: 'id, name, updatedAt, createdAt, syncStatus, lastSyncedAt',
      // Sync queue for offline changes to push to server
      syncQueue: 'id, projectId, operation, timestamp',
      // App settings (single row)
      settings: 'id',
    });
  }
}

// Singleton database instance
export const db = new BookPlotterDB();

// ============================================
// Settings Management
// ============================================

export async function getSettings(): Promise<AppSettings> {
  let settings = await db.settings.get('app-settings');
  
  if (!settings) {
    settings = createDefaultSettings();
    await db.settings.put(settings);
  }
  
  return settings;
}

export async function updateSettings(updates: Partial<Omit<AppSettings, 'id'>>): Promise<AppSettings> {
  const current = await getSettings();
  const updated = { ...current, ...updates };
  await db.settings.put(updated);
  return updated;
}

export async function getDeviceId(): Promise<string> {
  const settings = await getSettings();
  return settings.deviceId;
}

// ============================================
// Project CRUD Operations
// ============================================

export async function getAllProjects(): Promise<ProjectRecord[]> {
  return db.projects.orderBy('updatedAt').reverse().toArray();
}

export async function getProject(id: string): Promise<ProjectRecord | undefined> {
  return db.projects.get(id);
}

export async function getProjectData(id: string): Promise<Project | undefined> {
  const record = await db.projects.get(id);
  return record?.data;
}

export async function saveProject(project: Project): Promise<ProjectRecord> {
  const deviceId = await getDeviceId();
  const now = new Date().toISOString();
  
  // Update sync metadata
  const updatedProject: Project = {
    ...project,
    updatedAt: now,
    sync: {
      deviceId,
      version: (project.sync?.version ?? 0) + 1,
      lastModified: now,
      syncStatus: project.sync?.syncStatus === 'synced' ? 'pending' : (project.sync?.syncStatus ?? 'local-only'),
      lastSyncedAt: project.sync?.lastSyncedAt ?? null,
    },
  };
  
  const record: ProjectRecord = {
    id: project.id,
    data: updatedProject,
    name: updatedProject.name,
    author: updatedProject.author,
    updatedAt: now,
    createdAt: project.createdAt,
    syncStatus: updatedProject.sync!.syncStatus,
    lastSyncedAt: updatedProject.sync!.lastSyncedAt,
    version: updatedProject.sync!.version,
  };
  
  await db.projects.put(record);
  
  // Add to sync queue if sync is enabled
  const settings = await getSettings();
  if (settings.syncEnabled) {
    await addToSyncQueue(project.id, 'update', updatedProject);
  }
  
  return record;
}

export async function createProject(name?: string): Promise<Project> {
  const { createEmptyProject } = await import('@/types');
  const project = createEmptyProject(name);
  const deviceId = await getDeviceId();
  
  project.sync = {
    ...project.sync!,
    deviceId,
  };
  
  await saveProject(project);
  
  // Update last opened project
  await updateSettings({ lastOpenedProjectId: project.id });
  
  return project;
}

export async function deleteProject(id: string): Promise<void> {
  const settings = await getSettings();
  
  // Add to sync queue before deleting (if sync enabled)
  if (settings.syncEnabled) {
    await addToSyncQueue(id, 'delete');
  }
  
  await db.projects.delete(id);
  
  // Clear last opened if this was it
  if (settings.lastOpenedProjectId === id) {
    await updateSettings({ lastOpenedProjectId: null });
  }
}

export async function duplicateProject(id: string, newName?: string): Promise<Project | undefined> {
  const original = await getProjectData(id);
  if (!original) return undefined;
  
  const duplicate: Project = {
    ...original,
    id: generateId(),
    name: newName ?? `${original.name} (Copy)`,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    sync: undefined, // Will be set by saveProject
  };
  
  await saveProject(duplicate);
  return duplicate;
}

// ============================================
// Import/Export Operations
// ============================================

export async function importProject(jsonData: string): Promise<Project> {
  const parsed = JSON.parse(jsonData) as Project;
  const deviceId = await getDeviceId();
  const now = new Date().toISOString();
  
  // Assign new ID to avoid conflicts
  const project: Project = {
    ...parsed,
    id: generateId(),
    createdAt: now,
    updatedAt: now,
    sync: {
      deviceId,
      version: 1,
      lastModified: now,
      syncStatus: 'local-only',
      lastSyncedAt: null,
    },
  };
  
  await saveProject(project);
  return project;
}

export async function exportProject(id: string): Promise<string | undefined> {
  const project = await getProjectData(id);
  if (!project) return undefined;
  
  // Remove sync metadata for export
  const { sync, ...exportData } = project;
  return JSON.stringify(exportData, null, 2);
}

// ============================================
// Sync Queue Operations
// ============================================

export async function addToSyncQueue(
  projectId: string,
  operation: SyncQueueItem['operation'],
  data?: Project
): Promise<void> {
  const item: SyncQueueItem = {
    id: generateId(),
    projectId,
    operation,
    data,
    timestamp: new Date().toISOString(),
    retryCount: 0,
  };
  
  await db.syncQueue.put(item);
}

export async function getSyncQueue(): Promise<SyncQueueItem[]> {
  return db.syncQueue.orderBy('timestamp').toArray();
}

export async function removeSyncQueueItem(id: string): Promise<void> {
  await db.syncQueue.delete(id);
}

export async function clearSyncQueue(): Promise<void> {
  await db.syncQueue.clear();
}

export async function incrementSyncRetry(id: string): Promise<void> {
  const item = await db.syncQueue.get(id);
  if (item) {
    await db.syncQueue.update(id, { retryCount: item.retryCount + 1 });
  }
}

// ============================================
// Project Sync Status Updates
// ============================================

export async function markProjectSynced(id: string, serverVersion?: number): Promise<void> {
  const record = await db.projects.get(id);
  if (!record) return;
  
  const now = new Date().toISOString();
  const updatedData: Project = {
    ...record.data,
    sync: {
      ...record.data.sync!,
      syncStatus: 'synced',
      lastSyncedAt: now,
      serverVersion: serverVersion ?? record.data.sync?.version,
    },
  };
  
  await db.projects.update(id, {
    data: updatedData,
    syncStatus: 'synced',
    lastSyncedAt: now,
  });
}

export async function markProjectConflict(id: string): Promise<void> {
  const record = await db.projects.get(id);
  if (!record) return;
  
  const updatedData: Project = {
    ...record.data,
    sync: {
      ...record.data.sync!,
      syncStatus: 'conflict',
    },
  };
  
  await db.projects.update(id, {
    data: updatedData,
    syncStatus: 'conflict',
  });
}

// ============================================
// Database Utilities
// ============================================

export async function clearAllData(): Promise<void> {
  await db.transaction('rw', [db.projects, db.syncQueue, db.settings], async () => {
    await db.projects.clear();
    await db.syncQueue.clear();
    await db.settings.clear();
  });
}

export async function getDatabaseStats(): Promise<{
  projectCount: number;
  syncQueueLength: number;
  pendingSyncCount: number;
}> {
  const [projectCount, syncQueueLength, pendingSyncCount] = await Promise.all([
    db.projects.count(),
    db.syncQueue.count(),
    db.projects.where('syncStatus').equals('pending').count(),
  ]);
  
  return { projectCount, syncQueueLength, pendingSyncCount };
}

