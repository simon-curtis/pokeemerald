/** Commands shared by the external MCP bridge and the optional embedded chat. */
export type EditorCommand =
  | { type: 'navigate'; mapName: string }
  | { type: 'editor_control'; action: string; [key: string]: unknown }
  | { type: 'speak'; text: string; lang?: string; rate?: number; pitch?: number; voice?: string }
  | { type: 'stop_speech' }
