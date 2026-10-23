import {
  rightPanelAtom,
  rightPanelWidthAtom,
  mapListOpenAtom,
  entitiesOpenAtom,
  leftPanelWidthAtom,
  setLeftPanelWidthAtom,
  setRightPanelWidthAtom,
  selectedObjectAtom,
  activeToolAtom,
  setActiveToolAtom,
  setRightPanelAtom,
  setMapListOpenAtom,
  setEntitiesOpenAtom,
  overlaysAtom,
  scaleAtom,
  tilemapScaleAtom,
  tilemapFilterAtom,
  selectedMetatileAtom,
  setSelectedMetatileAtom,
  selectionAtom,
  resizeModeAtom,
  openScriptEditorAtom,
  closeScriptEditorAtom,
  scriptEditorOpenAtom,
  scriptMapNameAtom,
  scriptLabelAtom,
  scriptNodesOpenAtom,
} from '#/atoms/viewer'
import type { OverlayState } from '#/lib/types'
import { themeAtom } from '#/atoms/theme'
import { buildAtom, runAtom, stopAtom, runStateAtom, buildLogAtom } from '#/atoms/build'
import { cameraCommandSignal } from '#/lib/canvas-signals'
import { appStore } from '#/atoms/store'
import type { EditorCommand } from './editor-protocol'
export async function applyEditorControl(control: Extract<EditorCommand, { type: 'editor_control' }>, activeMapName: string) {
  switch (control.action) {
    case 'set_tool':
      appStore.set(setActiveToolAtom, control.tool as 'select' | 'object' | 'pan' | 'paint')
      break
    case 'set_panel':
      appStore.set(setRightPanelAtom, control.panel === 'none' ? null : control.panel as 'tilemap' | 'build' | 'properties' | 'ai' | 'script-properties')
      break
    case 'set_left_panel':
      if (control.panel === 'maps') appStore.set(setMapListOpenAtom, control.open === true)
      if (control.panel === 'entities') appStore.set(setEntitiesOpenAtom, control.open === true)
      if (control.panel === 'script-nodes') appStore.set(scriptNodesOpenAtom, control.open === true)
      break
    case 'set_overlay': {
      const overlays = appStore.get(overlaysAtom)
      appStore.set(overlaysAtom, { ...overlays, [control.overlay as keyof OverlayState]: control.visible === true })
      break
    }
    case 'set_zoom':
      appStore.set(scaleAtom, Math.max(1, Math.min(4, Number(control.zoom))))
      break
    case 'set_tilemap_zoom':
      appStore.set(tilemapScaleAtom, Math.max(2, Math.min(4, Number(control.tilemapZoom))))
      appStore.set(setRightPanelAtom, 'tilemap')
      break
    case 'set_panel_width':
      if (control.side === 'left') appStore.set(setLeftPanelWidthAtom, Number(control.panelWidth))
      if (control.side === 'right') appStore.set(setRightPanelWidthAtom, Number(control.panelWidth))
      break
    case 'set_tilemap_filter':
      appStore.set(tilemapFilterAtom, control.filter as 'all' | 'primary' | 'secondary' | 'used')
      appStore.set(setRightPanelAtom, 'tilemap')
      break
    case 'select_event':
      appStore.set(selectedObjectAtom, {
        eventArray: String(control.eventArray),
        eventIndex: Number(control.eventIndex),
      })
      appStore.set(selectionAtom, null)
      appStore.set(setRightPanelAtom, 'properties')
      break
    case 'select_cells':
      appStore.set(selectedObjectAtom, null)
      appStore.set(selectionAtom, {
        x1: Number(control.x1), y1: Number(control.y1),
        x2: Number(control.x2), y2: Number(control.y2),
      })
      break
    case 'clear_selection':
      appStore.set(selectionAtom, null)
      appStore.set(selectedObjectAtom, null)
      appStore.set(setSelectedMetatileAtom, null)
      break
    case 'select_metatile':
      appStore.set(setSelectedMetatileAtom, Number(control.metatileId))
      appStore.set(setRightPanelAtom, 'tilemap')
      break
    case 'set_resize_mode':
      appStore.set(resizeModeAtom, control.enabled === true)
      break
    case 'set_theme':
      appStore.set(themeAtom, control.theme as 'dark' | 'light')
      break
    case 'open_script_editor':
      appStore.set(openScriptEditorAtom, activeMapName, String(control.label))
      break
    case 'close_script_editor':
      appStore.set(closeScriptEditorAtom)
      break
    case 'center_on':
    case 'pan_canvas':
      cameraCommandSignal.set({
        mapName: activeMapName,
        mode: control.action === 'center_on' ? 'center' : 'pan',
        x: Number(control.x),
        y: Number(control.y),
      })
      break
    case 'build_rom':
      if (appStore.get(runStateAtom) !== 'idle') throw new Error('The editor is busy; stop the emulator or wait for the build.')
      await appStore.set(buildAtom)
      appStore.set(setRightPanelAtom, 'build')
      if (!appStore.get(buildLogAtom)[0]?.ok) throw new Error(appStore.get(buildLogAtom)[0]?.stderr || 'ROM build failed. Inspect get_editor_state for the build log.')
      break
    case 'run_game':
      if (appStore.get(runStateAtom) !== 'idle') throw new Error('The editor is busy; stop the emulator or wait for the build.')
      await appStore.set(runAtom)
      appStore.set(setRightPanelAtom, 'build')
      if (appStore.get(runStateAtom) !== 'running') throw new Error(appStore.get(buildLogAtom)[0]?.stderr || 'Could not launch the game.')
      break
    case 'stop_game':
      await appStore.set(stopAtom)
      break
  }
}


export function readEditorState(mapName: string) {
  const build = appStore.get(buildLogAtom)[0]
  return {
      mapName,
      activeTool: appStore.get(activeToolAtom),
      runState: appStore.get(runStateAtom),
      lastBuild: build ? { ...build, stdout: build.stdout.slice(-8000), stderr: build.stderr.slice(-8000) } : null,
      rightPanel: appStore.get(rightPanelAtom),
      panelWidths: {
        left: appStore.get(leftPanelWidthAtom),
        right: appStore.get(rightPanelWidthAtom),
      },
      leftPanels: {
        maps: appStore.get(mapListOpenAtom),
        entities: appStore.get(entitiesOpenAtom),
        scriptNodes: appStore.get(scriptNodesOpenAtom),
      },
      overlays: appStore.get(overlaysAtom),
      mapZoom: appStore.get(scaleAtom),
      tilemapZoom: appStore.get(tilemapScaleAtom),
      tilemapFilter: appStore.get(tilemapFilterAtom),
      selectedMetatile: appStore.get(selectedMetatileAtom),
      selectedObject: appStore.get(selectedObjectAtom),
      selection: appStore.get(selectionAtom),
      resizeMode: appStore.get(resizeModeAtom),
      theme: appStore.get(themeAtom),
      speech: typeof window !== 'undefined' && 'speechSynthesis' in window
        ? {
            available: true,
            voices: window.speechSynthesis.getVoices().map((voice) => ({
              name: voice.name,
              voiceURI: voice.voiceURI,
              lang: voice.lang,
              default: voice.default,
            })),
          }
        : { available: false, voices: [] },
      scriptEditor: {
        open: appStore.get(scriptEditorOpenAtom),
        mapName: appStore.get(scriptMapNameAtom),
        label: appStore.get(scriptLabelAtom),
      },
    }
}
