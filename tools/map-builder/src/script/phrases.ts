import type { Step, StepDraft, Wait } from '../project/scripts/blueprint'
import type { MacroCatalog } from '../project/scripts/macros'

type Tone = 'event' | 'talk' | 'choice' | 'give' | 'world' | 'plain'

interface Phrase {
  readonly title: string
  readonly tone: Tone
  readonly about?: string
}

interface Recipe {
  readonly title: string
  readonly group: string
  readonly words: string
  readonly needs: readonly string[]
  readonly text?: string
  readonly moves?: readonly string[]
  readonly steps: (label: string) => readonly StepDraft[]
}

const phrases: Readonly<Record<string, Phrase>> = {
  msgbox: { title: 'Say', tone: 'talk', about: 'Shows words in the text box and waits for a button press.' },
  message: { title: 'Show text', tone: 'talk', about: 'Shows words in the text box and carries straight on.' },
  closemessage: { title: 'Close the text box', tone: 'talk', about: 'Takes the text box off the screen.' },
  waitmessage: { title: 'Wait for the text', tone: 'talk', about: 'Waits until the words have finished appearing.' },
  waitbuttonpress: { title: 'Wait for a button press', tone: 'talk', about: 'Waits for the player to press a button.' },
  giveitem: { title: 'Give item', tone: 'give', about: 'Puts an item in the bag and tells the player about it.' },
  givemon: { title: 'Give Pokémon', tone: 'give', about: 'Adds a Pokémon to the party, or to the PC when the party is full.' },
  giveegg: { title: 'Give egg', tone: 'give', about: 'Adds an egg to the party.' },
  checkitem: { title: 'Check for item', tone: 'give', about: 'Checks whether the bag holds an item.' },
  removeitem: { title: 'Take item', tone: 'give', about: 'Takes an item out of the bag.' },
  playse: { title: 'Play sound', tone: 'world', about: 'Plays a sound effect.' },
  waitse: { title: 'Wait for the sound', tone: 'world', about: 'Waits until the sound effect has finished.' },
  playmoncry: { title: 'Play cry', tone: 'world', about: `Plays a Pokémon's cry.` },
  waitmoncry: { title: 'Wait for the cry', tone: 'world', about: 'Waits until the cry has finished.' },
  playbgm: { title: 'Play music', tone: 'world', about: 'Changes the music.' },
  playfanfare: { title: 'Play fanfare', tone: 'world', about: 'Plays a short jingle over the music.' },
  waitfanfare: { title: 'Wait for the fanfare', tone: 'world', about: 'Waits until the jingle has finished.' },
  setweather: { title: 'Change the weather', tone: 'world', about: 'Changes the weather on this map.' },
  doweather: { title: 'Show the weather', tone: 'world', about: 'Starts the weather that was chosen.' },
  fadescreen: { title: 'Fade the screen', tone: 'world', about: 'Fades the screen to or from black or white.' },
  delay: { title: 'Wait', tone: 'world', about: 'Waits for a number of frames. Sixty frames is one second.' },
  warp: { title: 'Go to map', tone: 'world', about: 'Takes the player to another map.' },
  waitstate: { title: 'Wait until it is done', tone: 'world', about: 'Waits until the step before it is done.' },
  applymovement: { title: 'Move', tone: 'world', about: 'Makes a character walk, turn or jump.' },
  walkto: { title: 'Walk to', tone: 'world', about: 'Walks a character to a tile on the map, going round anything in the way.' },
  waitmovement: { title: 'Wait for the move', tone: 'world', about: 'Waits until the character has finished moving.' },
  removeobject: { title: 'Hide character', tone: 'world', about: 'Takes a character off the map.' },
  addobject: { title: 'Show character', tone: 'world', about: 'Puts a character back on the map.' },
  setwildbattle: { title: 'Wild battle', tone: 'world', about: 'Chooses a wild Pokémon to fight.' },
  dowildbattle: { title: 'Start wild battle', tone: 'world', about: 'Starts the wild battle that was prepared.' },
  trainerbattle_single: { title: 'Trainer battle', tone: 'world', about: 'Starts a battle against a trainer.' },
  special: { title: 'Special', tone: 'plain' },
  specialvar: { title: 'Special into number', tone: 'plain' },
  setflag: { title: 'Remember', tone: 'choice', about: 'Remembers that something happened, for the rest of the game.' },
  clearflag: { title: 'Forget', tone: 'choice', about: 'Forgets that something happened.' },
  setvar: { title: 'Set number', tone: 'choice', about: 'Stores a number.' },
  addvar: { title: 'Add to number', tone: 'choice', about: 'Adds to a stored number.' },
  subvar: { title: 'Take from number', tone: 'choice', about: 'Takes away from a stored number.' },
  goto_if_set: { title: 'If remembered', tone: 'choice', about: 'Takes the "if so" path when something is remembered.' },
  goto_if_unset: { title: 'If not remembered', tone: 'choice', about: 'Takes the "if so" path when something is not remembered.' },
  goto_if_eq: { title: 'If equal', tone: 'choice' },
  goto_if_ne: { title: 'If not equal', tone: 'choice' },
  goto_if_lt: { title: 'If less', tone: 'choice' },
  goto_if_gt: { title: 'If more', tone: 'choice' },
  goto_if_le: { title: 'If at most', tone: 'choice' },
  goto_if_ge: { title: 'If at least', tone: 'choice' },
  call_if_set: { title: 'Run if remembered', tone: 'choice' },
  call_if_unset: { title: 'Run if not remembered', tone: 'choice' },
  call_if_eq: { title: 'Run if equal', tone: 'choice' },
  call: { title: 'Run steps', tone: 'choice', about: 'Runs another set of steps, then carries on here.' },
  goto: { title: 'Continue in', tone: 'choice', about: 'Carries on in another script.' },
  switch: { title: 'Choose by number', tone: 'choice' },
  case: { title: 'When it is', tone: 'choice' },
  lock: { title: 'Stop the player', tone: 'plain', about: 'Stops the player from walking away.' },
  lockall: { title: 'Stop everyone', tone: 'plain', about: 'Stops every character on the map.' },
  release: { title: 'Let the player go', tone: 'plain', about: 'Lets the player walk again.' },
  releaseall: { title: 'Let everyone go', tone: 'plain', about: 'Lets every character move again.' },
  faceplayer: { title: 'Face the player', tone: 'plain', about: 'Turns the character toward the player.' },
  end: { title: 'Stop', tone: 'event', about: 'Ends the script.' },
  return: { title: 'Go back', tone: 'event', about: 'Goes back to the steps that ran these.' },
}

