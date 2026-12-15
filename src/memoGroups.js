// Each |...| spans one beat. BPM annotations occupy no rhythmic slots.
export const tokens = text => text.match(/\([^)]*\)|2[1-9]|1[0-9]|./gu) ?? []
export const isNote = token => /^(?:[①-⑳㉑-㉙Ⓐ-ⓃＡ-Ｎ]|2[1-9])$/u.test(token)

export function groupNotes(bars) {
  let group = 0
  let fallback = 0
  let previous = -Infinity
  let beat = 0
  return bars.map(bar => {
    const groups = new Map()
    let beats = 0
    for (const row of bar.rows) {
      const rhythm = row.split('|')[1]
      if (rhythm == null) continue
      const slots = tokens(rhythm).filter(t => !t.startsWith('(') && t.trim())
      slots.forEach((token, index) => {
        if (!isNote(token)) return
        const time = beat + index / slots.length
        // Keep gaps of up to a sixteenth (1/4 beat) in the same group.
        if (time - previous > 0.25 + 1e-9) group++
        groups.set(token, group)
        previous = time
      })
      beat++
      beats++
    }
    // Never bridge an unmarked gap. Still link simultaneous presses on the grid.
    if (!beats) previous = -Infinity
    for (const row of bar.rows) {
      for (const token of tokens(row.split('|', 1)[0])) {
        if (isNote(token) && !groups.has(token)) groups.set(token, --fallback)
      }
    }
    return { ...bar, groups }
  })
}
