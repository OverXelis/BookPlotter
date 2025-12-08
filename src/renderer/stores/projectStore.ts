import { create } from 'zustand';
import { 
  Project, 
  Act, 
  Chapter, 
  Scene, 
  Sequel,
  Character, 
  Tag,
  Note,
  createEmptyProject,
  createEmptyAct,
  createEmptyChapter,
  createEmptyScene,
  createEmptySequel,
  createStandaloneSequel,
  createEmptyCharacter,
  createEmptyTag,
  createEmptyNote,
} from '@shared/types';

interface ProjectState {
  // Current project
  project: Project;
  filePath: string | null;
  isDirty: boolean;
  
  // Actions - Project
  setProject: (project: Project) => void;
  setFilePath: (path: string | null) => void;
  setDirty: (dirty: boolean) => void;
  newProject: (name?: string) => void;
  updateProjectInfo: (updates: Partial<Pick<Project, 'name' | 'author' | 'genre' | 'logline' | 'mindMapLayout'>>) => void;
  
  // Actions - Acts
  addAct: () => void;
  updateAct: (actId: string, updates: Partial<Act>) => void;
  deleteAct: (actId: string) => void;
  reorderActs: (actIds: string[]) => void;
  
  // Actions - Chapters
  addChapter: (actId: string) => void;
  updateChapter: (actId: string, chapterId: string, updates: Partial<Chapter>) => void;
  deleteChapter: (actId: string, chapterId: string) => void;
  reorderChapters: (actId: string, chapterIds: string[]) => void;
  moveChapter: (fromActId: string, toActId: string, chapterId: string) => void;
  
  // Actions - Scenes
  addScene: (actId: string, chapterId: string) => void;
  addStandaloneSequel: (actId: string, chapterId: string) => void;
  updateScene: (actId: string, chapterId: string, sceneId: string, updates: Partial<Scene>) => void;
  deleteScene: (actId: string, chapterId: string, sceneId: string) => void;
  reorderScenes: (actId: string, chapterId: string, sceneIds: string[]) => void;
  moveScene: (fromActId: string, fromChapterId: string, toActId: string, toChapterId: string, sceneId: string) => void;
  
  // Actions - Sequels
  addSequel: (actId: string, chapterId: string, sceneId: string) => void;
  updateSequel: (actId: string, chapterId: string, sceneId: string, updates: Partial<Sequel>) => void;
  removeSequel: (actId: string, chapterId: string, sceneId: string) => void;
  
  // Actions - Characters
  addCharacter: () => void;
  updateCharacter: (characterId: string, updates: Partial<Character>) => void;
  deleteCharacter: (characterId: string) => void;
  
  // Actions - Tags
  addTag: () => void;
  updateTag: (tagId: string, updates: Partial<Tag>) => void;
  deleteTag: (tagId: string) => void;
  
  // Actions - Notes
  addNote: () => Note;
  updateNote: (noteId: string, updates: Partial<Note>) => void;
  deleteNote: (noteId: string) => void;
  
  // Helpers
  getAct: (actId: string) => Act | undefined;
  getChapter: (actId: string, chapterId: string) => Chapter | undefined;
  getScene: (actId: string, chapterId: string, sceneId: string) => Scene | undefined;
  getCharacter: (characterId: string) => Character | undefined;
  getTag: (tagId: string) => Tag | undefined;
  getAllScenes: () => { scene: Scene; actId: string; chapterId: string; actName: string; chapterName: string }[];
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  project: createEmptyProject(),
  filePath: null,
  isDirty: false,
  
  // Project actions
  setProject: (project) => set({ project, isDirty: false }),
  setFilePath: (filePath) => set({ filePath }),
  setDirty: (isDirty) => set({ isDirty }),
  
  newProject: (name) => set({
    project: createEmptyProject(name),
    filePath: null,
    isDirty: false,
  }),
  
  updateProjectInfo: (updates) => set((state) => ({
    project: {
      ...state.project,
      ...updates,
      updatedAt: new Date().toISOString(),
    },
    isDirty: true,
  })),
  
  // Act actions
  addAct: () => set((state) => {
    const newAct = createEmptyAct(state.project.acts.length + 1);
    return {
      project: {
        ...state.project,
        acts: [...state.project.acts, newAct],
        updatedAt: new Date().toISOString(),
      },
      isDirty: true,
    };
  }),
  
