import { useState } from 'react';
import { useProjectStore } from '@/stores/projectStore';
import type { Character, Tag } from '@/types';
import { PlusIcon, TrashIcon, UserIcon, TagIcon } from '@/components/shared/Icons';
import EmptyState from '@/components/shared/EmptyState';

type TabType = 'characters' | 'tags';

export default function CharacterView() {
  const [activeTab, setActiveTab] = useState<TabType>('characters');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  
  return (
    <div className="flex h-full">
      {/* Left panel - List */}
      <div className="w-80 flex-shrink-0 bg-white border-r border-surface-100 flex flex-col">
        {/* Tabs */}
        <div className="flex border-b border-surface-100">
          <button
            onClick={() => { setActiveTab('characters'); setSelectedId(null); }}
            className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === 'characters'
                ? 'text-primary-600 border-b-2 border-primary-500'
                : 'text-surface-500 hover:text-surface-700'
            }`}
          >
            <UserIcon className="w-4 h-4 inline mr-2" />
            Characters
          </button>
          <button
            onClick={() => { setActiveTab('tags'); setSelectedId(null); }}
            className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === 'tags'
                ? 'text-primary-600 border-b-2 border-primary-500'
                : 'text-surface-500 hover:text-surface-700'
            }`}
          >
            <TagIcon className="w-4 h-4 inline mr-2" />
            Tags
          </button>
        </div>
        
        {/* List content */}
        <div className="flex-1 overflow-y-auto">
          {activeTab === 'characters' ? (
            <CharacterList selectedId={selectedId} onSelect={setSelectedId} />
          ) : (
            <TagList selectedId={selectedId} onSelect={setSelectedId} />
          )}
        </div>
      </div>
      
      {/* Right panel - Editor */}
      <div className="flex-1 overflow-y-auto bg-surface-50">
        {activeTab === 'characters' ? (
          selectedId ? (
            <CharacterEditor characterId={selectedId} />
          ) : (
            <EmptyState
              icon={<UserIcon className="w-16 h-16" />}
              title="No Character Selected"
              description="Select a character from the list to edit their details, or create a new character."
            />
          )
        ) : (
          selectedId ? (
            <TagEditor tagId={selectedId} />
          ) : (
            <EmptyState
              icon={<TagIcon className="w-16 h-16" />}
              title="No Tag Selected"
              description="Select a tag from the list to edit it, or create a new tag to track plot lines."
            />
          )
        )}
      </div>
    </div>
  );
}

