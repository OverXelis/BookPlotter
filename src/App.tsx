import { useEffect, useState, useRef } from 'react';
import { useUIStore, ViewType } from '@/stores/uiStore';
import { useProjectStore } from '@/stores/projectStore';
import Sidebar from '@/components/shared/Sidebar';
import ProjectListView from '@/components/ProjectListView';
import PlannerView from '@/components/PlannerView';
import CharacterView from '@/components/CharacterView';
import TimelineView from '@/components/TimelineView';
import MindMapView from '@/components/MindMapView';
import ToastContainer from '@/components/ToastContainer';
import ConfirmDialog from '@/components/ConfirmDialog';
import { useAutoSave } from '@/hooks/useAutoSave';
import { getSettings } from '@/db/database';
import { onSyncStatusChange, isOnline, startBackgroundSync } from '@/db/syncService';

const viewComponents: Record<ViewType, React.FC> = {
  projects: ProjectListView,
  planner: PlannerView,
  characters: CharacterView,
  timeline: TimelineView,
  mindmap: MindMapView,
};

function App() {
  const { currentView, setCurrentView, setSyncStatus, showToast, openConfirmDialog, closeConfirmDialog, confirmDialog } = useUIStore();
  const { project, projectId, isDirty, loadProject, saveCurrentProject, exportToFile, loadProjectList } = useProjectStore();
  const [isInitializing, setIsInitializing] = useState(true);
  const pendingNavigationRef = useRef<(() => void) | null>(null);
  
  // Initialize auto-save
  useAutoSave();
  
  const CurrentViewComponent = viewComponents[currentView];
  
  // Initialize app - load last project if any
  useEffect(() => {
    const initialize = async () => {
      try {
        // Load project list first
        await loadProjectList();
        
        // Check for last opened project
        const settings = await getSettings();
        
        // Set initial sync status
        setSyncStatus(settings.syncEnabled ? (isOnline() ? 'idle' : 'offline') : 'disabled');
        
        // Subscribe to sync status changes
        const unsubscribe = onSyncStatusChange((status) => {
          setSyncStatus(status);
        });
        
        // Start background sync if enabled
        if (settings.syncEnabled) {
          startBackgroundSync();
        }
        
        // Load last project if exists
        if (settings.lastOpenedProjectId) {
          await loadProject(settings.lastOpenedProjectId);
          setCurrentView('planner');
        }
        
        setIsInitializing(false);
        
        return () => {
          unsubscribe();
        };
      } catch (error) {
        console.error('Failed to initialize:', error);
        setIsInitializing(false);
      }
    };
    
    initialize();
  }, []);
  
  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = async (e: KeyboardEvent) => {
      // Ctrl/Cmd + S to save
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        if (projectId) {
          await saveCurrentProject();
        }
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [projectId, saveCurrentProject]);
  
  // Warn before leaving with unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty && projectId && currentView !== 'projects') {
        e.preventDefault();
        e.returnValue = '';
        return '';
      }
    };
    
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty, projectId, currentView]);
  
  const handleSave = async () => {
    if (!projectId) return;
    await saveCurrentProject();
    showToast('Project saved successfully', 'success', 2000);
  };
  
  const handleGoBack = async () => {
    // If there are unsaved changes, ask for confirmation
    if (isDirty && projectId) {
      pendingNavigationRef.current = () => setCurrentView('projects');
      openConfirmDialog({
        title: 'Unsaved Changes',
        message: 'You have unsaved changes. Are you sure you want to leave without saving?',
        confirmLabel: 'Leave Without Saving',
        cancelLabel: 'Keep Editing',
        onConfirm: async () => {
          closeConfirmDialog();
          if (pendingNavigationRef.current) {
            pendingNavigationRef.current();
            pendingNavigationRef.current = null;
          }
        },
        onCancel: () => {
          closeConfirmDialog();
          pendingNavigationRef.current = null;
        },
      });
    } else {
      setCurrentView('projects');
    }
  };
  
  const handleExport = async () => {
    if (!projectId) return;
    
    const content = await exportToFile();
    if (content) {
      const blob = new Blob([content], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${project.name || 'project'}.novel`;
      a.click();
      URL.revokeObjectURL(url);
    }
  };
  
  // Loading state
  if (isInitializing) {
    return (
      <div className="flex h-screen bg-surface-50 items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 mx-auto mb-4 rounded-xl bg-gradient-to-br from-primary-400 to-secondary-500 flex items-center justify-center animate-pulse">
            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
          </div>
          <p className="text-surface-500">Loading BookPlotter...</p>
        </div>
      </div>
    );
  }
  
  // Projects view doesn't need header/sidebar chrome
  if (currentView === 'projects') {
    return (
      <div className="h-screen bg-surface-50">
        <CurrentViewComponent />
      </div>
    );
  }
  
  return (
    <div className="flex h-screen bg-surface-50">
      <Sidebar onSave={handleSave} onExport={handleExport} />
      
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="flex items-center justify-between px-6 py-4 bg-white border-b border-surface-100">
          <div className="flex items-center gap-4">
            <button
              onClick={handleGoBack}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-100 hover:bg-surface-200 active:bg-surface-300 transition-colors font-medium text-surface-600 hover:text-surface-800"
              title="Back to projects"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              <span>Projects</span>
            </button>
            <div>
              <h1 className="font-display font-semibold text-xl text-surface-800">
                {project.name || 'Untitled Project'}
                {isDirty && <span className="ml-2 text-primary-400">•</span>}
              </h1>
              {project.author && (
                <p className="text-sm text-surface-500">by {project.author}</p>
              )}
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            {isDirty && (
              <span className="text-xs text-amber-600 bg-amber-50 px-2 py-1 rounded-full">
                Unsaved changes
              </span>
            )}
          </div>
        </header>
        
        {/* Main content area */}
        <div className="flex-1 overflow-hidden">
          <CurrentViewComponent />
        </div>
      </main>
      
      {/* Toast notifications */}
      <ToastContainer />
      
      {/* Confirm Dialog for unsaved changes */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.title}
        message={confirmDialog.message}
        confirmLabel={confirmDialog.confirmLabel}
        cancelLabel={confirmDialog.cancelLabel}
        isDangerous={true}
        onConfirm={() => {
          confirmDialog.onConfirm?.();
        }}
        onCancel={() => {
          confirmDialog.onCancel?.();
        }}
      />
    </div>
  );
}

export default App;

