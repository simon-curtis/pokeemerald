import { useMemo, useRef, useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useAtomValue, useSetAtom } from 'jotai/react'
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
import { buildAtom, runAtom, stopAtom } from '#/atoms/build'
import { cameraCommandSignal } from '#/lib/canvas-signals'
import {
  messagesAtom,
  isStreamingAtom,
  errorAtom,
  attachedContextAtom,
  conversationsAtom,
  activeConversationIdAtom,
  addUserMessageAtom,
  startAssistantMessageAtom,
  appendAssistantChunkAtom,
  addToolCallAtom,
  setToolResultAtom,
  finishAssistantMessageAtom,
  setErrorAtom,
  clearChatAtom,
  removeContextAtom,
  clearContextAtom,
  attachContextAtom,
  newChatAtom,
  switchChatAtom,
  deleteChatAtom,
} from '#/atoms/chat'
import type { ChatMessage, ContentBlock } from '#/atoms/chat'
import { appStore } from '#/atoms/store'
import type { SSEEvent } from '#/lib/ai-chat-plugin'
import { metadataQueryOptions } from '#/lib/queries'
import ResizablePanel from './ResizablePanel'
import { HudButton } from '#/ui/components/HudButton'
import { IconSend, IconTrash, IconTool, IconLoader2, IconX, IconPlus, IconHistory, IconMessage } from '@tabler/icons-react'
import Markdown from 'react-markdown'

const TOOL_LABELS: Record<string, string> = {
  get_map_info: 'Inspecting map',
  list_events: 'Listing map events',
  list_maps: 'Listing maps',
  list_map_groups: 'Listing map groups',
  place_event: 'Placing event',
  edit_event: 'Editing event',
  move_event: 'Moving event',
  delete_event: 'Deleting event',
  get_scripts: 'Reading scripts',
  create_script: 'Building script',
  delete_script: 'Deleting script',
  edit_layout: 'Editing layout',
  paint_metatiles: 'Painting tiles',
  edit_map_properties: 'Editing map properties',
  list_tilesets: 'Listing tilesets',
  get_tileset_info: 'Inspecting tileset',
  list_story_docs: 'Listing story docs',
  get_story_doc: 'Reading story doc',
  navigate_to_map: 'Opening map',
  control_editor: 'Controlling editor',
  create_map: 'Creating map',
  remove_map: 'Removing map',
  resize_map: 'Resizing map',
  speak_text: 'Speaking',
  stop_speech: 'Stopping speech',
}

/** Strip MCP server prefix from tool names, e.g. mcp__map-builder__get_map_info → get_map_info */
function cleanToolName(name: string): string {
  const match = name.match(/^mcp__[^_]+__(.+)$/)
  return match ? match[1] : name
}

function toolLabel(name: string): string {
  const clean = cleanToolName(name)
  return TOOL_LABELS[clean] || clean
}

function applyEditorControl(control: Extract<SSEEvent, { type: 'editor_control' }>, activeMapName: string) {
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
      appStore.set(buildAtom)
      appStore.set(setRightPanelAtom, 'build')
      break
    case 'run_game':
      appStore.set(runAtom)
      appStore.set(setRightPanelAtom, 'build')
      break
    case 'stop_game':
      appStore.set(stopAtom)
      break
  }
}