  updateAct: (actId, updates) => set((state) => ({
    project: {
      ...state.project,
      acts: state.project.acts.map((act) =>
        act.id === actId ? { ...act, ...updates } : act
      ),
      updatedAt: new Date().toISOString(),
    },
    isDirty: true,
  })),
  
  deleteAct: (actId) => set((state) => ({
    project: {
      ...state.project,
      acts: state.project.acts.filter((act) => act.id !== actId),
      updatedAt: new Date().toISOString(),
    },
    isDirty: true,
  })),
  
  reorderActs: (actIds) => set((state) => {
    const actMap = new Map(state.project.acts.map((a) => [a.id, a]));
    const reorderedActs = actIds
      .map((id, index) => {
        const act = actMap.get(id);
        return act ? { ...act, order: index + 1 } : null;
      })
      .filter((a): a is Act => a !== null);
    
    return {
      project: {
        ...state.project,
        acts: reorderedActs,
        updatedAt: new Date().toISOString(),
      },
      isDirty: true,
    };
  }),
  
  // Chapter actions
  addChapter: (actId) => set((state) => ({
    project: {
      ...state.project,
      acts: state.project.acts.map((act) => {
        if (act.id !== actId) return act;
        const newChapter = createEmptyChapter(act.chapters.length + 1);
        return {
          ...act,
          chapters: [...act.chapters, newChapter],
        };
      }),
      updatedAt: new Date().toISOString(),
    },
    isDirty: true,
  })),
  
  updateChapter: (actId, chapterId, updates) => set((state) => ({
    project: {
      ...state.project,
      acts: state.project.acts.map((act) => {
        if (act.id !== actId) return act;
        return {
          ...act,
          chapters: act.chapters.map((ch) =>
            ch.id === chapterId ? { ...ch, ...updates } : ch
          ),
        };
      }),
      updatedAt: new Date().toISOString(),
    },
    isDirty: true,
  })),
  
  deleteChapter: (actId, chapterId) => set((state) => ({
    project: {
      ...state.project,
      acts: state.project.acts.map((act) => {
        if (act.id !== actId) return act;
        return {
          ...act,
          chapters: act.chapters.filter((ch) => ch.id !== chapterId),
        };
      }),
      updatedAt: new Date().toISOString(),
    },
    isDirty: true,
  })),
  
  reorderChapters: (actId, chapterIds) => set((state) => ({
    project: {
      ...state.project,
      acts: state.project.acts.map((act) => {
        if (act.id !== actId) return act;
        const chapterMap = new Map(act.chapters.map((c) => [c.id, c]));
        const reorderedChapters = chapterIds
          .map((id, index) => {
            const ch = chapterMap.get(id);
            return ch ? { ...ch, order: index + 1 } : null;
          })
          .filter((c): c is Chapter => c !== null);
        return { ...act, chapters: reorderedChapters };
      }),
      updatedAt: new Date().toISOString(),
    },
    isDirty: true,
  })),
  
  moveChapter: (fromActId, toActId, chapterId) => set((state) => {
    let movedChapter: Chapter | null = null;
    
    const newActs = state.project.acts.map((act) => {
      if (act.id === fromActId) {
        movedChapter = act.chapters.find((c) => c.id === chapterId) || null;
        return {
          ...act,
          chapters: act.chapters.filter((c) => c.id !== chapterId),
        };
      }
      if (act.id === toActId && movedChapter) {
        return {
          ...act,
          chapters: [...act.chapters, { ...movedChapter, order: act.chapters.length + 1 }],
        };
      }
      return act;
    });
    
    return {
      project: {
        ...state.project,
        acts: newActs,
        updatedAt: new Date().toISOString(),
      },
      isDirty: true,
    };
  }),
  
  // Scene actions
  addScene: (actId, chapterId) => set((state) => ({
    project: {
      ...state.project,
      acts: state.project.acts.map((act) => {
        if (act.id !== actId) return act;
        return {
          ...act,
          chapters: act.chapters.map((ch) => {
            if (ch.id !== chapterId) return ch;
            const newScene = createEmptyScene(ch.scenes.length + 1);
            return {
              ...ch,
              scenes: [...ch.scenes, newScene],
            };
          }),
        };
      }),
      updatedAt: new Date().toISOString(),
    },
    isDirty: true,
  })),
  
