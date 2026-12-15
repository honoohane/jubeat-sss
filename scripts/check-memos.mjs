import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { splitMeasures } from '../src/memoParser.js'
import { tokens } from '../src/memoGroups.js'

const manifest = JSON.parse(readFileSync('src/data/memos.json', 'utf8'))
const sources = JSON.parse(readFileSync('src/data/memoSources.json', 'utf8'))
for (const [key, source] of Object.entries(sources)) manifest[key] = source.file
const load = key => splitMeasures(readFileSync('public/memos/' + manifest[key] + '.txt', 'utf8'))

const fourth = load('EXT:Thanatøs').find(bar => bar.number === '4')
assert.equal(fourth.rows[2], '□③④□ |①②③④|')
assert.match(fourth.annotations[0][0], /①はHOLD終点/)
assert.equal(fourth.groups.get('③'), fourth.groups.get('④'))
assert.equal(load('ADV:Thanatøs')[56].rows[1], '＞③④＜ |③－④－|')
assert.ok(load('EXT:Go Beyond!!')[8].rows.some(row => row.endsWith('⑥⑦⑧⑨|')))

let panels = 0
for (const key of Object.keys(manifest)) {
  const bars = load(key)

  assert.ok(bars.length, key)
  for (const bar of bars) {
    const location = key + ' #' + bar.number
    assert.ok(bar.rows.length && bar.rows.length % 4 === 0, location)
    panels += bar.rows.length / 4
    for (const row of bar.rows) {
      assert.equal(tokens(row.split('|')[0].trim()).length, 4, location + ': ' + row)
    }
  }
}
console.log('Checked', panels, '4x4 panels')

// Cross-bar, same-bar, parenthesized and full-width release conventions.
assert.deepEqual([...fourth.ends], [[1, '①']])
assert.equal(load('EXT:Thanatøs')[11].ends.get(23), '⑤')
assert.deepEqual([...load('EXT:True Blue[2]')[3].ends.keys()], [1, 3])
assert.deepEqual([...load('EXT:Triple Cross')[51].ends.values()], ['①', '①', '①', '①'])

// The same key stays held through intervening panels, but not at either end.
const xenovia = load('EXT:XENOViA').find(bar => bar.number === '65')
assert.deepEqual([...xenovia.sustained], [26])
assert.equal(xenovia.ends.get(42), '⑦')
const triple = load('EXT:Triple Cross')
for (const bar of triple.slice(49, 51)) {
  assert.deepEqual(bar.sustained, new Set([1, 4, 11, 14]))
}
assert.equal(triple[48].sustained.size, 0)
assert.equal(triple[51].sustained.size, 0)
for (const [key, count] of [['EXT:灼熱Beach Side Bunny', 79], ['ADV:Crackpot Evangelist', 94], ['ADV:DIAMOND CROSSING', 77]]) {
  const bars = load(key)
  assert.equal(bars.length, count)
  bars.forEach((bar, i) => assert.equal(Number(bar.number), i + 1, key))
}

// The wiki colors individual cells, including only one of the two ⑥ in bar 2.
const colors = JSON.parse(readFileSync('src/data/cosmos3258Pink.json', 'utf8'))
let pinkCount = 0
for (const bar of load('EXT:灼熱Beach Side Bunny')) {
  const rows = colors[bar.number].split(' ')
  assert.equal(rows.length, bar.rows.length)
  rows.forEach((mask, i) => {
    assert.match(mask, /^[P.]{4}$/)
    for (let col = 0; col < 4; col++) {
      if (mask[col] !== 'P') continue
      assert.match(bar.rows[i][col], /[①-⑳＞＜―]/)
      pinkCount++
    }
  })
}
assert.equal(pinkCount, 531)
assert.equal(colors[2].split(' ')[5], '..P.')