interface WaitName {
  readonly label: string
  readonly hint: string
  readonly word: string
  readonly short: string
  readonly usual?: boolean
}

const ownWaitNames: Readonly<Record<string, WaitName>> = {
  'setweather.waited': {
    label: 'Show it straight away',
    hint: 'The weather changes as soon as this step runs. Turn it off to show it later with "Show the weather".',
    word: 'shows',
    short: 'later',
    usual: true,
  },
  'setwildbattle.waited': {
    label: 'Start the battle straight away',
    hint: 'The battle begins as soon as this step runs. Turn it off to start it later with "Start wild battle".',
    word: 'starts',
    short: 'later',
    usual: true,
  },
}
const waitNames: Readonly<Record<Wait, WaitName>> = {
  quiet: {
    label: 'Wait for other sounds first',
    hint: 'A sound that is still playing finishes before this starts.',
    word: 'waits',
    short: 'for other sounds first',
  },
  over: {
    label: 'Run alongside the next step',
    hint: 'The next step starts straight away, and the script waits for this one to finish after it.',
    word: 'waits',
    short: 'after the next step',
  },
  waited: { label: 'Wait until it finishes', hint: 'The next step starts only when this one is over.', word: 'waits', short: 'until it finishes' },
}
function waitName(command: string, wait: Wait) {
  return ownWaitNames[`${command}.${wait}`] ?? waitNames[wait]
}

const pinNames: Readonly<Record<string, string>> = { next: 'then', yes: 'yes', no: 'no', branch: 'if so', call: 'run' }
const prefixes =
  /^(SPECIES|ITEM|FLAG|VAR|SE|MUS|WEATHER|MSGBOX|OBJ_EVENT_GFX|MAPSEC|MAP|TRAINER_BATTLE|TRAINER|LOCALID|MOVEMENT_TYPE|MOVE|FADE|DIR|STDSTRING|STD|CRY_MODE|FLDEFF|GAME_STAT|MULTI|BERRY_STAGE|POKENEWS|STEP_CB|CONTEST_CATEGORY|HEAL_LOCATION|METATILE)_/
const pascal = /^[A-Z][a-z]+(?:[A-Z0-9][A-Za-z0-9]*)+$/
const constant = /^[A-Z][A-Z0-9_]*$/

function words(name: string) {
  return name
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(' ')
}

function friendly(value: string) {
  if (pascal.test(value)) return value.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/([A-Z])([A-Z][a-z])/g, '$1 $2')
  return constant.test(value) ? words(value.replace(prefixes, '')) : value
}

