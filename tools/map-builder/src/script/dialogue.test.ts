import { expect, test } from 'bun:test'
import { pages, screens, spoken, stored } from './dialogue'

test('game text reads as plain lines with a blank line between boxes', () => {
  expect(spoken('GROUDON: Grrraaaoh!\\p(Translation: Hello.\\nI live here now.)$')).toBe('GROUDON: Grrraaaoh!\n\n(Translation: Hello.\nI live here now.)')
})

test('plain text is wrapped to the box, scrolls after two lines and ends properly', () => {
  const text = 'One two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen.\n\nBye {PLAYER}!'
  expect(pages(text)[0]).toEqual(['One two three four five six seven', 'eight nine ten eleven twelve', 'thirteen fourteen fifteen sixteen', 'seventeen.'])
  expect(stored(text)).toBe(
    'One two three four five six seven\\neight nine ten eleven twelve\\lthirteen fourteen fifteen sixteen\\lseventeen.\\pBye {PLAYER}!$',
  )
})

test('text that already fits comes back unchanged', () => {
  const original = 'GROUDON looks deeply hurt.\\pIt turns the sun up to maximum\\nout of spite.$'
  expect(stored(spoken(original))).toBe(original)
})

test('a box that scrolls is seen two lines at a time', () => {
  expect(screens('One\ntwo\nthree\n\nBye!')).toEqual([['One', 'two'], ['two', 'three'], ['Bye!']])
})
