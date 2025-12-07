import { useEffect, useState } from 'react';
import { useProjectStore } from '@/stores/projectStore';
import { useUIStore } from '@/stores/uiStore';
import type { ProjectRecord } from '@/types';
import { formatDistanceToNow } from 'date-fns';

const ProjectListView: React.FC = () => {
  const { projectList, loadProjectList, loadProject, createNewProject, importFromFile } = useProjectStore();
  const { setCurrentView, syncStatus } = useUIStore();
  const [isCreating, setIsCreating] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [showImport, setShowImport] = useState(false);
  
  // Load project list on mount
  useEffect(() => {
    loadProjectList();
  }, [loadProjectList]);
  
  const handleCreateProject = async () => {
    if (!newProjectName.trim()) return;
    
    setIsCreating(true);
    try {
      await createNewProject(newProjectName.trim());
      setCurrentView('planner');
      setNewProjectName('');
    } catch (error) {
      console.error('Failed to create project:', error);
    } finally {
      setIsCreating(false);
    }
  };
  
  const handleOpenProject = async (project: ProjectRecord) => {
    await loadProject(project.id);
    setCurrentView('planner');
  };
  
  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    try {
      const text = await file.text();
      await importFromFile(text);
      setCurrentView('planner');
    } catch (error) {
      console.error('Failed to import project:', error);
      alert('Failed to import project. Please ensure the file is a valid BookPlotter JSON file.');
    }
    
    // Reset input
    e.target.value = '';
    setShowImport(false);
  };
  
  const getSyncStatusColor = (status: ProjectRecord['syncStatus']) => {
    switch (status) {
      case 'synced': return 'bg-emerald-400';
      case 'pending': return 'bg-amber-400';
      case 'conflict': return 'bg-red-400';
      case 'local-only': return 'bg-slate-400';
      default: return 'bg-slate-400';
    }
  };
  
  const getSyncStatusLabel = (status: ProjectRecord['syncStatus']) => {
    switch (status) {
      case 'synced': return 'Synced';
      case 'pending': return 'Pending sync';
      case 'conflict': return 'Conflict';
      case 'local-only': return 'Local only';
      default: return 'Unknown';
    }
  };
  
  return (
    <div className="h-full overflow-auto bg-gradient-to-br from-surface-50 via-primary-50/30 to-secondary-50/20">
      <div className="max-w-4xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-500 to-secondary-500 text-white mb-6 shadow-lg">
            <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
          </div>
          <h1 className="font-display text-3xl font-bold text-surface-800 mb-2">
            BookPlotter
          </h1>
          <p className="text-surface-500 max-w-md mx-auto">
            Plan and structure your stories with acts, chapters, scenes, and characters.
          </p>
          
          {/* Sync status indicator */}
          {syncStatus !== 'disabled' && (
            <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white shadow-sm border border-surface-100">
              <div className={`w-2 h-2 rounded-full ${
                syncStatus === 'syncing' ? 'bg-blue-400 animate-pulse' :
                syncStatus === 'error' ? 'bg-red-400' :
                syncStatus === 'offline' ? 'bg-amber-400' :
                'bg-emerald-400'
              }`} />
              <span className="text-xs text-surface-600">
                {syncStatus === 'syncing' ? 'Syncing...' :
                 syncStatus === 'error' ? 'Sync error' :
                 syncStatus === 'offline' ? 'Offline' :
                 'Connected'}
              </span>
            </div>
          )}
        </div>
        
        {/* Create New Project */}
        <div className="bg-white rounded-2xl shadow-soft border border-surface-100 p-6 mb-8">
          <h2 className="font-display font-semibold text-lg text-surface-800 mb-4">
            Create New Project
          </h2>
          <div className="flex gap-3">
            <input
              type="text"
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleCreateProject()}
              placeholder="Enter project name..."
              className="input flex-1"
            />
            <button
              onClick={handleCreateProject}
              disabled={!newProjectName.trim() || isCreating}
              className="btn-primary whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isCreating ? (
                <span className="flex items-center gap-2">
                  <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  Creating...
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Create
                </span>
              )}
            </button>
          </div>
        </div>
        
        {/* Import Section */}
        <div className="mb-8">
          {!showImport ? (
            <button
              onClick={() => setShowImport(true)}
              className="btn-ghost text-sm text-surface-500 hover:text-surface-700"
            >
              <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
              Import existing project
            </button>
          ) : (
            <div className="bg-surface-50 rounded-xl p-4 border border-surface-200">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-surface-700">Import from file</span>
                <button
                  onClick={() => setShowImport(false)}
                  className="text-surface-400 hover:text-surface-600"
                >
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <label className="flex items-center justify-center w-full h-24 border-2 border-dashed border-surface-300 rounded-xl cursor-pointer hover:border-primary-400 hover:bg-primary-50/50 transition-colors">
                <div className="text-center">
                  <svg className="w-8 h-8 mx-auto text-surface-400 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                  <span className="text-sm text-surface-500">Click to select .novel or .json file</span>
                </div>
                <input
                  type="file"
                  accept=".novel,.json"
                  onChange={handleImportFile}
                  className="hidden"
                />
              </label>
            </div>
          )}
        </div>
        
        {/* Project List */}
        <div>
          <h2 className="font-display font-semibold text-lg text-surface-800 mb-4">
            Your Projects
          </h2>
          
          {projectList.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-2xl border border-surface-100">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-surface-100 flex items-center justify-center">
                <svg className="w-8 h-8 text-surface-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                </svg>
              </div>
              <h3 className="font-medium text-surface-700 mb-1">No projects yet</h3>
              <p className="text-sm text-surface-500">Create your first project to get started!</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {projectList.map((project) => (
                <button
                  key={project.id}
                  onClick={() => handleOpenProject(project)}
                  className="w-full text-left bg-white rounded-xl border border-surface-100 p-5 hover:border-primary-300 hover:shadow-soft transition-all group"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-1">
                        <h3 className="font-display font-semibold text-surface-800 truncate group-hover:text-primary-600 transition-colors">
                          {project.name}
                        </h3>
                        <div className="flex items-center gap-1.5">
                          <div className={`w-2 h-2 rounded-full ${getSyncStatusColor(project.syncStatus)}`} />
                          <span className="text-xs text-surface-400">{getSyncStatusLabel(project.syncStatus)}</span>
                        </div>
                      </div>
                      {project.author && (
                        <p className="text-sm text-surface-500 mb-2">by {project.author}</p>
                      )}
                      <p className="text-xs text-surface-400">
                        Updated {formatDistanceToNow(new Date(project.updatedAt), { addSuffix: true })}
                      </p>
                    </div>
                    <svg className="w-5 h-5 text-surface-300 group-hover:text-primary-500 group-hover:translate-x-1 transition-all" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
        
        {/* Footer */}
        <div className="mt-12 text-center">
          <p className="text-xs text-surface-400">
            Your projects are stored locally in your browser. 
            {syncStatus !== 'disabled' && ' Sync to your server for backup and cross-device access.'}
          </p>
        </div>
      </div>
    </div>
  );
};

export default ProjectListView;