export default function ChatPanel({ mapName }: { mapName: string }) {
  const navigate = useNavigate()
  const rightPanel = useAtomValue(rightPanelAtom)
  const rightPanelWidth = useAtomValue(rightPanelWidthAtom)
  const setRightPanelWidth = useSetAtom(setRightPanelWidthAtom)

  const messages = useAtomValue(messagesAtom)
  const isStreaming = useAtomValue(isStreamingAtom)
  const error = useAtomValue(errorAtom)
  const addUserMessage = useSetAtom(addUserMessageAtom)
  const startAssistantMessage = useSetAtom(startAssistantMessageAtom)
  const appendAssistantChunk = useSetAtom(appendAssistantChunkAtom)
  const addToolCall = useSetAtom(addToolCallAtom)
  const setToolResult = useSetAtom(setToolResultAtom)
  const finishAssistantMessage = useSetAtom(finishAssistantMessageAtom)
  const setError = useSetAtom(setErrorAtom)
  const clearChat = useSetAtom(clearChatAtom)
  const attachedContext = useAtomValue(attachedContextAtom)
  const removeContext = useSetAtom(removeContextAtom)
  const clearContext = useSetAtom(clearContextAtom)
  const conversations = useAtomValue(conversationsAtom)
  const activeConversationId = useAtomValue(activeConversationIdAtom)
  const newChat = useSetAtom(newChatAtom)
  const switchChat = useSetAtom(switchChatAtom)
  const deleteChat = useSetAtom(deleteChatAtom)

  const [showHistory, setShowHistory] = useState(false)

  const queryClient = useQueryClient()
  const [input, setInput] = useState('')
  const scrollRef = useRef<HTMLDivElement>(null)

  const selectedObject = useAtomValue(selectedObjectAtom)
  const attachContext = useSetAtom(attachContextAtom)
  const { data: metadata } = useQuery(metadataQueryOptions(mapName))

  /* Resolve selected object to a suggestion chip */
  const suggestion = useMemo(() => {
    if (!selectedObject || !metadata?.objects) return null
    const obj = metadata.objects.find(
      (o: any) => o.eventArray === selectedObject.eventArray && o.eventIndex === selectedObject.eventIndex,
    )
    if (!obj) return null
    const SKIP = new Set(['x', 'y'])
    const props = Object.entries(obj.rawData)
      .filter(([k]) => !SKIP.has(k))
      .map(([k, v]) => `${k}=${String(v)}`)
      .join(', ')
    const label = `${obj.kind} @ (${obj.x},${obj.y})`
    const detail = `${obj.eventArray}[${obj.eventIndex}] ${props}`
    /* Don't suggest if already attached */
    if (attachedContext.some((c) => c.label === label && c.detail === detail)) return null
    return { label, detail }
  }, [selectedObject, metadata, attachedContext])

  if (rightPanel !== 'ai') return null

  const scrollToBottom = () => {
    requestAnimationFrame(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight
      }
    })
  }

  const sendMessage = async () => {
    const text = input.trim()
    if (!text || isStreaming) return

    setInput('')

    /* Build the full user message with any attached context */
    const ctxLines = attachedContext.map((c) => `[Context: ${c.label} — ${c.detail}]`)
    const fullMessage = ctxLines.length > 0
      ? `${ctxLines.join('\n')}\n\n${text}`
      : text

    addUserMessage(text, attachedContext.length > 0 ? [...attachedContext] : undefined)
    startAssistantMessage()
    clearContext()
    scrollToBottom()

    /* Build history from current messages (before the one we just added) */
    const currentMessages = appStore.get(messagesAtom)
    const history = currentMessages
      .slice(0, -1)
      .filter((m) => m.content)
      .map((m) => ({ role: m.role, content: m.content }))

    const editorState = {
      mapName,
      activeTool: appStore.get(activeToolAtom),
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

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mapName, history, userMessage: fullMessage, editorState }),
      })

      if (!response.ok) {
        setError(`API error: ${response.status}`)
        return
      }

      const reader = response.body?.getReader()
      if (!reader) { setError('No response body'); return }

      const decoder = new TextDecoder()
      let sseBuffer = ''
      let didMutate = false
      let activeMapName = mapName

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        sseBuffer += decoder.decode(value, { stream: true })
        const lines = sseBuffer.split('\n')
        sseBuffer = lines.pop() || ''

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          let event: SSEEvent
          try { event = JSON.parse(line.slice(6)) } catch { continue }

          switch (event.type) {
            case 'text':
              appendAssistantChunk(event.text)
              scrollToBottom()
              break
            case 'tool_use':
              addToolCall({ name: cleanToolName(event.name), input: event.input })
              scrollToBottom()
              break
            case 'tool_result':
              setToolResult(cleanToolName(event.name), event.result)
              scrollToBottom()
              break
            case 'navigate':
              await navigate({ to: '/map/$name', params: { name: event.mapName } })
              activeMapName = event.mapName
              break
            case 'editor_control': {
              const targetMap = typeof event.mapName === 'string' ? event.mapName : activeMapName
              if (targetMap !== activeMapName) {
                await navigate({ to: '/map/$name', params: { name: targetMap } })
                activeMapName = targetMap
              }
              applyEditorControl(event, activeMapName)
              break
            }
            case 'speak': {
              if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
                setError('Browser speech synthesis is unavailable')
                break
              }
              window.speechSynthesis.cancel()
              const utterance = new SpeechSynthesisUtterance(event.text)
              if (event.lang) utterance.lang = event.lang
              if (event.rate !== undefined) utterance.rate = event.rate
              if (event.pitch !== undefined) utterance.pitch = event.pitch
              if (event.voice) {
                const voice = window.speechSynthesis.getVoices().find((candidate) => candidate.name === event.voice || candidate.voiceURI === event.voice)
                if (voice) utterance.voice = voice
              }
              window.speechSynthesis.speak(utterance)
              break
            }
            case 'stop_speech':
              if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel()
              break
            case 'error':
              setError(event.message)
              break
            case 'done':
              if ((event as any).didMutate) didMutate = true
              break
          }
        }
      }

      finishAssistantMessage()
      scrollToBottom()

      if (didMutate) {
        queryClient.invalidateQueries({ queryKey: ['maps'] })
        queryClient.invalidateQueries({ queryKey: ['metadata'] })
        queryClient.invalidateQueries({ queryKey: ['mapPng'] })
        queryClient.invalidateQueries({ queryKey: ['foregroundPng'] })
      }
    } catch (e: any) {
      setError(e.message || 'Network error')
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  return (
    <ResizablePanel
      side="right"
      width={rightPanelWidth}
      onWidthChange={setRightPanelWidth}
      minWidth={280}
      maxWidth={700}
      offset={44}
    >
      <div className="hud-panel-header">
        <span className="hud-panel-title">AI</span>
        <div className="flex-1" />
        <button
          onClick={() => { newChat(); setShowHistory(false) }}
          className="text-hud-muted hover:text-hud-fg cursor-pointer bg-transparent border-none p-0"
          title="New chat"
        >
          <IconPlus size={14} stroke={1.5} />
        </button>
        {conversations.length > 0 && (
          <button
            onClick={() => setShowHistory((v) => !v)}
            className={`${showHistory ? 'text-hud-active-fg' : 'text-hud-muted'} hover:text-hud-fg cursor-pointer bg-transparent border-none p-0`}
            title="Chat history"
          >
            <IconHistory size={14} stroke={1.5} />
          </button>
        )}
        {messages.length > 0 && (
          <button
            onClick={clearChat}
            className="text-hud-muted hover:text-hud-fg cursor-pointer bg-transparent border-none p-0"
            title="Delete chat"
          >
            <IconTrash size={14} stroke={1.5} />
          </button>
        )}
      </div>

      {/* History list */}
      {showHistory && (
        <div className="border-b border-hud-border overflow-y-auto max-h-60">
          {conversations.length === 0 && (
            <div className="px-3 py-3 text-xs text-hud-muted uppercase tracking-widest text-center">
              No conversations yet
            </div>
          )}
          {conversations.map((conv) => (
            <button
              key={conv.id}
              onClick={() => { switchChat(conv.id); setShowHistory(false) }}
              className={`w-full text-left px-3 py-2 text-xs border-none cursor-pointer flex items-center gap-2 group ${
                conv.id === activeConversationId
                  ? 'bg-hud-active text-hud-active-fg'
                  : 'bg-transparent text-hud-fg hover:bg-hud-surface'
              }`}
            >
              <IconMessage size={11} stroke={1.5} className="shrink-0 text-hud-muted" />
              <span className="flex-1 truncate normal-case tracking-normal">{conv.title}</span>
              <span className="text-hud-muted shrink-0 uppercase tracking-widest">
                {conv.messages.length}
              </span>
              <span
                onClick={(e) => { e.stopPropagation(); deleteChat(conv.id) }}
                className="shrink-0 text-hud-muted hover:text-red-400 opacity-0 group-hover:opacity-100"
                title="Delete"
              >
                <IconTrash size={11} stroke={1.5} />
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Messages */}
      <div ref={scrollRef} className="overflow-y-auto flex-1 font-mono">
        {messages.length === 0 && !error && (
          <div className="px-3 py-4 text-sm text-hud-muted uppercase tracking-widest text-center">
            Ask about this map
          </div>
        )}

        {messages.map((msg, i) => (
          <MessageBubble key={i} message={msg} />
        ))}

        {isStreaming && (
          <div className="px-3 py-4 flex items-center gap-1 text-hud-active-fg">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                className="inline-block w-1.5 h-1.5 bg-current animate-bounce"
                style={{ animationDelay: `${i * 150}ms` }}
              />
            ))}
          </div>
        )}

        {error && (
          <div className="px-3 py-2 text-sm text-red-400 border-b border-hud-border">
            {error}
          </div>
        )}
      </div>

      {/* Attached context chips */}
      {attachedContext.length > 0 && (
        <div className="border-t border-hud-border px-2 pt-2 pb-1 flex flex-wrap gap-1">
          {attachedContext.map((ctx, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 text-xs uppercase tracking-widest bg-hud-active text-hud-active-fg border border-hud-active-border"
              title={ctx.detail}
            >
              {ctx.label}
              <button
                onClick={() => removeContext(i)}
                className="text-hud-active-fg hover:text-hud-fg cursor-pointer bg-transparent border-none p-0"
              >
                <IconX size={10} stroke={2} />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Selected object suggestion */}
      {suggestion && (
        <div className={`${attachedContext.length === 0 ? 'border-t border-hud-border' : ''} px-2 pt-1.5 pb-0.5`}>
          <button
            onClick={() => attachContext(suggestion)}
            className="inline-flex items-center gap-1 px-1.5 py-0.5 text-xs uppercase tracking-widest bg-transparent text-hud-muted border border-hud-border opacity-70 hover:opacity-100 hover:text-hud-fg hover:border-hud-active-border cursor-pointer transition-opacity"
            title={`Add ${suggestion.label} to context`}
          >
            <IconPlus size={10} stroke={2} />
            {suggestion.label}
          </button>
        </div>
      )}

      {/* Input */}
      <div className={`${attachedContext.length === 0 && !suggestion ? 'border-t border-hud-border' : ''} px-2 py-2 flex items-center gap-1`}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Message..."
          disabled={isStreaming}
          className="flex-1 bg-transparent border border-hud-border px-2 py-1.5 text-sm text-hud-fg placeholder:text-hud-muted outline-none focus:border-hud-active-border"
        />
        <HudButton onClick={sendMessage} title="Send">
          <IconSend size={14} stroke={1.5} />
        </HudButton>
      </div>
    </ResizablePanel>
  )
}

function BlockRenderer({ block }: { block: ContentBlock }) {
  if (block.kind === 'text') {
    if (!block.text) return null
    return (
      <div className="px-3 pt-1 pb-2 text-sm leading-relaxed break-words normal-case tracking-normal text-hud-fg chat-markdown">
        <Markdown>{block.text}</Markdown>
      </div>
    )
  }

  return (
    <div className="px-3 py-1.5">
      <div className="flex items-center gap-1.5 text-xs text-hud-muted uppercase tracking-widest">
        <IconTool size={11} stroke={1.5} />
        <span>{toolLabel(block.tool.name)}</span>
        {block.tool.result ? <span className="text-green-500">done</span> : <IconLoader2 size={10} className="animate-spin" />}
      </div>
    </div>
  )
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === 'user'

  return (
    <div className="border-b border-hud-border">
      <div className="px-3 py-1.5 flex items-center gap-2 text-sm uppercase tracking-widest">
        <span className={isUser ? 'text-hud-fg' : 'text-hud-active-fg'}>
          {isUser ? 'You' : 'AI'}
        </span>
      </div>

      {message.context && message.context.length > 0 && (
        <div className="px-3 pb-1 flex flex-wrap gap-1">
          {message.context.map((ctx, i) => (
            <span
              key={i}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 text-xs uppercase tracking-widest bg-hud-active/50 text-hud-muted border border-hud-border"
              title={ctx.detail}
            >
              {ctx.label}
            </span>
          ))}
        </div>
      )}

      {message.blocks.map((block, i) => (
        <BlockRenderer key={i} block={block} />
      ))}
    </div>
  )
}
