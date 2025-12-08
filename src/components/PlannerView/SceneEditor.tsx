import type { Scene, SetbackType, Sequel } from '@/types';
import { useProjectStore } from '@/stores/projectStore';
import SequelEditor from './SequelEditor';
import { TrashIcon, PlusIcon, DownloadIcon } from '@/components/shared/Icons';
import { formatSceneForExport, downloadTextFile } from '@/utils/exportUtils';

interface SceneEditorProps {
  scene: Scene;
  actId: string;
  chapterId: string;
}

const setbackOptions: { value: SetbackType; label: string; description: string }[] = [
  { value: 'YES', label: 'Yes', description: 'Goal achieved (use sparingly!)' },
  { value: 'YES_BUT', label: 'Yes, but...', description: 'Goal achieved with complications' },
  { value: 'NO', label: 'No', description: 'Goal denied, must try again' },
  { value: 'NO_AND_FURTHERMORE', label: 'No, and furthermore...', description: 'Goal denied AND things got worse!' },
];

export default function SceneEditor({ scene, actId, chapterId }: SceneEditorProps) {
  const { updateScene, deleteScene, addSequel, removeSequel, project, getAct, getChapter } = useProjectStore();
  
  const handleUpdate = (updates: Partial<Scene>) => {
    updateScene(actId, chapterId, scene.id, updates);
  };
  
  const handleDelete = () => {
    const itemType = scene.isStandaloneSequel ? 'sequel' : 'scene';
    if (confirm(`Delete ${itemType} "${scene.name}"?`)) {
      deleteScene(actId, chapterId, scene.id);
    }
  };
  
  const handleExport = () => {
    const act = getAct(actId);
    const chapter = getChapter(actId, chapterId);
    if (act && chapter) {
      const content = formatSceneForExport(scene, act, chapter, project);
      const filename = `${scene.name.replace(/[^a-z0-9]/gi, '_')}.txt`;
      downloadTextFile(content, filename);
    }
  };
  
  const handleAddSequel = () => {
    addSequel(actId, chapterId, scene.id);
  };
  
  const handleRemoveSequel = () => {
    if (confirm('Remove sequel from this scene?')) {
      removeSequel(actId, chapterId, scene.id);
    }
  };
  
  const handleTagToggle = (tagId: string) => {
    const newTags = scene.tags.includes(tagId)
      ? scene.tags.filter(t => t !== tagId)
      : [...scene.tags, tagId];
    handleUpdate({ tags: newTags });
  };
  
  const handleSequelUpdate = (updates: Partial<Sequel>) => {
    if (scene.sequel) {
      handleUpdate({ sequel: { ...scene.sequel, ...updates } });
    }
  };
  
  // Render standalone sequel editor
  if (scene.isStandaloneSequel) {
    return (
      <div className="p-6 max-w-4xl mx-auto animate-fade-in">
        <div className="panel border-warm-200 bg-warm-50/30">
          <div className="panel-header flex items-center justify-between bg-warm-100/50 border-warm-200">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-warm-200 flex items-center justify-center">
                <svg className="w-4 h-4 text-warm-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
                </svg>
              </div>
              <input
                type="text"
                value={scene.name}
                onChange={(e) => handleUpdate({ name: e.target.value })}
                className="font-display font-semibold text-lg bg-transparent border-none focus:outline-none focus:ring-0 p-0 text-warm-800"
                placeholder="Sequel Name"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleExport}
                className="btn-icon text-warm-400 hover:text-warm-600"
                title="Export Sequel"
              >
                <DownloadIcon className="w-5 h-5" />
              </button>
              <button
                onClick={handleDelete}
                className="btn-icon text-warm-400 hover:text-red-500"
                title="Delete Sequel"
              >
                <TrashIcon className="w-5 h-5" />
              </button>
            </div>
          </div>
          
          <div className="panel-content space-y-6">
            <div className="p-3 bg-white/50 rounded-xl border border-warm-200">
              <p className="text-sm text-surface-600">
                <strong>Standalone Sequel:</strong> This sequel responds to a scene from a previous chapter. 
                Use this when a chapter starts with the emotional aftermath of the previous chapter's events.
              </p>
            </div>
            
            <p className="text-sm text-surface-600 bg-white/50 rounded-xl p-3 border border-warm-200">
              <strong>Remember the order:</strong> Emotion → Reason → Anticipation → Choice.
              This is how humans psychologically process events.
            </p>
            
            {/* POV Character */}
            <div>
              <label className="input-label">Point of View Character</label>
              <select
                value={scene.povCharacterId || ''}
                onChange={(e) => handleUpdate({ povCharacterId: e.target.value || null })}
                className="select border-warm-200 focus:border-warm-400"
              >
                <option value="">Select POV Character</option>
                {project.characters.map((char) => (
                  <option key={char.id} value={char.id}>
                    {char.name} ({char.role})
                  </option>
                ))}
              </select>
            </div>
            
            {/* Emotional Reaction */}
            <div>
              <label className="input-label flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-red-100 text-red-600 flex items-center justify-center text-xs font-bold">1</span>
                Emotional Reaction
              </label>
              <textarea
                value={scene.sequel?.emotionalReaction || ''}
                onChange={(e) => handleSequelUpdate({ emotionalReaction: e.target.value })}
                className="textarea border-warm-200 focus:border-warm-400 focus:ring-warm-100"
                placeholder="How does the character react emotionally? What's their gut response to what just happened?"
                rows={3}
              />
              <p className="mt-1 text-xs text-surface-400">
                Stunned, horrified, outraged, devastated - the first instinctive response
              </p>
            </div>
            
            {/* Review, Logic & Reason */}
            <div>
              <label className="input-label flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold">2</span>
                Review, Logic & Reason
              </label>
              <textarea
                value={scene.sequel?.reviewLogicReason || ''}
                onChange={(e) => handleSequelUpdate({ reviewLogicReason: e.target.value })}
                className="textarea border-warm-200 focus:border-warm-400 focus:ring-warm-100"
                placeholder="What does the character think about? How do they process what happened logically?"
                rows={3}
              />
              <p className="mt-1 text-xs text-surface-400">
                Brain kicks in - reviewing facts, considering options, understanding the situation
              </p>
            </div>
            
            {/* Anticipation */}
            <div>
              <label className="input-label flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center text-xs font-bold">3</span>
                Anticipation
              </label>
              <textarea
                value={scene.sequel?.anticipation || ''}
                onChange={(e) => handleSequelUpdate({ anticipation: e.target.value })}
                className="textarea border-warm-200 focus:border-warm-400 focus:ring-warm-100"
                placeholder="What does the character anticipate might happen next? What are the possible outcomes?"
                rows={3}
              />
              <p className="mt-1 text-xs text-surface-400">
                Looking ahead - what could happen if they do X, Y, or Z?
              </p>
            </div>
            
            {/* Choice */}
            <div>
              <label className="input-label flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-green-100 text-green-600 flex items-center justify-center text-xs font-bold">4</span>
                Choice (New Goal)
              </label>
              <textarea
                value={scene.sequel?.choice || ''}
                onChange={(e) => handleSequelUpdate({ choice: e.target.value })}
                className="textarea border-warm-200 focus:border-warm-400 focus:ring-warm-100"
                placeholder="What does the character decide to do? This becomes the goal for the next scene."
                rows={3}
              />
              <p className="mt-1 text-xs text-surface-400">
                The decision that propels us into the next scene
              </p>
            </div>
            
            {/* Tags */}
            <div>
              <label className="input-label">Plot Lines / Tags</label>
              <div className="flex flex-wrap gap-2">
                {project.tags.map((tag) => (
                  <button
                    key={tag.id}
                    onClick={() => handleTagToggle(tag.id)}
                    className={`badge transition-all ${
                      scene.tags.includes(tag.id)
                        ? 'ring-2 ring-offset-1'
                        : 'opacity-50 hover:opacity-75'
                    }`}
                    style={{ 
                      backgroundColor: `${tag.color}20`,
                      color: tag.color,
                      borderColor: tag.color,
                      ...(scene.tags.includes(tag.id) ? { ringColor: tag.color } : {})
                    }}
                  >
                    {tag.name}
                  </button>
                ))}
                {project.tags.length === 0 && (
                  <p className="text-sm text-surface-400">
                    No tags defined. Add tags in the Characters view.
                  </p>
                )}
              </div>
            </div>
            
            {/* Notes */}
            <div>
              <label className="input-label">Notes</label>
              <textarea
                value={scene.notes}
                onChange={(e) => handleUpdate({ notes: e.target.value })}
                className="textarea border-warm-200 focus:border-warm-400"
                placeholder="Any additional notes about this sequel..."
                rows={2}
              />
            </div>
          </div>
        </div>
      </div>
    );
  }
  
  // Regular scene editor
  return (
    <div className="p-6 max-w-4xl mx-auto animate-fade-in">
      <div className="panel">
        <div className="panel-header flex items-center justify-between">
          <div className="flex items-center gap-3">
            <input
              type="text"
              value={scene.name}
              onChange={(e) => handleUpdate({ name: e.target.value })}
              className="font-display font-semibold text-lg bg-transparent border-none focus:outline-none focus:ring-0 p-0"
              placeholder="Scene Name"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleExport}
              className="btn-icon text-surface-400 hover:text-primary-600"
              title="Export Scene"
            >
              <DownloadIcon className="w-5 h-5" />
            </button>
            <button
              onClick={handleDelete}
              className="btn-icon text-surface-400 hover:text-red-500"
              title="Delete Scene"
            >
              <TrashIcon className="w-5 h-5" />
            </button>
          </div>
        </div>
        
        <div className="panel-content space-y-6">
          {/* POV Character */}
          <div>
            <label className="input-label">Point of View Character</label>
            <select
              value={scene.povCharacterId || ''}
              onChange={(e) => handleUpdate({ povCharacterId: e.target.value || null })}
              className="select"
            >
              <option value="">Select POV Character</option>
              {project.characters.map((char) => (
                <option key={char.id} value={char.id}>
                  {char.name} ({char.role})
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-surface-400">
              Pick the character with the most at stake emotionally
            </p>
          </div>
          
          {/* Setting */}
          <div>
            <label className="input-label">Setting</label>
            <input
              type="text"
              value={scene.setting}
              onChange={(e) => handleUpdate({ setting: e.target.value })}
              className="input"
              placeholder="Where and when does this scene take place?"
            />
          </div>
          
          {/* Goal */}
          <div>
            <label className="input-label">Goal</label>
            <textarea
              value={scene.goal}
              onChange={(e) => handleUpdate({ goal: e.target.value })}
              className="textarea"
              placeholder="What is your POV character actively trying to accomplish? Be specific and concrete."
              rows={3}
            />
            <p className="mt-1 text-xs text-surface-400">
              Must be clear, specific, apparently attainable, and important to the character
            </p>
          </div>
          
          {/* Conflict */}
          <div>
            <label className="input-label">Conflict (Scene Question)</label>
            <textarea
              value={scene.conflict}
              onChange={(e) => handleUpdate({ conflict: e.target.value })}
              className="textarea"
              placeholder="What opposition does the character face? Who or what is trying to stop them?"
              rows={3}
            />
            <p className="mt-1 text-xs text-surface-400">
              Conflict happens between characters. An antagonist with their own goal working against the protagonist.
            </p>
          </div>
          
          {/* Setback Type */}
          <div>
            <label className="input-label">Setback Type (Scene Answer)</label>
            <div className="grid grid-cols-2 gap-3">
              {setbackOptions.map((option) => (
                <button
                  key={option.value}
                  onClick={() => handleUpdate({ setbackType: option.value })}
                  className={`p-3 rounded-xl border-2 text-left transition-all ${
                    scene.setbackType === option.value
                      ? 'border-primary-400 bg-primary-50'
                      : 'border-surface-200 hover:border-surface-300'
                  }`}
                >
                  <div className="font-medium text-sm">{option.label}</div>
                  <div className="text-xs text-surface-500 mt-0.5">{option.description}</div>
                </button>
              ))}
            </div>
          </div>
          
          {/* Setback Details */}
          <div>
            <label className="input-label">Setback Details</label>
            <textarea
              value={scene.setback}
              onChange={(e) => handleUpdate({ setback: e.target.value })}
              className="textarea"
              placeholder="Describe what happens. How does the scene end? What's the disaster?"
              rows={3}
            />
          </div>
          
          {/* Tags */}
          <div>
            <label className="input-label">Plot Lines / Tags</label>
            <div className="flex flex-wrap gap-2">
              {project.tags.map((tag) => (
                <button
                  key={tag.id}
                  onClick={() => handleTagToggle(tag.id)}
                  className={`badge transition-all ${
                    scene.tags.includes(tag.id)
                      ? 'ring-2 ring-offset-1'
                      : 'opacity-50 hover:opacity-75'
                  }`}
                  style={{ 
                    backgroundColor: `${tag.color}20`,
                    color: tag.color,
                    borderColor: tag.color,
                    ...(scene.tags.includes(tag.id) ? { ringColor: tag.color } : {})
                  }}
                >
                  {tag.name}
                </button>
              ))}
              {project.tags.length === 0 && (
                <p className="text-sm text-surface-400">
                  No tags defined. Add tags in the Characters view.
                </p>
              )}
            </div>
          </div>
          
          {/* Notes */}
          <div>
            <label className="input-label">Notes</label>
            <textarea
              value={scene.notes}
              onChange={(e) => handleUpdate({ notes: e.target.value })}
              className="textarea"
              placeholder="Any additional notes about this scene..."
              rows={2}
            />
          </div>
        </div>
      </div>
      
      {/* Sequel Section */}
      <div className="mt-6">
        {scene.sequel ? (
          <SequelEditor
            sequel={scene.sequel}
            actId={actId}
            chapterId={chapterId}
            sceneId={scene.id}
            onRemove={handleRemoveSequel}
          />
        ) : (
          <button
            onClick={handleAddSequel}
            className="w-full panel p-4 flex items-center justify-center gap-2 text-surface-500 hover:text-primary-600 hover:border-primary-200 transition-colors"
          >
            <PlusIcon className="w-5 h-5" />
            <span>Add Sequel</span>
          </button>
        )}
      </div>
    </div>
  );
}