  addStandaloneSequel: (actId, chapterId) => set((state) => ({
    project: {
      ...state.project,
      acts: state.project.acts.map((act) => {
        if (act.id !== actId) return act;
        return {
          ...act,
          chapters: act.chapters.map((ch) => {
            if (ch.id !== chapterId) return ch;
            const newSequel = createStandaloneSequel(ch.scenes.length + 1);
            return {
              ...ch,
              scenes: [...ch.scenes, newSequel],
            };
          }),
        };
      }),
      updatedAt: new Date().toISOString(),
    },
    isDirty: true,
  })),
  
  updateScene: (actId, chapterId, sceneId, updates) => set((state) => ({
    project: {
      ...state.project,
      acts: state.project.acts.map((act) => {
        if (act.id !== actId) return act;
        return {
          ...act,
          chapters: act.chapters.map((ch) => {
            if (ch.id !== chapterId) return ch;
            return {
              ...ch,
              scenes: ch.scenes.map((sc) =>
                sc.id === sceneId ? { ...sc, ...updates } : sc
              ),
            };
          }),
        };
      }),
      updatedAt: new Date().toISOString(),
    },
    isDirty: true,
  })),
  
  deleteScene: (actId, chapterId, sceneId) => set((state) => ({
    project: {
      ...state.project,
      acts: state.project.acts.map((act) => {
        if (act.id !== actId) return act;
        return {
          ...act,
          chapters: act.chapters.map((ch) => {
            if (ch.id !== chapterId) return ch;
            return {
              ...ch,
              scenes: ch.scenes.filter((sc) => sc.id !== sceneId),
            };
          }),
        };
      }),
      updatedAt: new Date().toISOString(),
    },
    isDirty: true,
  })),
  
  reorderScenes: (actId, chapterId, sceneIds) => set((state) => ({
    project: {
      ...state.project,
      acts: state.project.acts.map((act) => {
        if (act.id !== actId) return act;
        return {
          ...act,
          chapters: act.chapters.map((ch) => {
            if (ch.id !== chapterId) return ch;
            const sceneMap = new Map(ch.scenes.map((s) => [s.id, s]));
            const reorderedScenes = sceneIds
              .map((id, index) => {
                const sc = sceneMap.get(id);
                return sc ? { ...sc, order: index + 1 } : null;
              })
              .filter((s): s is Scene => s !== null);
            return { ...ch, scenes: reorderedScenes };
          }),
        };
      }),
      updatedAt: new Date().toISOString(),
    },
    isDirty: true,
  })),
  
  moveScene: (fromActId, fromChapterId, toActId, toChapterId, sceneId) => set((state) => {
    let movedScene: Scene | null = null;
    
    const newActs = state.project.acts.map((act) => {
      return {
        ...act,
        chapters: act.chapters.map((ch) => {
          if (act.id === fromActId && ch.id === fromChapterId) {
            movedScene = ch.scenes.find((s) => s.id === sceneId) || null;
            return {
              ...ch,
              scenes: ch.scenes.filter((s) => s.id !== sceneId),
            };
          }
          if (act.id === toActId && ch.id === toChapterId && movedScene) {
            return {
              ...ch,
              scenes: [...ch.scenes, { ...movedScene, order: ch.scenes.length + 1 }],
            };
          }
          return ch;
        }),
      };
    });
    
    return {
      project: {
        ...state.project,
        acts: newActs,
        updatedAt: new Date().toISOString(),
      },
      isDirty: true,
    };
  }),
  
  // Sequel actions
  addSequel: (actId, chapterId, sceneId) => set((state) => ({
    project: {
      ...state.project,
      acts: state.project.acts.map((act) => {
        if (act.id !== actId) return act;
        return {
          ...act,
          chapters: act.chapters.map((ch) => {
            if (ch.id !== chapterId) return ch;
            return {
              ...ch,
              scenes: ch.scenes.map((sc) =>
                sc.id === sceneId ? { ...sc, sequel: createEmptySequel() } : sc
              ),
            };
          }),
        };
      }),
      updatedAt: new Date().toISOString(),
    },
    isDirty: true,
  })),
  
  updateSequel: (actId, chapterId, sceneId, updates) => set((state) => ({
    project: {
      ...state.project,
      acts: state.project.acts.map((act) => {
        if (act.id !== actId) return act;
        return {
          ...act,
          chapters: act.chapters.map((ch) => {
            if (ch.id !== chapterId) return ch;
            return {
              ...ch,
              scenes: ch.scenes.map((sc) =>
                sc.id === sceneId && sc.sequel
                  ? { ...sc, sequel: { ...sc.sequel, ...updates } }
                  : sc
              ),
            };
          }),
        };
      }),
      updatedAt: new Date().toISOString(),
    },
    isDirty: true,
  })),
  
