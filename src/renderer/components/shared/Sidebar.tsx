import { useUIStore, ViewType } from '../../stores/uiStore';
import { useProjectStore } from '../../stores/projectStore';

interface SidebarProps {
  onSave: () => void;
  onOpen: () => void;
  onNew: () => void;
}

const navItems: { id: ViewType; label: string; icon: React.ReactNode }[] = [
  {
    id: 'planner',
    label: 'Planner',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
      </svg>
    ),
  },
  {
    id: 'characters',
    label: 'Characters',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
      </svg>
    ),
  },
  {
    id: 'timeline',
    label: 'Timeline',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
      </svg>
    ),
  },
  {
    id: 'mindmap',
    label: 'Mind Map',
    icon: (
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M14 10l-2 1m0 0l-2-1m2 1v2.5M20 7l-2 1m2-1l-2-1m2 1v2.5M14 4l-2-1-2 1M4 7l2-1M4 7l2 1M4 7v2.5M12 21l-2-1m2 1l2-1m-2 1v-2.5M6 18l-2-1v-2.5M18 18l2-1v-2.5" />
      </svg>
    ),
  },
];

export default function Sidebar({ onSave, onOpen, onNew }: SidebarProps) {
  const { currentView, setCurrentView, sidebarCollapsed, toggleSidebar } = useUIStore();
  const { isDirty, project } = useProjectStore();
  
  // Count statistics
  const actCount = project.acts.length;
  const chapterCount = project.acts.reduce((sum, act) => sum + act.chapters.length, 0);
  const sceneCount = project.acts.reduce(
    (sum, act) => sum + act.chapters.reduce((s, ch) => s + ch.scenes.length, 0),
    0
  );
  
  return (
    <aside
      className={`nav-sidebar transition-all duration-300 ${
        sidebarCollapsed ? 'w-16' : 'w-64'
      }`}
    >
      {/* Logo */}
      <div className="nav-logo flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-400 to-secondary-500 flex items-center justify-center flex-shrink-0">
          <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
        </div>
        {!sidebarCollapsed && (
          <div>
            <h2 className="font-display font-bold text-lg text-surface-800">BookPlotter</h2>
            <p className="text-xs text-surface-500">Novel Planner</p>
          </div>
        )}
      </div>
      
      {/* Navigation */}
      <nav className="nav-menu">
        {!sidebarCollapsed && (
          <div className="text-xs font-medium text-surface-400 uppercase tracking-wider px-4 mb-2">
            Views
          </div>
        )}
        
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setCurrentView(item.id)}
            className={`w-full ${
              currentView === item.id ? 'sidebar-item-active' : 'sidebar-item'
            } ${sidebarCollapsed ? 'justify-center' : ''}`}
            title={sidebarCollapsed ? item.label : undefined}
          >
            {item.icon}
            {!sidebarCollapsed && <span>{item.label}</span>}
          </button>
        ))}
        
        {/* Statistics (when expanded) */}
        {!sidebarCollapsed && (
          <div className="mt-6 px-4">
            <div className="text-xs font-medium text-surface-400 uppercase tracking-wider mb-3">
              Statistics
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-surface-500">Acts</span>
                <span className="font-medium text-surface-700">{actCount}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-surface-500">Chapters</span>
                <span className="font-medium text-surface-700">{chapterCount}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-surface-500">Scenes</span>
                <span className="font-medium text-surface-700">{sceneCount}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-surface-500">Characters</span>
                <span className="font-medium text-surface-700">{project.characters.length}</span>
              </div>
            </div>
          </div>
        )}
      </nav>
      
      {/* Footer actions */}
      <div className="nav-footer space-y-1">
        <button
          onClick={onNew}
          className={`w-full sidebar-item ${sidebarCollapsed ? 'justify-center' : ''}`}
          title={sidebarCollapsed ? 'New Project' : undefined}
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 4v16m8-8H4" />
          </svg>
          {!sidebarCollapsed && <span>New Project</span>}
        </button>
        
        <button
          onClick={onOpen}
          className={`w-full sidebar-item ${sidebarCollapsed ? 'justify-center' : ''}`}
          title={sidebarCollapsed ? 'Open Project' : undefined}
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 19a2 2 0 01-2-2V7a2 2 0 012-2h4l2 2h4a2 2 0 012 2v1M5 19h14a2 2 0 002-2v-5a2 2 0 00-2-2H9a2 2 0 00-2 2v5a2 2 0 01-2 2z" />
          </svg>
          {!sidebarCollapsed && <span>Open Project</span>}
        </button>
        
        <button
          onClick={onSave}
          className={`w-full sidebar-item ${sidebarCollapsed ? 'justify-center' : ''} ${
            isDirty ? 'text-primary-600' : ''
          }`}
          title={sidebarCollapsed ? 'Save Project' : undefined}
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
          </svg>
          {!sidebarCollapsed && <span>Save{isDirty ? ' •' : ''}</span>}
        </button>
        
        <button
          onClick={toggleSidebar}
          className={`w-full sidebar-item ${sidebarCollapsed ? 'justify-center' : ''}`}
          title={sidebarCollapsed ? 'Expand' : 'Collapse'}
        >
          <svg
            className={`w-5 h-5 transition-transform ${sidebarCollapsed ? 'rotate-180' : ''}`}
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
          </svg>
          {!sidebarCollapsed && <span>Collapse</span>}
        </button>
      </div>
    </aside>
  );
}