function CharacterList({ selectedId, onSelect }: { selectedId: string | null; onSelect: (id: string) => void }) {
  const { project, addCharacter } = useProjectStore();
  
  const roleColors: Record<Character['role'], string> = {
    protagonist: 'bg-primary-100 text-primary-700',
    antagonist: 'bg-red-100 text-red-700',
    supporting: 'bg-secondary-100 text-secondary-700',
    minor: 'bg-surface-100 text-surface-600',
  };
  
  return (
    <div className="p-3 space-y-2">
      {project.characters.map((char) => (
        <div
          key={char.id}
          onClick={() => onSelect(char.id)}
          className={`p-3 rounded-xl cursor-pointer transition-all ${
            selectedId === char.id
              ? 'bg-primary-50 border border-primary-200'
              : 'hover:bg-surface-50 border border-transparent'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold"
              style={{ backgroundColor: char.color }}
            >
              {char.name.charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-medium truncate">{char.name}</div>
              <span className={`text-xs px-2 py-0.5 rounded-full ${roleColors[char.role]}`}>
                {char.role}
              </span>
            </div>
          </div>
        </div>
      ))}
      
      <button
        onClick={addCharacter}
        className="w-full flex items-center justify-center gap-2 p-3 text-sm text-surface-500 hover:text-primary-600 hover:bg-surface-50 rounded-xl border border-dashed border-surface-300 hover:border-primary-300 transition-colors"
      >
        <PlusIcon className="w-4 h-4" />
        Add Character
      </button>
    </div>
  );
}

function CharacterEditor({ characterId }: { characterId: string }) {
  const { project, updateCharacter, deleteCharacter } = useProjectStore();
  const character = project.characters.find(c => c.id === characterId);
  
  if (!character) return null;
  
  const handleUpdate = (updates: Partial<Character>) => {
    updateCharacter(characterId, updates);
  };
  
  const handleDelete = () => {
    if (confirm(`Delete character "${character.name}"?`)) {
      deleteCharacter(characterId);
    }
  };
  
  const colorPresets = [
    '#7cc4ff', '#f0abfc', '#86efac', '#f6ba6d', '#fda4af',
    '#c4b5fd', '#67e8f9', '#fcd34d', '#a5b4fc', '#fb923c',
  ];
  
  return (
    <div className="p-6 max-w-2xl mx-auto animate-fade-in">
      <div className="panel">
        <div className="panel-header flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div
              className="w-14 h-14 rounded-full flex items-center justify-center text-white text-xl font-bold shadow-md"
              style={{ backgroundColor: character.color }}
            >
              {character.name.charAt(0).toUpperCase()}
            </div>
            <input
              type="text"
              value={character.name}
              onChange={(e) => handleUpdate({ name: e.target.value })}
              className="font-display font-semibold text-xl bg-transparent border-none focus:outline-none focus:ring-0 p-0"
              placeholder="Character Name"
            />
          </div>
          <button
            onClick={handleDelete}
            className="btn-icon text-surface-400 hover:text-red-500"
            title="Delete Character"
          >
            <TrashIcon className="w-5 h-5" />
          </button>
        </div>
        
        <div className="panel-content space-y-6">
          {/* Color */}
          <div>
            <label className="input-label">Color</label>
            <div className="flex flex-wrap gap-2">
              {colorPresets.map((color) => (
                <button
                  key={color}
                  onClick={() => handleUpdate({ color })}
                  className={`w-8 h-8 rounded-full transition-transform hover:scale-110 ${
                    character.color === color ? 'ring-2 ring-offset-2 ring-primary-500' : ''
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
              <input
                type="color"
                value={character.color}
                onChange={(e) => handleUpdate({ color: e.target.value })}
                className="w-8 h-8 rounded-full cursor-pointer"
              />
            </div>
          </div>
          
          {/* Role */}
          <div>
            <label className="input-label">Role</label>
            <select
              value={character.role}
              onChange={(e) => handleUpdate({ role: e.target.value as Character['role'] })}
              className="select"
            >
              <option value="protagonist">Protagonist</option>
              <option value="antagonist">Antagonist</option>
              <option value="supporting">Supporting</option>
              <option value="minor">Minor</option>
            </select>
          </div>
          
          {/* Description */}
          <div>
            <label className="input-label">Description</label>
            <textarea
              value={character.description}
              onChange={(e) => handleUpdate({ description: e.target.value })}
              className="textarea"
              placeholder="Physical appearance, personality traits, quirks..."
              rows={3}
            />
          </div>
          
          {/* Goals */}
          <div>
            <label className="input-label">Goals & Motivations</label>
            <textarea
              value={character.goals}
              onChange={(e) => handleUpdate({ goals: e.target.value })}
              className="textarea"
              placeholder="What does this character want? What drives them?"
              rows={3}
            />
          </div>
          
          {/* Backstory */}
          <div>
            <label className="input-label">Backstory</label>
            <textarea
              value={character.backstory}
              onChange={(e) => handleUpdate({ backstory: e.target.value })}
              className="textarea"
              placeholder="Key events from their past that shape who they are..."
              rows={4}
            />
          </div>
          
          {/* Notes */}
          <div>
            <label className="input-label">Notes</label>
            <textarea
              value={character.notes}
              onChange={(e) => handleUpdate({ notes: e.target.value })}
              className="textarea"
              placeholder="Any additional notes..."
              rows={3}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function TagList({ selectedId, onSelect }: { selectedId: string | null; onSelect: (id: string) => void }) {
  const { project, addTag } = useProjectStore();
  
  return (
    <div className="p-3 space-y-2">
      {project.tags.map((tag) => (
        <div
          key={tag.id}
          onClick={() => onSelect(tag.id)}
          className={`p-3 rounded-xl cursor-pointer transition-all ${
            selectedId === tag.id
              ? 'bg-primary-50 border border-primary-200'
              : 'hover:bg-surface-50 border border-transparent'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className="w-4 h-4 rounded-full"
              style={{ backgroundColor: tag.color }}
            />
            <span className="font-medium">{tag.name}</span>
          </div>
          {tag.description && (
            <p className="text-xs text-surface-500 mt-1 ml-7 truncate">
              {tag.description}
            </p>
          )}
        </div>
      ))}
      
      <button
        onClick={addTag}
        className="w-full flex items-center justify-center gap-2 p-3 text-sm text-surface-500 hover:text-primary-600 hover:bg-surface-50 rounded-xl border border-dashed border-surface-300 hover:border-primary-300 transition-colors"
      >
        <PlusIcon className="w-4 h-4" />
        Add Tag
      </button>
    </div>
  );
}

function TagEditor({ tagId }: { tagId: string }) {
  const { project, updateTag, deleteTag } = useProjectStore();
  const tag = project.tags.find(t => t.id === tagId);
  
  if (!tag) return null;
  
  const handleUpdate = (updates: Partial<Tag>) => {
    updateTag(tagId, updates);
  };
  
  const handleDelete = () => {
    if (confirm(`Delete tag "${tag.name}"?`)) {
      deleteTag(tagId);
    }
  };
  
  const colorPresets = [
    '#f0abfc', '#86efac', '#7cc4ff', '#fda4af', '#fcd34d',
    '#c4b5fd', '#67e8f9', '#fb923c', '#a5b4fc', '#f6ba6d',
  ];
  
  return (
    <div className="p-6 max-w-2xl mx-auto animate-fade-in">
      <div className="panel">
        <div className="panel-header flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div
              className="w-6 h-6 rounded-full"
              style={{ backgroundColor: tag.color }}
            />
            <input
              type="text"
              value={tag.name}
              onChange={(e) => handleUpdate({ name: e.target.value })}
              className="font-display font-semibold text-lg bg-transparent border-none focus:outline-none focus:ring-0 p-0"
              placeholder="Tag Name"
            />
          </div>
          <button
            onClick={handleDelete}
            className="btn-icon text-surface-400 hover:text-red-500"
            title="Delete Tag"
          >
            <TrashIcon className="w-5 h-5" />
          </button>
        </div>
        
        <div className="panel-content space-y-6">
          {/* Color */}
          <div>
            <label className="input-label">Color</label>
            <div className="flex flex-wrap gap-2">
              {colorPresets.map((color) => (
                <button
                  key={color}
                  onClick={() => handleUpdate({ color })}
                  className={`w-8 h-8 rounded-full transition-transform hover:scale-110 ${
                    tag.color === color ? 'ring-2 ring-offset-2 ring-primary-500' : ''
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
              <input
                type="color"
                value={tag.color}
                onChange={(e) => handleUpdate({ color: e.target.value })}
                className="w-8 h-8 rounded-full cursor-pointer"
              />
            </div>
          </div>
          
          {/* Description */}
          <div>
            <label className="input-label">Description</label>
            <textarea
              value={tag.description}
              onChange={(e) => handleUpdate({ description: e.target.value })}
              className="textarea"
              placeholder="What plot line or theme does this tag represent?"
              rows={3}
            />
          </div>
          
          <div className="p-4 bg-surface-50 rounded-xl">
            <h4 className="font-medium text-sm text-surface-700 mb-2">Usage Tips</h4>
            <ul className="text-xs text-surface-500 space-y-1">
              <li>• Use tags to track different plot lines (e.g., "Romance", "Mystery")</li>
              <li>• Track character arcs (e.g., "Hero's Journey", "Redemption")</li>
              <li>• Mark scenes by theme (e.g., "Trust", "Betrayal")</li>
              <li>• Tags help visualize plot threads in the Timeline view</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

