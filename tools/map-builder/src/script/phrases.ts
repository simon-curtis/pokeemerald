import type { Step, StepDraft } from '../project/scripts/blueprint'
import type { MacroCatalog } from '../project/scripts/macros'

type Tone = 'event' | 'talk' | 'choice' | 'give' | 'world' | 'plain'

interface Phrase {
  readonly title: string
  readonly tone: Tone
}

interface Recipe {
  readonly title: string
  readonly group: string
  readonly words: string
  readonly needs: readonly string[]
  readonly text?: string
  readonly steps: (text: string) => readonly StepDraft[]
}

const phrases: Readonly<Record<string, Phrase>> = {
  msgbox: { title: 'Say', tone: 'talk' },
  message: { title: 'Show text', tone: 'talk' },
  closemessage: { title: 'Close the text box', tone: 'talk' },
  waitmessage: { title: 'Wait for the text', tone: 'talk' },
  waitbuttonpress: { title: 'Wait for a button press', tone: 'talk' },
  giveitem: { title: 'Give item', tone: 'give' },
  givemon: { title: 'Give Pokémon', tone: 'give' },
  giveegg: { title: 'Give egg', tone: 'give' },
  checkitem: { title: 'Check for item', tone: 'give' },
  removeitem: { title: 'Take item', tone: 'give' },
  playse: { title: 'Play sound', tone: 'world' },
  waitse: { title: 'Wait for the sound', tone: 'world' },
  playmoncry: { title: 'Play cry', tone: 'world' },
  waitmoncry: { title: 'Wait for the cry', tone: 'world' },
  playbgm: { title: 'Play music', tone: 'world' },
  playfanfare: { title: 'Play fanfare', tone: 'world' },
  waitfanfare: { title: 'Wait for the fanfare', tone: 'world' },
  setweather: { title: 'Set the weather', tone: 'world' },
  doweather: { title: 'Show the weather', tone: 'world' },
  fadescreen: { title: 'Fade the screen', tone: 'world' },
  delay: { title: 'Wait', tone: 'world' },
  warp: { title: 'Go to map', tone: 'world' },
  waitstate: { title: 'Wait until it is done', tone: 'world' },
  applymovement: { title: 'Move', tone: 'world' },
  waitmovement: { title: 'Wait for the move', tone: 'world' },
  removeobject: { title: 'Hide character', tone: 'world' },
  addobject: { title: 'Show character', tone: 'world' },
  setwildbattle: { title: 'Prepare wild battle', tone: 'world' },
  dowildbattle: { title: 'Start wild battle', tone: 'world' },
  trainerbattle_single: { title: 'Trainer battle', tone: 'world' },
  special: { title: 'Special', tone: 'plain' },
  specialvar: { title: 'Special into number', tone: 'plain' },
  setflag: { title: 'Remember', tone: 'choice' },
  clearflag: { title: 'Forget', tone: 'choice' },
  setvar: { title: 'Set number', tone: 'choice' },
  addvar: { title: 'Add to number', tone: 'choice' },
  subvar: { title: 'Take from number', tone: 'choice' },
  goto_if_set: { title: 'If remembered', tone: 'choice' },
  goto_if_unset: { title: 'If not remembered', tone: 'choice' },
  goto_if_eq: { title: 'If equal', tone: 'choice' },
  goto_if_ne: { title: 'If not equal', tone: 'choice' },
  goto_if_lt: { title: 'If less', tone: 'choice' },
  goto_if_gt: { title: 'If more', tone: 'choice' },
  goto_if_le: { title: 'If at most', tone: 'choice' },
  goto_if_ge: { title: 'If at least', tone: 'choice' },
  call_if_set: { title: 'Run if remembered', tone: 'choice' },
  call_if_unset: { title: 'Run if not remembered', tone: 'choice' },
  call_if_eq: { title: 'Run if equal', tone: 'choice' },
  call: { title: 'Run steps', tone: 'choice' },
  goto: { title: 'Continue in', tone: 'choice' },
  switch: { title: 'Choose by number', tone: 'choice' },
  case: { title: 'When it is', tone: 'choice' },
  lock: { title: 'Stop the player', tone: 'plain' },
  lockall: { title: 'Stop everyone', tone: 'plain' },
  release: { title: 'Let the player go', tone: 'plain' },
  releaseall: { title: 'Let everyone go', tone: 'plain' },
  faceplayer: { title: 'Face the player', tone: 'plain' },
  end: { title: 'Stop', tone: 'event' },
  return: { title: 'Go back', tone: 'event' },
}

const pinNames: Readonly<Record<string, string>> = { next: 'then', yes: 'yes', no: 'no', branch: 'if so', call: 'run' }
const prefixes = /^(SPECIES|ITEM|FLAG|VAR|SE|MUS|WEATHER|MSGBOX|OBJ_EVENT_GFX|MAP|TRAINER|LOCALID|MOVE|FADE|DIR|STD|MAPSEC|CRY_MODE)_/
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
  return constant.test(value) ? words(value.replace(prefixes, '')) : value
}

function phraseOf(step: Pick<Step, 'kind' | 'name' | 'operands'>): Phrase {
  if (step.kind === 'ask') return { title: 'Ask yes or no', tone: 'choice' }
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
    steps: () => [
      { name: 'setwildbattle', operands: ['SPECIES_ZIGZAGOON', '5'] },
      { name: 'dowildbattle', operands: [] },
    ],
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
    steps: () => [
      { name: 'playse', operands: ['SE_PIN'] },
      { name: 'waitse', operands: [] },
    ],
  },
  {
    title: 'Play cry',
    group: 'Sound',
    words: 'cry roar pokemon sound',
    needs: ['playmoncry', 'waitmoncry'],
    steps: () => [
      { name: 'playmoncry', operands: ['SPECIES_PIKACHU', 'CRY_MODE_NORMAL'] },
      { name: 'waitmoncry', operands: [] },
    ],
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
    steps: () => [
      { name: 'setweather', operands: ['WEATHER_RAIN'] },
      { name: 'doweather', operands: [] },
    ],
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

export { fieldName, friendly, phraseOf, pinName, recipesFor, words, type Phrase, type Recipe, type Tone }
