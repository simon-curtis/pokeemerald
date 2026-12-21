const lineWidth = 36
const shownLines = 2
const placeholder = /\{[A-Z0-9_ ]+\}/g
const widthOf = (word: string) => word.replace(placeholder, 'PLAYERS').length

function spoken(stored: string) {
  return stored
    .replace(/\$$/, '')
    .replace(/\\p/g, '\n\n')
    .replace(/\\[nl]/g, '\n')
}

function wrapped(line: string) {
  const lines: string[] = []
  let current = ''
  for (const word of line.split(' ')) {
    const joined = current === '' ? word : `${current} ${word}`
    if (current !== '' && widthOf(joined) > lineWidth) {
      lines.push(current)
      current = word
    } else current = joined
  }
  return [...lines, current]
}

function pages(text: string) {
  return text
    .replace(/\r/g, '')
    .split(/\n[ \t]*\n+/)
    .map((page) => page.split('\n').flatMap((line) => wrapped(line.trim())))
    .filter((page) => page.some((line) => line !== ''))
}

function screens(text: string) {
  return pages(text).flatMap((lines) =>
    lines.length <= shownLines ? [lines] : lines.slice(shownLines - 1).map((_, top) => lines.slice(top, top + shownLines)),
  )
}

function stored(text: string) {
  const written = pages(text).map((page) => page.map((line, index) => (index === 0 ? line : `${index === 1 ? '\\n' : '\\l'}${line}`)).join(''))
  return `${written.join('\\p').replace(/"/g, '”')}$`
}

export { lineWidth, pages, screens, shownLines, spoken, stored }
