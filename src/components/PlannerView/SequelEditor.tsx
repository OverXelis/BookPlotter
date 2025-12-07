import type { Sequel } from '@/types';
import { useProjectStore } from '@/stores/projectStore';
import { TrashIcon } from '@/components/shared/Icons';

interface SequelEditorProps {
  sequel: Sequel;
  actId: string;
  chapterId: string;
  sceneId: string;
  onRemove: () => void;
}

export default function SequelEditor({ sequel, actId, chapterId, sceneId, onRemove }: SequelEditorProps) {
  const { updateSequel } = useProjectStore();
  
  const handleUpdate = (updates: Partial<Sequel>) => {
    updateSequel(actId, chapterId, sceneId, updates);
  };
  
  return (
    <div className="panel border-warm-200 bg-warm-50/30 animate-slide-up">
      <div className="panel-header flex items-center justify-between bg-warm-100/50 border-warm-200">
        <div>
          <h3 className="font-display font-semibold text-warm-800">Sequel</h3>
          <p className="text-xs text-warm-600 mt-0.5">The aftermath - emotional reaction to the scene</p>
        </div>
        <button
          onClick={onRemove}
          className="btn-icon text-warm-400 hover:text-red-500"
          title="Remove Sequel"
        >
          <TrashIcon className="w-5 h-5" />
        </button>
      </div>
      
      <div className="panel-content space-y-6">
        <p className="text-sm text-surface-600 bg-white/50 rounded-xl p-3 border border-warm-200">
          <strong>Remember the order:</strong> Emotion → Reason → Anticipation → Choice.
          This is how humans psychologically process events.
        </p>
        
        {/* Emotional Reaction */}
        <div>
          <label className="input-label flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-red-100 text-red-600 flex items-center justify-center text-xs font-bold">1</span>
            Emotional Reaction
          </label>
          <textarea
            value={sequel.emotionalReaction}
            onChange={(e) => handleUpdate({ emotionalReaction: e.target.value })}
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
            value={sequel.reviewLogicReason}
            onChange={(e) => handleUpdate({ reviewLogicReason: e.target.value })}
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
            value={sequel.anticipation}
            onChange={(e) => handleUpdate({ anticipation: e.target.value })}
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
            value={sequel.choice}
            onChange={(e) => handleUpdate({ choice: e.target.value })}
            className="textarea border-warm-200 focus:border-warm-400 focus:ring-warm-100"
            placeholder="What does the character decide to do? This becomes the goal for the next scene."
            rows={3}
          />
          <p className="mt-1 text-xs text-surface-400">
            The decision that propels us into the next scene
          </p>
        </div>
      </div>
    </div>
  );
}