  removeSequel: (actId, chapterId, sceneId) => set((state) => ({
    project: {
      ...state.project,
      acts: state.project.acts.map((act) => {
        if (act.id !== actId) return act;
        return {
          ...act,
          chapters: act.chapters.map((ch) => {
            if (ch.id !== chapterId) return ch;
            return {
              ...ch,
              scenes: ch.scenes.map((sc) =>
                sc.id === sceneId ? { ...sc, sequel: null } : sc
              ),
            };
          }),
        };
      }),
      updatedAt: new Date().toISOString(),
    },
    isDirty: true,
  })),
  
  // Character actions
  addCharacter: () => set((state) => ({
    project: {
      ...state.project,
      characters: [...state.project.characters, createEmptyCharacter()],
      updatedAt: new Date().toISOString(),
    },
    isDirty: true,
  })),
  
  updateCharacter: (characterId, updates) => set((state) => ({
    project: {
      ...state.project,
      characters: state.project.characters.map((c) =>
        c.id === characterId ? { ...c, ...updates } : c
      ),
      updatedAt: new Date().toISOString(),
    },
    isDirty: true,
  })),
  
  deleteCharacter: (characterId) => set((state) => ({
    project: {
      ...state.project,
      characters: state.project.characters.filter((c) => c.id !== characterId),
      updatedAt: new Date().toISOString(),
    },
    isDirty: true,
  })),
  
  // Tag actions
  addTag: () => set((state) => ({
    project: {
      ...state.project,
      tags: [...state.project.tags, createEmptyTag()],
      updatedAt: new Date().toISOString(),
    },
    isDirty: true,
  })),
  
  updateTag: (tagId, updates) => set((state) => ({
    project: {
      ...state.project,
      tags: state.project.tags.map((t) =>
        t.id === tagId ? { ...t, ...updates } : t
      ),
      updatedAt: new Date().toISOString(),
    },
    isDirty: true,
  })),
  
  deleteTag: (tagId) => set((state) => ({
    project: {
      ...state.project,
      tags: state.project.tags.filter((t) => t.id !== tagId),
      updatedAt: new Date().toISOString(),
    },
    isDirty: true,
  })),
  
  // Note actions
  addNote: () => {
    const newNote = createEmptyNote();
    set((state) => ({
      project: {
        ...state.project,
        notes: [newNote, ...state.project.notes],
        updatedAt: new Date().toISOString(),
      },
      isDirty: true,
    }));
    return newNote;
  },
  
  updateNote: (noteId, updates) => set((state) => {
    const now = new Date().toISOString();
    return {
      project: {
        ...state.project,
        notes: state.project.notes.map((n) =>
          n.id === noteId ? { ...n, ...updates, lastModified: now } : n
        ),
        updatedAt: now,
      },
      isDirty: true,
    };
  }),
  
  deleteNote: (noteId) => set((state) => ({
    project: {
      ...state.project,
      notes: state.project.notes.filter((n) => n.id !== noteId),
      updatedAt: new Date().toISOString(),
    },
    isDirty: true,
  })),
  
  // Helper functions
  getAct: (actId) => get().project.acts.find((a) => a.id === actId),
  
  getChapter: (actId, chapterId) => {
    const act = get().project.acts.find((a) => a.id === actId);
    return act?.chapters.find((c) => c.id === chapterId);
  },
  
  getScene: (actId, chapterId, sceneId) => {
    const act = get().project.acts.find((a) => a.id === actId);
    const chapter = act?.chapters.find((c) => c.id === chapterId);
    return chapter?.scenes.find((s) => s.id === sceneId);
  },
  
  getCharacter: (characterId) => get().project.characters.find((c) => c.id === characterId),
  
  getTag: (tagId) => get().project.tags.find((t) => t.id === tagId),
  
  getAllScenes: () => {
    const scenes: { scene: Scene; actId: string; chapterId: string; actName: string; chapterName: string }[] = [];
    get().project.acts.forEach((act) => {
      act.chapters.forEach((chapter) => {
        chapter.scenes.forEach((scene) => {
          scenes.push({
            scene,
            actId: act.id,
            chapterId: chapter.id,
            actName: act.name,
            chapterName: chapter.name,
          });
        });
      });
    });
    return scenes;
  },
}));

