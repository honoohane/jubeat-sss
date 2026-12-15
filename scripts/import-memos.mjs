import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { chartTags } from '../src/data/chartTags.js'

// From the project root: node scripts/import-memos.mjs <jubeat_lv10_memo folder>
const dir = process.argv[2]
if (!dir) throw new Error('Provide the folder containing index.json')
const read = file => JSON.parse(readFileSync(join(dir, file), 'utf8'))
const normalize = title => title.normalize('NFKC').toLowerCase()
  .replace(/\s/g, '').replace(/[“”]/g, '"').replace('ausretious#1', 'ausretious1')
const difficulties = { EXT: 'EXTREME', ADV: 'ADVANCED', BSC: 'BASIC' }
const items = read('index.json').items.filter(item => item.has_memo && !item.deleted)
const sources = JSON.parse(readFileSync('src/data/memoSources.json', 'utf8'))
const manifest = {}
mkdirSync('public/memos', { recursive: true })
for (const song of chartTags) {
  if (song.region === 'cn_only') continue
  const matches = items.filter(item => item.difficulty === difficulties[song.difficulty]
    && normalize(item.music) === normalize(song.title))
  const key = song.difficulty + ':' + song.title
  if (!matches.length) {
    if (!sources[key]) console.warn('Missing memo:', key)
    continue
  }
  const [item] = matches
  if (matches.length !== 1 || !/^\d+$/.test(item.page_id)) throw new Error('Check ' + key)
  const data = read(item.file_json)
  if (data.music !== item.music || data.difficulty !== item.difficulty || !data.memo_text?.trim()) {
    throw new Error('Invalid memo: ' + key)
  }
  // Keep the original order of the rows, including extra panels and hold markers.
  writeFileSync('public/memos/' + item.page_id + '.txt', data.memo_text.trim().replace(/\r?\n+/g, '\n') + '\n')
  manifest[key] = item.page_id
}
writeFileSync('src/data/memos.json', JSON.stringify(manifest, null, 2) + '\n')
console.log('Imported', Object.keys(manifest).length, 'memos')