function iconOf(value: string) {
  return /^(SPECIES|ITEM|OBJ_EVENT_GFX)_[A-Z0-9_]+$/.test(value) && !/^(SPECIES|ITEM)_NONE$/.test(value) ? `/api/icon.png?of=${value}` : undefined
}

const strides: readonly (readonly [RegExp, number])[] = [
  [/^jump_2_/, 2],
  [/^(walk(_slow|_fast|_faster)?|slide|player_run|jump|jump_special|ride_water_current)_(up|down|left|right)$/, 1],
]

function moveName(name: string) {
  const [first, ...rest] = name.split('_')
  return [first[0].toUpperCase() + first.slice(1), ...rest].join(' ')
}

function runsOf(names: readonly string[]) {
  const runs: { name: string; count: number }[] = []
  for (const name of names) {
    const last = runs.at(-1)
    if (last?.name === name) last.count++
    else runs.push({ name, count: 1 })
  }
  return runs
}

function offsetOf(names: readonly string[]) {
  let [x, y] = [0, 0]
  for (const name of names) {
    const stride = strides.find(([pattern]) => pattern.test(name))?.[1] ?? 0
    const way = /_(up|down|left|right)$/.exec(name)?.[1]
    if (way === 'left') x -= stride
    if (way === 'right') x += stride
    if (way === 'up') y -= stride
    if (way === 'down') y += stride
  }
  return { x, y }
}

function travelOf(names: readonly string[]) {
  const { x, y } = offsetOf(names)
  const parts = [x !== 0 && `${Math.abs(x)} ${x > 0 ? 'right' : 'left'}`, y !== 0 && `${Math.abs(y)} ${y > 0 ? 'down' : 'up'}`].filter(Boolean)
  return parts.length === 0 ? 'Ends where it started' : `Ends ${parts.join(', ')} of where it started`
}

function phraseOf(step: Pick<Step, 'kind' | 'name' | 'operands'>): Phrase {
  if (step.kind === 'ask') return { title: 'Ask yes or no', tone: 'choice', about: 'Shows a question and follows the path for the answer.' }
  return phrases[step.name] ?? { title: step.name, tone: 'plain' }
}

function pinName(pin: string, flow: string) {
  return pinNames[pin] ?? pinNames[flow] ?? ''
}

function fieldName(name: string) {
  return words(name.replace(/([a-z])([A-Z])/g, '$1_$2'))
}

const say = (style: string) => (text: string) => [{ name: 'msgbox', operands: [text, style] }]

