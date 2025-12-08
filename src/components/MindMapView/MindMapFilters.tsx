import { useProjectStore } from '@/stores/projectStore';
import type { MindMapViewMode, MindMapFilterState } from './types';

interface MindMapFiltersProps {
  viewMode: MindMapViewMode;
  onViewModeChange: (mode: MindMapViewMode) => void;
  filters: MindMapFilterState;
  onFilterChange: (filters: Partial<MindMapFilterState>) => void;
}

export default function MindMapFilters({ 
  viewMode, 
  onViewModeChange, 
  filters, 
  onFilterChange 
}: MindMapFiltersProps) {
  const { project } = useProjectStore();

  const toggleTagFilter = (tagId: string) => {
    const newSelectedTags = filters.selectedTags.includes(tagId)
      ? filters.selectedTags.filter(id => id !== tagId)
      : [...filters.selectedTags, tagId];
    onFilterChange({ selectedTags: newSelectedTags });
  };

  const clearFilters = () => {
    onFilterChange({ selectedTags: [], showUntagged: true });
  };

  return (
    <div className="flex-shrink-0 px-6 py-4 bg-white border-b border-surface-100">
      <div className="flex items-center justify-between gap-4">
        {/* View mode toggle */}
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium text-surface-600">View:</span>
          <div className="flex rounded-lg bg-surface-100 p-1">
            <button
              onClick={() => onViewModeChange('tag-lanes')}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${
                viewMode === 'tag-lanes'
                  ? 'bg-white text-primary-600 shadow-sm'
                  : 'text-surface-500 hover:text-surface-700'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                </svg>
                Tag Lanes
              </span>
            </button>
            <button
              onClick={() => onViewModeChange('force-graph')}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-all ${
                viewMode === 'force-graph'
                  ? 'bg-white text-primary-600 shadow-sm'
                  : 'text-surface-500 hover:text-surface-700'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                </svg>
                Force Graph
              </span>
            </button>
          </div>
        </div>

        {/* Tag filters */}
        <div className="flex items-center gap-3 flex-1 justify-end overflow-hidden">
          <span className="text-sm font-medium text-surface-600 flex-shrink-0">Filter:</span>
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide">
            <button
              onClick={clearFilters}
              className={`badge flex-shrink-0 transition-all ${
                filters.selectedTags.length === 0
                  ? 'bg-primary-100 text-primary-700 ring-2 ring-primary-300'
                  : 'bg-surface-100 text-surface-600 hover:bg-surface-200'
              }`}
            >
              All
            </button>
            {project.tags.map(tag => (
              <button
                key={tag.id}
                onClick={() => toggleTagFilter(tag.id)}
                className={`badge flex-shrink-0 transition-all ${
                  filters.selectedTags.includes(tag.id)
                    ? 'ring-2 ring-offset-1'
                    : 'opacity-60 hover:opacity-80'
                }`}
                style={{
                  backgroundColor: `${tag.color}30`,
                  color: tag.color,
                  ...(filters.selectedTags.includes(tag.id) ? {
                    boxShadow: `0 0 0 2px ${tag.color}40`,
                  } : {}),
                }}
              >
                {tag.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Active filters indicator */}
      {filters.selectedTags.length > 0 && (
        <div className="mt-3 flex items-center gap-2">
          <span className="text-xs text-surface-500">
            Showing {filters.selectedTags.length} tag{filters.selectedTags.length !== 1 ? 's' : ''}:
          </span>
          <div className="flex flex-wrap gap-1">
            {filters.selectedTags.map(tagId => {
              const tag = project.tags.find(t => t.id === tagId);
              if (!tag) return null;
              return (
                <span
                  key={tagId}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs"
                  style={{
                    backgroundColor: `${tag.color}20`,
                    color: tag.color,
                  }}
                >
                  {tag.name}
                  <button
                    onClick={() => toggleTagFilter(tagId)}
                    className="hover:opacity-70 ml-0.5"
                  >
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </span>
              );
            })}
          </div>
          <button
            onClick={clearFilters}
            className="text-xs text-surface-400 hover:text-surface-600 underline ml-2"
          >
            Clear all
          </button>
        </div>
      )}
    </div>
  );
}

