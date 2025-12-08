import type { Scene, Chapter, Act, Project } from '@/types';

/**
 * Formats a scene for export
 */
function formatScene(scene: Scene, project: Project, actName: string, chapterName: string): string {
  const lines: string[] = [];
  
  // Scene header
  if (scene.isStandaloneSequel) {
    lines.push(`SEQUEL: ${scene.name}`);
  } else {
    lines.push(`SCENE: ${scene.name}`);
  }
  lines.push(`Act: ${actName} | Chapter: ${chapterName}`);
  lines.push('');
  
  // POV Character
  if (scene.povCharacterId) {
    const povChar = project.characters.find(c => c.id === scene.povCharacterId);
    if (povChar) {
      lines.push(`Point of View: ${povChar.name} (${povChar.role})`);
    }
  }
  
  // Setting
  if (scene.setting) {
    lines.push(`Setting: ${scene.setting}`);
  }
  
  // For standalone sequels, show sequel content
  if (scene.isStandaloneSequel && scene.sequel) {
    lines.push('');
    lines.push('--- SEQUEL CONTENT ---');
    if (scene.sequel.emotionalReaction) {
      lines.push(`1. Emotional Reaction:`);
      lines.push(`   ${scene.sequel.emotionalReaction}`);
      lines.push('');
    }
    if (scene.sequel.reviewLogicReason) {
      lines.push(`2. Review, Logic & Reason:`);
      lines.push(`   ${scene.sequel.reviewLogicReason}`);
      lines.push('');
    }
    if (scene.sequel.anticipation) {
      lines.push(`3. Anticipation:`);
      lines.push(`   ${scene.sequel.anticipation}`);
      lines.push('');
    }
    if (scene.sequel.choice) {
      lines.push(`4. Choice (New Goal):`);
      lines.push(`   ${scene.sequel.choice}`);
      lines.push('');
    }
  } else {
    // Regular scene content
    if (scene.goal) {
      lines.push('');
      lines.push(`Goal:`);
      lines.push(`${scene.goal}`);
    }
    
    if (scene.conflict) {
      lines.push('');
      lines.push(`Conflict (Scene Question):`);
      lines.push(`${scene.conflict}`);
    }
    
    if (scene.setbackType) {
      const setbackLabels: Record<string, string> = {
        'YES': 'Yes',
        'YES_BUT': 'Yes, but...',
        'NO': 'No',
        'NO_AND_FURTHERMORE': 'No, and furthermore...',
      };
      lines.push('');
      lines.push(`Setback Type: ${setbackLabels[scene.setbackType] || scene.setbackType}`);
    }
    
    if (scene.setback) {
      lines.push('');
      lines.push(`Setback Details:`);
      lines.push(`${scene.setback}`);
    }
    
    // Sequel attached to scene
    if (scene.sequel) {
      lines.push('');
      lines.push('--- SEQUEL ---');
      if (scene.sequel.emotionalReaction) {
        lines.push(`1. Emotional Reaction:`);
        lines.push(`   ${scene.sequel.emotionalReaction}`);
        lines.push('');
      }
      if (scene.sequel.reviewLogicReason) {
        lines.push(`2. Review, Logic & Reason:`);
        lines.push(`   ${scene.sequel.reviewLogicReason}`);
        lines.push('');
      }
      if (scene.sequel.anticipation) {
        lines.push(`3. Anticipation:`);
        lines.push(`   ${scene.sequel.anticipation}`);
        lines.push('');
      }
      if (scene.sequel.choice) {
        lines.push(`4. Choice (New Goal):`);
        lines.push(`   ${scene.sequel.choice}`);
        lines.push('');
      }
    }
  }
  
  // Tags
  if (scene.tags.length > 0) {
    const tagNames = scene.tags
      .map(tagId => project.tags.find(t => t.id === tagId)?.name)
      .filter(Boolean);
    if (tagNames.length > 0) {
      lines.push('');
      lines.push(`Plot Lines / Tags: ${tagNames.join(', ')}`);
    }
  }
  
  // Notes
  if (scene.notes) {
    lines.push('');
    lines.push(`Notes:`);
    lines.push(`${scene.notes}`);
  }
  
  return lines.join('\n');
}

/**
 * Formats a chapter for export
 */
export function formatChapterForExport(chapter: Chapter, act: Act, project: Project): string {
  const lines: string[] = [];
  
  // Chapter header
  lines.push('='.repeat(60));
  lines.push(`CHAPTER: ${chapter.name}`);
  lines.push(`Act: ${act.name}`);
  lines.push('='.repeat(60));
  lines.push('');
  
  // Chapter summary
  if (chapter.summary) {
    lines.push(`Chapter Summary:`);
    lines.push(`${chapter.summary}`);
    lines.push('');
    lines.push('-'.repeat(60));
    lines.push('');
  }
  
  // Scenes
  chapter.scenes.forEach((scene, index) => {
    if (index > 0) {
      lines.push('');
      lines.push('-'.repeat(60));
      lines.push('');
    }
    lines.push(formatScene(scene, project, act.name, chapter.name));
  });
  
  return lines.join('\n');
}

/**
 * Formats an act for export
 */
export function formatActForExport(act: Act, project: Project): string {
  const lines: string[] = [];
  
  // Act header
  lines.push('='.repeat(60));
  lines.push(`ACT: ${act.name}`);
  lines.push('='.repeat(60));
  lines.push('');
  
  // Act description
  if (act.description) {
    lines.push(`Act Description:`);
    lines.push(`${act.description}`);
    lines.push('');
    lines.push('='.repeat(60));
    lines.push('');
  }
  
  // Chapters
  act.chapters.forEach((chapter, index) => {
    if (index > 0) {
      lines.push('');
      lines.push('');
      lines.push('='.repeat(60));
      lines.push('');
    }
    lines.push(formatChapterForExport(chapter, act, project));
  });
  
  return lines.join('\n');
}

/**
 * Formats a single scene for export
 */
export function formatSceneForExport(scene: Scene, act: Act, chapter: Chapter, project: Project): string {
  return formatScene(scene, project, act.name, chapter.name);
}

/**
 * Downloads text content as a file
 */
export function downloadTextFile(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

