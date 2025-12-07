# BookPlotter

A beautiful desktop application for planning novels, built with Electron, React, and TypeScript.

## Features

### Planner View
- **Hierarchical Structure**: Organize your novel into Acts, Chapters, and Scenes
- **Scene Editor**: Based on Jim Butcher's Scene & Sequel framework
  - POV Character selection
  - Goal, Conflict, and Setback (Scene Question/Answer)
  - Four setback types: Yes, Yes But, No, No And Furthermore
- **Sequel Editor**: Track emotional reactions, logic/reason, anticipation, and choices
- **Drag & Drop**: Reorder acts, chapters, and scenes

### Character View
- Create and manage characters
- Track roles (protagonist, antagonist, supporting, minor)
- Add descriptions, goals, backstory, and notes
- Color-code characters for easy identification

### Tags/Plot Lines
- Create tags to track different plot threads
- Assign tags to scenes
- Color-coded visualization

### Timeline View
- See all scenes in chronological order
- Filter by tags/plot lines
- Visualize which plot threads are active where
- Click scenes to jump to the Planner editor

### Mind Map View
- Visual tree representation of your novel structure
- Interactive draggable nodes
- Zoom and pan controls
- Click scenes to edit in Planner

## Tech Stack

- **Electron** - Cross-platform desktop app
- **React 19** - UI framework
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Zustand** - State management
- **@xyflow/react** - Mind map visualization

## Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn

### Installation

```bash
# Install dependencies
npm install

# Run development server (web only)
npm run dev

# Run with Electron (full desktop app)
npm run dev:electron

# Build for production
npm run build
npm run build:electron
npm run electron
```

### Project Structure

```
src/
├── main/              # Electron main process
│   ├── main.ts        # Entry point, window management
│   └── preload.ts     # IPC bridge for renderer
├── renderer/          # React frontend
│   ├── components/    # UI components
│   │   ├── PlannerView/
│   │   ├── CharacterView/
│   │   ├── TimelineView/
│   │   └── MindMapView/
│   ├── stores/        # Zustand state
│   └── types/         # TypeScript definitions
└── shared/            # Shared types
    └── types.ts       # Data models
```

## Data Model

Projects are saved as `.novel` JSON files:

- **Project**: Contains acts, characters, and tags
- **Act**: Contains chapters
- **Chapter**: Contains scenes
- **Scene**: Goal, conflict, setback, POV character, tags, optional sequel
- **Sequel**: Emotional reaction, review/logic, anticipation, choice

## Keyboard Shortcuts

- `Ctrl/Cmd + S` - Save project
- `Ctrl/Cmd + O` - Open project
- `Ctrl/Cmd + N` - New project

## Exporting

Projects can be saved as:
- `.novel` files (JSON format)
- Standard JSON files

## Development

```bash
# Start dev server
npm run dev

# The app runs at http://localhost:5173
```

## Building

```bash
# Build for distribution
npm run dist
```

## License

ISC


