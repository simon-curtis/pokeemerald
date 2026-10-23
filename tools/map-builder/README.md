# Pokémon map editor

Control the editor directly from an external MCP client. The embedded chat is optional.

## Direct MCP connection

Start the editor with `bun run dev` in this directory and open `http://localhost:3000`. The server uses a fixed port so it cannot silently connect to another editor on a different port.

From the repository root, register the stdio MCP server with Codex:

```bash
codex mcp add map-builder -- bun run "$PWD/tools/map-builder/src/mcp/server.ts"
```

For other MCP clients, use `bun` as the command and `run` plus the absolute path to `src/mcp/server.ts` as arguments. No separate agent or model runs inside this server. The MCP process resolves the project from its own location, so the caller's working directory does not matter.

The server exposes the existing map, tileset, event, script, and new-game tools, plus:

- `get_editor_state`: connected browser IDs, current map, tools, panels, overlays, zoom, selection, script editor, build state, and recent build output.
- `navigate_to_map`: switches the live browser to a map and waits for acknowledgement.
- `control_editor`: controls tools, panels, selection, overlays, camera, scripts, and build/run/stop. Builds wait for completion and report failure.
- `speak_text` / `stop_speech`: browser speech controls.

Call `get_editor_state` first. With one browser connected, commands target it automatically. With multiple browsers connected, pass a `clientId` from that tool to select one; commands never guess which browser to change. IDs change when a browser reconnects. Live UI commands require an open editor and return errors on disconnect or timeout. File inspection and editing also work with the browser closed. Changes in the browser and external MCP clients are re-read on each MCP call.

The current session can also use the protocol client directly while its host reloads the MCP tool catalog:

```bash
bun run mcp:call --list
bun run mcp:call get_editor_state
bun run mcp:call navigate_to_map '{"mapName":"LittlerootTown"}'
bun run mcp:call control_editor '{"action":"set_zoom","zoom":3}'
bun run mcp:call control_editor '{"action":"build_rom"}'
```

These commands run from `tools/map-builder`. Set `MAP_BUILDER_EDITOR_URL` on the MCP process to use a different editor URL. Configure your MCP client's tool timeout to at least 360 seconds for full ROM builds. The editor bridge checks project identity and rejects cross-origin browser requests.

Run bridge and startup tests with:

```bash
bun test src/lib/editor-bridge-plugin.test.ts src/server/new-game-config.test.ts
```

# Getting Started

This app uses Bun and Vite+. To install dependencies and start the editor:

```bash
bun install
bun run dev
```

# Building For Production

To build this application for production:

```bash
bun run build
```

## Checks

Run Vite+ linting and the `tsrs` type check with:

```bash
bun run check
```

