import { markHoldEnds } from './memoHolds.js'
import { groupNotes } from './memoGroups.js'

// atwiki can turn a leading ">" hold marker into a blockquote. Only restore
// it on three-cell rows with a matching note to its right.
const clippedHold = /^[□口―┃┼＋①-⑳∨∧＞＜１]{3}$/u
function parseRow(line) {
  const [left, rhythm, ...suffix] = line.split('|')
  let grid = left.trim()
  if (clippedHold.test(grid) && /[①-⑳]/u.test(grid)) grid = '＞' + grid
  if (grid.startsWith('>')) grid = '＞' + grid.slice(1)
  const comment = suffix.join('|').trim().replace(/^\/+|\/+$/g, '').trim()
  const row = rhythm === undefined ? grid : grid + ' |' + rhythm + '|'
  return { row, comment }
}

export function splitMeasures(text) {
  const lines = text.trim().split(/\r?\n/).map(line => line.trim()).filter(Boolean)
  const firstBeat = lines.findIndex(line => line.includes('|'))
  let start = firstBeat - 1
  while (start >= 0 && !/^\d{1,3}$/.test(lines[start])) start--
  if (start < 0) return []
  const bars = []
  for (const line of lines.slice(start)) {
    if (/^\d{1,3}$/.test(line)) {
      bars.push({ number: line, rows: [], annotations: {} })
      continue
    }
    const bar = bars.at(-1)
    // Annotations belong to the preceding panel, never to its four grid rows.
    const metadata = /^(BPM|accuracy)\s*:/i.test(line)
    const { row, comment } = metadata ? { comment: line } : parseRow(line)
    if (row) bar.rows.push(row)
    if (comment) {
      const panel = Math.max(0, Math.floor((bar.rows.length - 1) / 4))
      const notes = bar.annotations[panel] ??= []
      const label = metadata ? comment : '第 ' + ((bar.rows.length - 1) % 4 + 1) + ' 行 · ' + comment
      notes.push(label)
    }
  }
  return markHoldEnds(groupNotes(bars))
}