const recipes: readonly Recipe[] = [
  { title: 'Say', group: 'Talk', words: 'say talk text message dialogue speak', needs: ['msgbox'], text: 'Hello!', steps: say('MSGBOX_DEFAULT') },
  {
    title: 'Ask yes or no',
    group: 'Talk',
    words: 'ask question yes no choice branch',
    needs: ['msgbox'],
    text: 'Is that right?',
    steps: (text) => [{ kind: 'ask', name: 'msgbox', operands: [text, 'MSGBOX_YESNO'] }],
  },
  { title: 'Read a sign', group: 'Talk', words: 'sign read board', needs: ['msgbox'], text: 'A sign.', steps: say('MSGBOX_SIGN') },
  { title: 'Close the text box', group: 'Talk', words: 'close message box', needs: ['closemessage'], steps: () => [{ name: 'closemessage', operands: [] }] },
  {
    title: 'Give item',
    group: 'Give',
    words: 'give item gift potion ball',
    needs: ['giveitem'],
    steps: () => [{ name: 'giveitem', operands: ['ITEM_POTION'] }],
  },
  {
    title: 'Give Pokémon',
    group: 'Give',
    words: 'give pokemon mon starter gift',
    needs: ['givemon'],
    steps: () => [{ name: 'givemon', operands: ['SPECIES_TREECKO', '5'] }],
  },
  {
    title: 'Check for item',
    group: 'Give',
    words: 'has item check bag',
    needs: ['checkitem'],
    steps: () => [{ name: 'checkitem', operands: ['ITEM_POTION'] }],
  },
  {
    title: 'Wild battle',
    group: 'Battle',
    words: 'wild battle fight pokemon encounter',
    needs: ['setwildbattle', 'dowildbattle'],
    steps: () => [{ name: 'setwildbattle', operands: ['SPECIES_ZIGZAGOON', '5'], waited: true }],
  },
  {
    title: 'Heal the party',
    group: 'Battle',
    words: 'heal party restore nurse',
    needs: ['special'],
    steps: () => [{ name: 'special', operands: ['HealPlayerParty'] }],
  },
  {
    title: 'Play sound',
    group: 'Sound',
    words: 'sound effect play noise',
    needs: ['playse', 'waitse'],
    steps: () => [{ name: 'playse', operands: ['SE_PIN'], waited: true }],
  },
  {
    title: 'Play cry',
    group: 'Sound',
    words: 'cry roar pokemon sound',
    needs: ['playmoncry', 'waitmoncry'],
    steps: () => [{ name: 'playmoncry', operands: ['SPECIES_PIKACHU', 'CRY_MODE_NORMAL'], waited: true }],
  },
  {
    title: 'Play music',
    group: 'Sound',
    words: 'music song bgm',
    needs: ['playbgm'],
    steps: () => [{ name: 'playbgm', operands: ['MUS_LITTLEROOT', 'FALSE'] }],
  },
  {
    title: 'Change the weather',
    group: 'World',
    words: 'weather rain sun snow sand',
    needs: ['setweather', 'doweather'],
    steps: () => [{ name: 'setweather', operands: ['WEATHER_RAIN'], waited: true }],
  },
  {
    title: 'Move',
    group: 'World',
    words: 'move walk player character step path run jump face turn',
    needs: ['applymovement'],
    moves: [],
    steps: (label) => [{ name: 'applymovement', operands: ['LOCALID_PLAYER', label], waited: true }],
  },
  {
    title: 'Walk to',
    group: 'World',
    words: 'walk to move destination tile player character go pathfind',
    needs: ['walkto'],
    steps: () => [{ name: 'walkto', operands: ['LOCALID_PLAYER', '0', '0'], waited: true }],
  },
  { title: 'Wait', group: 'World', words: 'wait pause delay frames', needs: ['delay'], steps: () => [{ name: 'delay', operands: ['30'] }] },
  {
    title: 'Hide character',
    group: 'World',
    words: 'hide remove character object disappear',
    needs: ['removeobject'],
    steps: () => [{ name: 'removeobject', operands: ['LOCALID_NONE'] }],
  },
  { title: 'Remember', group: 'Memory', words: 'remember flag set once', needs: ['setflag'], steps: () => [{ name: 'setflag', operands: ['FLAG_TEMP_1'] }] },
  { title: 'Forget', group: 'Memory', words: 'forget flag clear', needs: ['clearflag'], steps: () => [{ name: 'clearflag', operands: ['FLAG_TEMP_1'] }] },
  {
    title: 'If remembered',
    group: 'Memory',
    words: 'if flag set remembered branch condition once',
    needs: ['goto_if_set'],
    steps: () => [{ name: 'goto_if_set', operands: ['FLAG_TEMP_1', ''] }],
  },
  {
    title: 'If not remembered',
    group: 'Memory',
    words: 'if flag unset not remembered branch condition first time',
    needs: ['goto_if_unset'],
    steps: () => [{ name: 'goto_if_unset', operands: ['FLAG_TEMP_1', ''] }],
  },
  {
    title: 'Set number',
    group: 'Memory',
    words: 'set variable number var',
    needs: ['setvar'],
    steps: () => [{ name: 'setvar', operands: ['VAR_TEMP_1', '1'] }],
  },
  {
    title: 'If equal',
    group: 'Memory',
    words: 'if variable number equals compare branch condition',
    needs: ['goto_if_eq'],
    steps: () => [{ name: 'goto_if_eq', operands: ['VAR_TEMP_1', '1', ''] }],
  },
  { title: 'Stop', group: 'Flow', words: 'stop end finish', needs: ['end'], steps: () => [{ name: 'end', operands: [] }] },
]

function recipesFor(catalog: MacroCatalog): readonly Recipe[] {
  const named = new Set(recipes.flatMap((recipe) => recipe.needs))
  const others = catalog.all
    .filter((macro) => macro.family === 'command' && !named.has(macro.name) && !['goto', 'return'].includes(macro.name))
    .map((macro): Recipe => {
      const operands = macro.parameters
        .filter((parameter) => parameter.required)
        .map((parameter) => parameter.fallback ?? (/text|script|dest|ptr/i.test(parameter.name) ? '' : '0'))
      return {
        title: phrases[macro.name]?.title ?? macro.name,
        group: 'Every command',
        words: `${macro.name} ${macro.summary}`.toLowerCase(),
        needs: [macro.name],
        steps: () => [{ name: macro.name, operands }],
      }
    })
  return [...recipes.filter((recipe) => recipe.needs.every((name) => catalog.find(name))), ...others]
}

export {
  offsetOf,
  moveName,
  runsOf,
  travelOf,
  iconOf,
  waitName,
  fieldName,
  friendly,
  phraseOf,
  pinName,
  recipesFor,
  words,
  type Phrase,
  type Recipe,
  type Tone,
}
