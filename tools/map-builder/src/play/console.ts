import mGBA, { type mGBAEmulator } from '@thenick775/mgba-wasm'
import { ApiError } from '../app/api'

const romName = 'game.gba'
const keys: readonly (readonly [key: string, button: string])[] = [
  ['W', 'Up'],
  ['S', 'Down'],
  ['A', 'Left'],
  ['D', 'Right'],
  ['O', 'A'],
  ['K', 'B'],
  ['Q', 'L'],
  ['P', 'R'],
  ['V', 'Select'],
  ['B', 'Start'],
]
const [usualSpeed, hurriedSpeed] = [1, 2]

class GameConsole {
  private constructor(private readonly emulator: mGBAEmulator) {}

  static async start(canvas: HTMLCanvasElement) {
    const emulator = await mGBA({ canvas })
    await emulator.FSInit()
    emulator.addCoreCallbacks({ saveDataUpdatedCallback: () => void emulator.FSSync() })
    return new GameConsole(emulator)
  }

  async load(signal: AbortSignal) {
    const response = await fetch('/api/rom.gba', { signal })
    if (!response.ok) throw new ApiError((await response.json()).error)
    const rom = new File([await response.blob()], romName)
    await new Promise<void>((uploaded) => this.emulator.uploadRom(rom, uploaded))
    if (!this.emulator.loadGame(`${this.emulator.filePaths().gamePath}/${romName}`)) throw new ApiError('The emulator could not load the ROM')
    keys.forEach(([key, button]) => this.emulator.bindKey(key, button))
  }

  set paused(paused: boolean) {
    if (paused) this.emulator.pauseGame()
    else this.emulator.resumeGame()
  }

  set hurried(hurried: boolean) {
    this.emulator.setFastForwardMultiplier(hurried ? hurriedSpeed : usualSpeed)
  }

  set muted(muted: boolean) {
    this.emulator.setVolume(muted ? 0 : 1)
  }

  press(button: string) {
    this.emulator.buttonPress(button)
  }

  release(button: string) {
    this.emulator.buttonUnpress(button)
  }

  stop() {
    this.emulator.quitGame()
  }
}

export { GameConsole, keys }
