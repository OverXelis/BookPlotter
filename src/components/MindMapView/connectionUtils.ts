import type { Scene } from '@/types';
import type { SceneWithContext, SceneConnection, ConnectionAnalysis } from './types';

/**
 * Calculate all connections between scenes based on shared tags
 */
export function calculateConnections(scenes: SceneWithContext[]): ConnectionAnalysis {
  const connections: SceneConnection[] = [];
  const connectionsByScene = new Map<string, SceneConnection[]>();

  // Initialize map for each scene
  scenes.forEach(({ scene }) => {
    connectionsByScene.set(scene.id, []);
  });

  // Find all connections (avoid duplicates by only connecting forward)
  for (let i = 0; i < scenes.length; i++) {
    const sourceScene = scenes[i].scene;
    if (sourceScene.tags.length === 0) continue;

    for (let j = i + 1; j < scenes.length; j++) {
      const targetScene = scenes[j].scene;
      if (targetScene.tags.length === 0) continue;

      // Find shared tags
      const sharedTags = sourceScene.tags.filter(tag => 
        targetScene.tags.includes(tag)
      );

      if (sharedTags.length > 0) {
        const connection: SceneConnection = {
          sourceId: sourceScene.id,
          targetId: targetScene.id,
          sharedTags,
          strength: sharedTags.length,
        };

        connections.push(connection);
        
        // Add to both scenes' connection lists
        connectionsByScene.get(sourceScene.id)?.push(connection);
        connectionsByScene.get(targetScene.id)?.push({
          ...connection,
          sourceId: targetScene.id,
          targetId: sourceScene.id,
        });
      }
    }
  }

  // Find central scenes (those with most connections)
  const connectionCounts = new Map<string, number>();
  scenes.forEach(({ scene }) => {
    connectionCounts.set(scene.id, connectionsByScene.get(scene.id)?.length || 0);
  });

  const sortedByConnections = [...connectionCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .filter(([_, count]) => count > 0);

  // Get top 20% or at least top 5 as "central" scenes
  const centralCount = Math.max(5, Math.ceil(sortedByConnections.length * 0.2));
  const centralScenes = sortedByConnections
    .slice(0, centralCount)
    .map(([id]) => id);

  return {
    connections,
    connectionsByScene,
    centralScenes,
  };
}

/**
 * Get all scenes connected to a specific scene
 */
export function getConnectedSceneIds(
  sceneId: string,
  connectionsByScene: Map<string, SceneConnection[]>
): string[] {
  const connections = connectionsByScene.get(sceneId) || [];
  return connections.map(c => c.targetId);
}

/**
 * Filter connections to only include those involving selected tags
 */
export function filterConnectionsByTags(
  connections: SceneConnection[],
  selectedTagIds: string[]
): SceneConnection[] {
  if (selectedTagIds.length === 0) return connections;
  
  return connections.filter(conn => 
    conn.sharedTags.some(tagId => selectedTagIds.includes(tagId))
  );
}

/**
 * Get the primary tag for a scene (first tag, or null if untagged)
 */
export function getPrimaryTag(scene: Scene): string | null {
  return scene.tags.length > 0 ? scene.tags[0] : null;
}

/**
 * Calculate edge color based on shared tags
 */
export function getConnectionColor(sharedTagIds: string[], tagColors: Map<string, string>): string {
  if (sharedTagIds.length === 0) return '#9ca3af';
  
  // Use first shared tag's color
  const firstTagColor = tagColors.get(sharedTagIds[0]);
  return firstTagColor || '#9ca3af';
}

/**
 * Calculate edge stroke width based on connection strength
 */
export function getConnectionWidth(strength: number): number {
  // Base width of 1.5, up to 4 for very strong connections
  return Math.min(1.5 + (strength - 1) * 0.8, 4);
}

