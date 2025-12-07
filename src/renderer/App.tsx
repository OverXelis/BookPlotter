import { useEffect, useState } from 'react';
import { useUIStore, ViewType } from './stores/uiStore';
import { useProjectStore } from './stores/projectStore';
import Sidebar from './components/shared/Sidebar';
import PlannerView from './components/PlannerView';
import CharacterView from './components/CharacterView';
import TimelineView from './components/TimelineView';
import MindMapView from './components/MindMapView';
import ConfirmDialog from '../components/ConfirmDialog';
import { useAutoSave, checkForRecoveredData, clearAutoSave, getAutoSaveAge } from './hooks/useAutoSave';

const viewComponents: Record<ViewType, React.FC> = {
  planner: PlannerView,
  characters: CharacterView,
  timeline: TimelineView,
  mindmap: MindMapView,
};

function App() {
  const { currentView } = useUIStore();
  const { project, isDirty, filePath, setProject, setFilePath, setDirty } = useProjectStore();
  const [showRecoveryModal, setShowRecoveryModal] = useState(false);
  const [recoveredData, setRecoveredData] = useState<ReturnType<typeof checkForRecoveredData>>(null);
  const [lastAutoSave, setLastAutoSave] = useState<string | null>(null);
  const [showUnsavedDialog, setShowUnsavedDialog] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  
  // Initialize auto-save
  useAutoSave();
  
  const CurrentViewComponent = viewComponents[currentView];
  
  // Check for recovered data on mount
  useEffect(() => {
    const recovered = checkForRecoveredData();
    if (recovered && recovered.project) {
      // Only show recovery if there's actual content
      const hasContent = recovered.project.acts.length > 0 || 
                        recovered.project.characters.length > 0 ||
                        recovered.project.name !== 'Untitled Project';
      if (hasContent) {
        setRecoveredData(recovered);
        setShowRecoveryModal(true);
      }
    }
  }, []);
  
  // Update last auto-save indicator periodically
  useEffect(() => {
    const updateAge = () => setLastAutoSave(getAutoSaveAge());
    updateAge();
    const interval = setInterval(updateAge, 30000);
    return () => clearInterval(interval);
  }, []);
  
  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = async (e: KeyboardEvent) => {
      // Ctrl/Cmd + S to save
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        await handleSave();
      }
      // Ctrl/Cmd + O to open
      if ((e.ctrlKey || e.metaKey) && e.key === 'o') {
        e.preventDefault();
        if (isDirty) {
          setPendingAction(() => handleOpen);
          setShowUnsavedDialog(true);
        } else {
          await handleOpen();
        }
      }
      // Ctrl/Cmd + N for new project
      if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
        e.preventDefault();
        if (isDirty) {
          setPendingAction(() => handleNew);
          setShowUnsavedDialog(true);
        } else {
          handleNew();
        }
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [project, filePath, isDirty]);
  
  const handleSave = async () => {
    if (!window.electronAPI) {
      // Web fallback - download as file
      const content = JSON.stringify(project, null, 2);
      const blob = new Blob([content], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${project.name || 'project'}.novel`;
      a.click();
      URL.revokeObjectURL(url);
      setDirty(false);
      clearAutoSave(); // Clear auto-save after successful save
      return;
    }
    
    const content = JSON.stringify(project, null, 2);
    
    if (filePath) {
      const result = await window.electronAPI.saveProject({ filePath, content });
      if (result.success) {
        setDirty(false);
        clearAutoSave(); // Clear auto-save after successful save
      }
    } else {
      const result = await window.electronAPI.saveProjectAs({
        content,
        defaultName: `${project.name || 'project'}.novel`,
      });
      if (!result.canceled && result.filePath) {
        setFilePath(result.filePath);
        setDirty(false);
        clearAutoSave(); // Clear auto-save after successful save
      }
    }
  };
  
  const handleOpen = async () => {
    if (!window.electronAPI) {
      // Web fallback - use file input
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.novel,.json';
      input.onchange = async (e) => {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (file) {
          const text = await file.text();
          try {
            const loadedProject = JSON.parse(text);
            setProject(loadedProject);
            clearAutoSave(); // Clear auto-save when opening a new file
          } catch (err) {
            console.error('Failed to parse project file:', err);
          }
        }
      };
      input.click();
      return;
    }
    
    const result = await window.electronAPI.openProject();
    if (!result.canceled && result.content) {
      try {
        const loadedProject = JSON.parse(result.content);
        setProject(loadedProject);
        setFilePath(result.filePath || null);
        clearAutoSave(); // Clear auto-save when opening a new file
      } catch (err) {
        console.error('Failed to parse project file:', err);
      }
    }
  };
  
  const handleNew = async () => {
    useProjectStore.getState().newProject();
    clearAutoSave(); // Clear auto-save when creating new project
  };
  
  const handleRecoverData = () => {
    if (recoveredData?.project) {
      setProject(recoveredData.project);
      if (recoveredData.filePath) {
        setFilePath(recoveredData.filePath);
      }
      setDirty(true); // Mark as dirty since it's recovered unsaved data
    }
    setShowRecoveryModal(false);
  };
  
  const handleDiscardRecovery = () => {
    clearAutoSave();
    setShowRecoveryModal(false);
  };
  
  // Add beforeunload warning for unsaved changes
  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = '';
        return '';
      }
    };
    
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);
  
  // Handle unsaved changes dialog
  const handleUnsavedDialogConfirm = async () => {
    await handleSave();
    setShowUnsavedDialog(false);
    // Execute the pending action after save
    if (pendingAction) {
      setTimeout(() => {
        pendingAction();
        setPendingAction(null);
      }, 100);
    }
  };
  
  const handleUnsavedDialogCancel = () => {
    setPendingAction(null);
    setShowUnsavedDialog(false);
  };
  
  const handleDiscardChanges = () => {
    setDirty(false);
    clearAutoSave();
    setPendingAction(null);
    setShowUnsavedDialog(false);
    // Execute the pending action without saving
    if (pendingAction) {
      setTimeout(() => {
        pendingAction();
      }, 100);
    }
  };
  
  // Wrapper functions that check for unsaved changes
  const handleNewWithWarning = () => {
    if (isDirty) {
      setPendingAction(() => handleNew);
      setShowUnsavedDialog(true);
    } else {
      handleNew();
    }
  };
  
  const handleOpenWithWarning = () => {
    if (isDirty) {
      setPendingAction(() => handleOpen);
      setShowUnsavedDialog(true);
    } else {
      handleOpen();
    }
  };

  const handleBackToProjects = () => {
    if (isDirty) {
      setPendingAction(() => handleNew);
      setShowUnsavedDialog(true);
    } else {
      handleNew();
    }
  };
  
  return (
    <div className="flex h-screen bg-surface-50">
      <Sidebar onSave={handleSave} onBackToProjects={handleBackToProjects} />
      
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="flex items-center justify-between px-6 py-4 bg-white border-b border-surface-100">
          <div className="flex items-center gap-4">
            <button
              onClick={handleBackToProjects}
              className="flex items-center gap-2 px-4 py-2.5 rounded-lg bg-surface-100 hover:bg-surface-200 active:bg-surface-300 transition-colors font-medium text-surface-700 hover:text-surface-800"
              title="Back to Projects"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              <span>Projects</span>
            </button>
            
            <div>
              <h1 className="font-display font-semibold text-xl text-surface-800">
                {project.name || 'Untitled Project'}
                {isDirty && <span className="ml-2 text-surface-400">•</span>}
              </h1>
              {project.author && (
                <p className="text-sm text-surface-500">by {project.author}</p>
              )}
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            {lastAutoSave && isDirty && (
              <span className="text-xs text-accent-500 bg-accent-50 px-2 py-1 rounded-full">
                Auto-saved {lastAutoSave}
              </span>
            )}
            {filePath && (
              <span className="text-xs text-surface-400 max-w-[300px] truncate">
                {filePath}
              </span>
            )}
          </div>
        </header>
        
        {/* Main content area */}
        <div className="flex-1 overflow-hidden">
          <CurrentViewComponent />
        </div>
      </main>
      
      {/* Recovery Modal */}
      {showRecoveryModal && recoveredData && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 animate-fade-in">
          <div className="bg-white rounded-bubble shadow-xl max-w-md w-full mx-4 animate-scale-in">
            <div className="p-6">
              <div className="w-12 h-12 rounded-full bg-accent-100 flex items-center justify-center mx-auto mb-4">
                <svg className="w-6 h-6 text-accent-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </div>
              
              <h2 className="text-xl font-display font-semibold text-center text-surface-800 mb-2">
                Recover Unsaved Work?
              </h2>
              
              <p className="text-surface-600 text-center mb-4">
                We found auto-saved work from your last session.
              </p>
              
              <div className="bg-surface-50 rounded-xl p-4 mb-6">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-surface-500">Project:</span>
                  <span className="font-medium text-surface-700">{recoveredData.project.name}</span>
                </div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-surface-500">Acts:</span>
                  <span className="font-medium text-surface-700">{recoveredData.project.acts.length}</span>
                </div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-surface-500">Characters:</span>
                  <span className="font-medium text-surface-700">{recoveredData.project.characters.length}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-surface-500">Saved:</span>
                  <span className="font-medium text-surface-700">
                    {new Date(recoveredData.savedAt).toLocaleString()}
                  </span>
                </div>
              </div>
              
              <div className="flex gap-3">
                <button
                  onClick={handleDiscardRecovery}
                  className="flex-1 btn-secondary"
                >
                  Discard
                </button>
                <button
                  onClick={handleRecoverData}
                  className="flex-1 btn-primary"
                >
                  Recover
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Unsaved Changes Dialog */}
      <ConfirmDialog
        isOpen={showUnsavedDialog}
        title="Unsaved Changes"
        message="You have unsaved changes. Would you like to save them before proceeding?"
        confirmLabel="Save Changes"
        cancelLabel="Don't Save"
        isDangerous={false}
        onConfirm={handleUnsavedDialogConfirm}
        onCancel={handleDiscardChanges}
      />
    </div>
  );
}

export default App;
