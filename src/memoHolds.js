import { tokens, isNote } from './memoGroups.js'

const directions = {
  '＞': [1, 0], '→': [1, 0], '＜': [-1, 0], '←': [-1, 0],
  '∨': [0, 1], 'Ｖ': [0, 1], '↓': [0, 1], '∧': [0, -1], '↑': [0, -1],
}

// Plain numbers and parenthesized numbers are explicit release markers.
function releaseToken(cell) {
  if (!/^(?:[１-９⑴-⒇]|1\d|20)$/u.test(cell)) return null
  const number = Number(cell.normalize('NFKC').replace(/[()]/g, ''))
  return String.fromCodePoint(0x245f + number)
}

function holdTargets(cells) {
  const starts = new Set()
  cells.forEach((cell, index) => {
    const direction = directions[cell]
    if (!direction) return
    const [dx, dy] = direction
    let x = index % 4
    let y = Math.floor(index / 4)
    while (true) {
      x += dx
      y += dy
      if (x < 0 || x > 3 || y < 0 || y > 3) break
      const pos = y * 4 + x
      if (isNote(cells[pos])) {
        starts.add(pos)
        break
      }
      if (releaseToken(cells[pos])) break
    }
  })
  return starts
}

// Some authors use ordinary circled numbers for releases. Track each
// physical key across panels and bars, independently of chord membership.
export function markHoldEnds(bars) {
  const held = new Map()
  const panels = []
  return bars.map(bar => {
    const ends = new Map()
    const sustained = new Set()
    const firstPanel = panels.length
    const events = []
    for (let row = 0; row < bar.rows.length; row += 4) {
      const cells = bar.rows.slice(row, row + 4).flatMap(line => tokens(line.split('|')[0].trim()))
      panels.push({ cells, offset: row * 4, sustained })
      const starts = holdTargets(cells)
      cells.forEach((cell, pos) => {
        const release = releaseToken(cell)
        if (!release && !isNote(cell)) return
        const token = release || cell
        events.push({ pos, index: row * 4 + pos, token, release, start: starts.has(pos) })
      })
    }
    // The rhythm map retains the order of the numbered beats.
    const order = new Map([...bar.groups.keys()].map((token, i) => [token, i]))
    events.sort((a, b) => (order.get(a.token) ?? Infinity) - (order.get(b.token) ?? Infinity))
    for (const { pos, index, token, release, start } of events) {
      const panel = firstPanel + Math.floor(index / 16)
      if (start) {
        held.set(pos, panel)
        continue
      }
      if (release || held.has(pos)) ends.set(index, token)
      // Backfill only confirmed intervals. Never obscure arrows or actual notes.
      if (held.has(pos)) {
        for (let p = held.get(pos) + 1; p < panel; p++) {
          const middle = panels[p]
          if (['□', '口', '■'].includes(middle.cells[pos])) {
            middle.sustained.add(middle.offset + pos)
          }
        }
        held.delete(pos)
      }
    }
    return { ...bar, ends, sustained }
  })
}
