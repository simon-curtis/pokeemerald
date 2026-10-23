import { useEffect } from 'react'
import { useRouter } from '@tanstack/react-router'
import { applyEditorControl, readEditorState } from './editor-controls'
import type { EditorCommand } from './editor-protocol'

export function useEditorBridge() {
  const router = useRouter()
  useEffect(() => {
    let clientId: string | null = null
    let disposed = false
    let lastState = ''
    let queue = Promise.resolve()
    const currentMap = () => decodeURIComponent(router.state.location.pathname.split('/map/')[1] || '')
    const post = async (path: string, body: unknown) => {
      const response = await fetch(`/api/editor/${path}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      })
      if (!response.ok) throw new Error(`Editor bridge HTTP ${response.status}`)
    }
    const publish = async () => {
      if (!clientId || disposed) return
      const state = readEditorState(currentMap())
      const serialized = JSON.stringify(state)
      if (serialized === lastState) return
      await post('state', { clientId, state })
      lastState = serialized
    }
    const stream = new EventSource('/api/editor/events')
    stream.onmessage = event => {
      const message = JSON.parse(event.data)
      if (message.type === 'connected') {
        clientId = message.clientId
        document.documentElement.dataset.editorClientId = message.clientId
        lastState = ''
        void publish().catch(console.error)
        return
      }
      // Execute in order so navigation, camera and selection changes cannot race.
      queue = queue.then(async () => {
        const command = message.command as EditorCommand
        try {
          const target = 'mapName' in command && typeof command.mapName === 'string' ? command.mapName : currentMap()
          if (target && target !== currentMap()) {
            await router.navigate({ to: '/map/$name', params: { name: target } })
          }
          // Let the destination canvas mount before issuing camera commands.
          await new Promise<void>(resolve => setTimeout(resolve, 100))
          if (command.type === 'editor_control') {
            await applyEditorControl(command, currentMap())
          } else if (command.type === 'stop_speech') {
            window.speechSynthesis?.cancel()
          } else if (command.type === 'speak') {
            if (!('speechSynthesis' in window)) throw new Error('Browser speech synthesis is unavailable.')
            window.speechSynthesis.cancel()
            const speech = new SpeechSynthesisUtterance(command.text)
            if (command.lang) speech.lang = command.lang
            if (command.rate !== undefined) speech.rate = command.rate
            if (command.pitch !== undefined) speech.pitch = command.pitch
            if (command.voice) speech.voice = window.speechSynthesis.getVoices().find(v => v.name === command.voice || v.voiceURI === command.voice) ?? null
            window.speechSynthesis.speak(speech)
          }
          await publish()
          await post('ack', { id: message.id, clientId, result: readEditorState(currentMap()) })
        } catch (error) {
          await post('ack', { id: message.id, clientId, error: error instanceof Error ? error.message : String(error) })
        }
      }).catch(console.error)
    }
    stream.onerror = () => { clientId = null }
    const timer = setInterval(() => { void publish().catch(console.error) }, 250)
    return () => { disposed = true; clearInterval(timer); stream.close(); delete document.documentElement.dataset.editorClientId }
  }, [router])
}
