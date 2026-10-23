import { afterEach, test } from 'node:test'
import { strict as assert } from 'node:assert'
import { fileURLToPath } from 'node:url'
import { cpSync, existsSync, mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { listGameConstants, readNewGameConfig, writeNewGameConfig } from './new-game-config'

const project = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..')
const fixtures: string[] = []
function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'pokemon-start-'))
  fixtures.push(root)
  mkdirSync(join(root, 'include'), { recursive: true })
  cpSync(join(project, 'include/constants'), join(root, 'include/constants'), { recursive: true })
  mkdirSync(join(root, 'data/maps/LittlerootTown'), { recursive: true })
  mkdirSync(join(root, 'data/layouts'), { recursive: true })
  cpSync(join(project, 'data/maps/LittlerootTown/map.json'), join(root, 'data/maps/LittlerootTown/map.json'))
  cpSync(join(project, 'data/maps/map_groups.json'), join(root, 'data/maps/map_groups.json'))
  cpSync(join(project, 'data/layouts/layouts.json'), join(root, 'data/layouts/layouts.json'))
  mkdirSync(join(root, 'src'))
  for (const name of ['new_game.c', 'overworld.c']) cpSync(join(project, 'src', name), join(root, 'src', name))
  return root
}
afterEach(() => fixtures.splice(0).forEach(root => rmSync(root, { recursive: true, force: true })))

const custom = {
  mode: 'custom', mapName: 'LittlerootTown', x: 14, y: 9, facing: 'east',
  flags: [{ flag: 'FLAG_HIDE_LITTLEROOT_TOWN_MAYS_HOUSE_TRUCK', set: true }],
  variables: [{ variable: 'VAR_LITTLEROOT_INTRO_STATE', value: 7 }],
}

test('custom start persists and default restores the truck without changing map assets', () => {
  const root = fixture()
  const before = readFileSync(join(root, 'data/maps/LittlerootTown/map.json'))
  const vanilla = ['new_game.c', 'overworld.c'].map(name => readFileSync(join(root, 'src', name), 'utf8'))
  assert.deepEqual(readNewGameConfig(root), { mode: 'default' })
  const saved = writeNewGameConfig(root, custom)
  writeNewGameConfig(root, saved) // Installing twice must not duplicate engine hooks.
  assert.deepEqual(readNewGameConfig(root), saved)
  const header = readFileSync(join(root, 'include/new_game_config.h'), 'utf8')
  assert.ok(header.includes('#define NEW_GAME_START_MAP MAP_LITTLEROOT_TOWN'))
  assert.ok(header.includes('#define NEW_GAME_START_FACING DIR_EAST'))
  assert.ok(header.includes('VarSet(VAR_LITTLEROOT_INTRO_STATE, 7);'))
  assert.ok(header.includes('SetLastHealLocationWarp('))
  writeNewGameConfig(root, { mode: 'default' })
  assert.deepEqual(readNewGameConfig(root), { mode: 'default' })
  assert.ok(!existsSync(join(root, 'include/new_game_config.h')))
  for (const [index, name] of ['new_game.c', 'overworld.c'].entries()) assert.equal(readFileSync(join(root, 'src', name), 'utf8'), vanilla[index])
  assert.deepEqual(readFileSync(join(root, 'data/maps/LittlerootTown/map.json')), before)
})

test('invalid coordinates, symbols and state fail without changing the saved configuration', () => {
  const root = fixture()
  writeNewGameConfig(root, custom)
  const path = join(root, 'include/new_game_config.h')
  const before = readFileSync(path, 'utf8')
  for (const patch of [
    { x: -1 }, { x: 200 }, { y: 200 }, { mapName: '../bad' }, { mapName: 'MissingMap' },
    { respawn: 'HEAL_LOCATION_NONE' }, { respawn: 'HEAL_LOCATION_FAKE' },
    { flags: [{ flag: 'FLAG_FAKE', set: true }] },
    { flags: [{ flag: 'FLAG_TEMP_1', set: true }] },
    { flags: [...custom.flags, ...custom.flags] },
    { variables: [{ variable: 'VAR_TEMP_0', value: 1 }] },
    { variables: [{ variable: 'VAR_RESULT', value: 1 }] },
    { variables: [{ variable: 'VAR_LITTLEROOT_INTRO_STATE', value: 65536 }] },
  ]) {
    assert.throws(() => writeNewGameConfig(root, { ...custom, ...patch }))
    assert.equal(readFileSync(path, 'utf8'), before)
  }
})

test('unmanaged header is preserved, and box artwork is discoverable', () => {
  const root = fixture()
  assert.ok(listGameConstants(root, 'objectGraphics', 'moving_box').includes('OBJ_EVENT_GFX_MOVING_BOX'))
  const path = join(root, 'include/new_game_config.h')
  writeFileSync(path, '// hand edited\n')
  assert.throws(() => writeNewGameConfig(root, custom), /Refusing to overwrite/)
  assert.equal(readFileSync(path, 'utf8'), '// hand edited\n')
})

test('incompatible engine code is rejected before any files are written', () => {
  const root = fixture()
  const path = join(root, 'src/overworld.c')
  writeFileSync(path, readFileSync(path, 'utf8').replace('gFieldCallback = ExecuteTruckSequence;', 'gFieldCallback = AnotherSequence;'))
  const before = readFileSync(join(root, 'src/new_game.c'), 'utf8')
  assert.throws(() => writeNewGameConfig(root, custom), /Cannot safely install/)
  assert.equal(readFileSync(join(root, 'src/new_game.c'), 'utf8'), before)
  assert.ok(!existsSync(join(root, 'include/new_game_config.h')))
})