The TypeScript type check uses [tsrs](https://github.com/oxc-project/tsrs):

```bash
bun run typecheck
```

No test suite is configured yet. Vite+ formatting is available through `bunx vp fmt`; the existing code has not been reformatted as part of this toolchain migration.

## Styling

This project uses Tailwind CSS for styling.

# TanStack Chat Application

An example chat application built with TanStack Start, TanStack Store, and Codex.

## Codex setup

Install and authenticate Codex CLI, and make sure `codex` and `bun` are on `PATH`. Map chat uses GPT-6 Luna with low reasoning, the Fast service tier, and the local map-builder MCP server.

## Agent controls

The local MCP server exposes map inspection and navigation, editor UI controls, map creation/removal/resizing, tile painting, event editing, script editing, browser speech synthesis, and ROM build/run controls. The chat sends the current editor state to Codex so it can act on the visible map and panel state.

Useful tool workflows:

- Use `list_maps` and `navigate_to_map` to move between maps.
- Use `list_map_groups` before `create_map`; use `list_tilesets` and `get_tileset_info` before painting.
- Use `paint_metatiles` for tile IDs, collision, and elevation. It validates the full batch before writing.
- Use `list_events` before selecting, moving, editing, or deleting an event.
- Use `control_editor` for tools, panels, overlays, zoom, selection, camera, theme, scripts, and build/run controls.
- Use `speak_text` and `stop_speech` for browser speech synthesis.

### New-game opening controls

- `get_new_game_config` reads the active configuration and identifies the standard intro maps/scripts.
- `list_game_constants` searches flags, variables, respawns, and object graphics by substring. For example, `{"kind":"objectGraphics","query":"BOX"}` finds `OBJ_EVENT_GFX_MOVING_BOX`, which can be used with `place_event`.
- `set_new_game_config` replaces the configuration. Custom mode sets the spawn map, coordinates, facing, respawn, and initial flags/variables, and skips the engine's truck animation. Map scripts still run; inspect them with `get_scripts` before choosing intro state.

Example tool arguments for a custom start (this only configures startup; it does not place a box or write a story):

```json
{
  "config": {
    "mode": "custom",
    "mapName": "LittlerootTown",
    "x": 14,
    "y": 9,
    "facing": "south",
    "respawn": "HEAL_LOCATION_LITTLEROOT_TOWN_BRENDANS_HOUSE_2F",
    "flags": [
      { "flag": "FLAG_HIDE_LITTLEROOT_TOWN_BRENDANS_HOUSE_TRUCK", "set": true },
      { "flag": "FLAG_HIDE_LITTLEROOT_TOWN_MAYS_HOUSE_TRUCK", "set": true }
    ],
    "variables": [
      { "variable": "VAR_LITTLEROOT_INTRO_STATE", "value": 7 }
    ]
  }
}
```

Coordinates must be inside the layout and fit the engine's signed 8-bit warp coordinates (0–127). Choose a walkable, unoccupied tile. Temporary variables/flags are rejected because map loading clears them. Respawn defaults to Brendan's bedroom; select the appropriate location explicitly when changing the opening. Flags and variables apply after normal new-game initialization and before map scripts. These settings do not automatically advance other story progression, grant a starter, or change the title-screen professor introduction.

The default project uses vanilla engine sources. Requesting a custom opening installs startup hooks in `src/new_game.c` and `src/overworld.c` and saves configuration in `include/new_game_config.h`. To restore the standard truck opening and remove those hooks and the configuration header, call `set_new_game_config` with `{"config":{"mode":"default"}}`. Unrecognized engine edits cause the tool to stop before writing. After any startup change, use `control_editor` with `action: "build_rom"`, then `action: "run_game"`, and select **NEW GAME**. Existing saves retain their previous location and story state.

Run startup configuration validation tests with `bun test src/server/new-game-config.test.ts`.

## ✨ Features

### AI Capabilities

- 🤖 Powered by Codex with GPT-6 Luna (low reasoning, Fast tier)
- 📝 Rich markdown formatting with syntax highlighting
- 🎯 Customizable system prompts for tailored AI behavior
- 🔄 Real-time message updates and streaming responses

### User Experience

- 🎨 Modern UI with Tailwind CSS and Lucide icons
- 🔍 Conversation management and history
- 🔐 Codex CLI authentication
- 📋 Markdown rendering with code highlighting

### Technical Features

- 📦 Centralized state management with TanStack Store
- 🔌 Extensible architecture for multiple AI providers
- 🛠️ TypeScript for type safety

## Architecture

### Tech Stack

- **Frontend Framework**: TanStack Start
- **Routing**: TanStack Router
- **State Management**: TanStack Store
- **Styling**: Tailwind CSS
- **AI Integration**: Codex CLI with the local map-builder MCP server

## Shadcn

Add components using the latest version of [Shadcn](https://ui.shadcn.com/).

```bash
pnpm dlx shadcn@latest add button
```

## Routing

This project uses [TanStack Router](https://tanstack.com/router) with file-based routing. Routes are managed as files in `src/routes`.

### Adding A Route

To add a new route to your application just add a new file in the `./src/routes` directory.

TanStack will automatically generate the content of the route file for you.

Now that you have two routes you can use a `Link` component to navigate between them.

### Adding Links

To use SPA (Single Page Application) navigation you will need to import the `Link` component from `@tanstack/react-router`.

```tsx
import { Link } from '@tanstack/react-router'
```

Then anywhere in your JSX you can use it like so:

```tsx
<Link to="/about">About</Link>
```

This will create a link that will navigate to the `/about` route.

More information on the `Link` component can be found in the [Link documentation](https://tanstack.com/router/v1/docs/framework/react/api/router/linkComponent).

### Using A Layout

In the File Based Routing setup the layout is located in `src/routes/__root.tsx`. Anything you add to the root route will appear in all the routes. The route content will appear in the JSX where you render `{children}` in the `shellComponent`.

Here is an example layout that includes a header:

```tsx
import { HeadContent, Scripts, createRootRoute } from '@tanstack/react-router'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'My App' },
    ],
  }),
  shellComponent: ({ children }) => (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        <header>
          <nav>
            <Link to="/">Home</Link>
            <Link to="/about">About</Link>
          </nav>
        </header>
        {children}
        <Scripts />
      </body>
    </html>
  ),
})
```

More information on layouts can be found in the [Layouts documentation](https://tanstack.com/router/latest/docs/framework/react/guide/routing-concepts#layouts).

## Server Functions

TanStack Start provides server functions that allow you to write server-side code that seamlessly integrates with your client components.

```tsx
import { createServerFn } from '@tanstack/react-start'

const getServerTime = createServerFn({
  method: 'GET',
}).handler(async () => {
  return new Date().toISOString()
})

// Use in a component
function MyComponent() {
  const [time, setTime] = useState('')

  useEffect(() => {
    getServerTime().then(setTime)
  }, [])

  return <div>Server time: {time}</div>
}
```

## API Routes

You can create API routes by using the `server` property in your route definitions:

```tsx
import { createFileRoute } from '@tanstack/react-router'
import { json } from '@tanstack/react-start'

export const Route = createFileRoute('/api/hello')({
  server: {
    handlers: {
      GET: () => json({ message: 'Hello, World!' }),
    },
  },
})
```

## Data Fetching

There are multiple ways to fetch data in your application. You can use TanStack Query to fetch data from a server. But you can also use the `loader` functionality built into TanStack Router to load the data for a route before it's rendered.

For example:

```tsx
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/people')({
  loader: async () => {
    const response = await fetch('https://swapi.dev/api/people')
    return response.json()
  },
  component: PeopleComponent,
})

function PeopleComponent() {
  const data = Route.useLoaderData()
  return (
    <ul>
      {data.results.map((person) => (
        <li key={person.name}>{person.name}</li>
      ))}
    </ul>
  )
}
```

Loaders simplify your data fetching logic dramatically. Check out more information in the [Loader documentation](https://tanstack.com/router/latest/docs/framework/react/guide/data-loading#loader-parameters).

# Demo files

Files prefixed with `demo` can be safely deleted. They are there to provide a starting point for you to play around with the features you've installed.

# Learn More

You can learn more about all of the offerings from TanStack in the [TanStack documentation](https://tanstack.com).

For TanStack Start specific documentation, visit [TanStack Start](https://tanstack.com/start).
