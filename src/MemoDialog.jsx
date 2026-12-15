import cosmosPink from './data/cosmos3258Pink.json'
import memoSources from './data/memoSources.json'
import { splitMeasures } from './memoParser'
import { tokens, isNote } from './memoGroups'
import { useEffect, useRef, useState } from 'react'
import memos from './data/memos.json'
import './MemoDialog.css'

function Panel({ rows, counts, groups, annotations, ends, sustained, offset, pink }) {
  return <div className="memo-panel">
    {rows.map((line, i) => {
      const [grid, ...timing] = line.split('|')
      const cells = tokens(grid.trim())
      if (cells.length !== 4) {
        return <div className="memo-literal" key={i}>{line}</div>
      }
      return <div className="memo-line" key={i}>
        <span className="memo-grid">
          {cells.map((c, k) => {
            const index = (offset + i) * 4 + k
            if (sustained.has(index)) return <span key={k} className="memo-sustain" title="持续按住">H</span>
            if (c === '□' || c === '口') return <i key={k} />
            const marked = pink?.[index] === 'P'
            const end = ends.get(index)
            if (end) {
              const number = end.codePointAt(0) - 0x245f
              return <b key={k} className={marked ? 'memo-hold-end memo-pink' : 'memo-hold-end'} title="HOLD 终点"
                data-group={groups.get(end)}>{number >= 1 && number <= 20 ? number : end}</b>
            }
            const n = c.codePointAt(0) - 0x245f
            if (!isNote(c)) return <span key={k} className={marked ? 'memo-pink' : undefined}>{c}</span>
            return <b key={k} data-group={groups.get(c)} className={marked ? 'memo-pink' : counts[c] > 1 ? 'memo-chord' : undefined}>{n > 0 && n <= 20 ? n : c}</b>
          })}
        </span>
        {timing.length > 0 && <span className="memo-beat">{'|'}{tokens(timing.join('|')).map((token, j) =>
          isNote(token) ? <span key={j} data-group={groups.get(token)}>{token}</span> : token
        )}</span>}
      </div>
    })}
    {annotations?.map((note, i) => <p className="memo-annotation" key={i}>{note}</p>)}
  </div>
}

function Measure({ bar, pink }) {
  // Count the whole measure, excluding the timing column and hold releases.
  const counts = {}
  bar.rows.forEach((row, i) => {
    const grid = row.split('|', 1)[0]
    tokens(grid.trim()).forEach((note, k) => {
      if (!isNote(note) || bar.ends.has(i * 4 + k)) return
      counts[note] = (counts[note] ?? 0) + 1
    })
  })
  const panels = []
  for (let i = 0; i < bar.rows.length; i += 4) {
    panels.push(<Panel key={i} pink={pink} ends={bar.ends} sustained={bar.sustained} offset={i} annotations={bar.annotations[i / 4]} groups={bar.groups} counts={counts} rows={bar.rows.slice(i, i + 4)} />)
  }
  return <section className="memo-bar">
    <h3>{bar.number.padStart(3, '0')}</h3>
    <div>{panels}</div>
  </section>
}

export default function MemoDialog({ song, jacket, bpm, notes, onClose }) {
  const key = song.difficulty + ':' + song.title
  const source = memoSources[key]
  // Only the cosmos chart for 灼熱 uses position-specific pink markings.
  const pinkRows = source?.file === 'cosmos-3258' ? cosmosPink : null
  const page = source?.file ?? memos[key]
  const sourceUrl = source?.url ?? 'https://w.atwiki.jp/sonicy_memo/pages/' + page + '.html'
  const dialog = useRef(null)
  const scroll = useRef(null)
  const pinned = useRef(null)

  // Update only the matching notes, without re-rendering the full score.
  function showGroup(id) {
    const root = scroll.current
    for (const node of root.querySelectorAll('.memo-highlight')) {
      node.classList.remove('memo-highlight')
    }
    if (!id) return
    for (const node of root.querySelectorAll(`[data-group="${id}"]`)) {
      node.classList.add('memo-highlight')
    }
  }

  function previewGroup(event) {
    if (pinned.current || event.pointerType !== 'mouse') return
    const id = event.target.dataset.group
    if (!id || id === event.relatedTarget?.dataset?.group) return
    showGroup(event.type === 'pointerover' ? id : null)
  }

  function toggleGroup(event) {
    const id = event.target.dataset.group
    if (!id) return
    pinned.current = pinned.current === id ? null : id
    showGroup(pinned.current)
  }

  const [data, setData] = useState(null)

  const [raw, setRaw] = useState(false)
  const [attempt, retry] = useState(0)

  useEffect(() => {
    const el = dialog.current
    el.showModal()
    return () => el.close()
  }, [])

  useEffect(() => {
    if (!page) return
    const controller = new AbortController()
    fetch(import.meta.env.BASE_URL + 'memos/' + page + '.txt', { signal: controller.signal })
      .then(async response => {
        if (!response.ok || response.headers.get('content-type')?.includes('text/html')) throw Error()
        const text = await response.text()
        if (!text.trim()) throw Error()
        const bars = splitMeasures(text)
        if (!controller.signal.aborted) {
          setData({ text, bars })
          setRaw(!bars.length)
        }
      })
      .catch(() => { if (!controller.signal.aborted) setData({ error: true }) })
    return () => controller.abort()
  }, [page, attempt])

  const ready = data?.text
  return <dialog className="memo" ref={dialog} aria-labelledby="memo-title"
    onCancel={onClose} onClick={e => { if (e.target === dialog.current) onClose() }}>
    <div className="memo-shell">
      <header>
        <img src={jacket} alt="" />
        <div>
          <h2 id="memo-title">{song.title}</h2>
          <div className="memo-stats">
            <strong className={'tooltip-diff-' + song.difficulty.toLowerCase()}>{song.difficulty} {song.officialLevel}</strong>
            {bpm && <span>BPM {bpm}</span>}
            {notes && <span>{notes} NOTES</span>}
          </div>
        </div>
        <button className="memo-close" onClick={onClose} aria-label="关闭数字谱">×</button>
      </header>
      {ready && <div className="memo-tools">
        <b>数字谱</b>
        {!raw && data.bars.some(bar => bar.ends.size > 0) && <span className="memo-hold-key">HOLD 终点</span>}
        {!raw && <select aria-label="跳转小节" value="" onChange={e => {
          const bar = scroll.current.children[Number(e.target.value)]
          scroll.current.scrollTop += bar.getBoundingClientRect().top - scroll.current.getBoundingClientRect().top - 10
        }}>
          <option value="" disabled>跳转小节</option>
          {data.bars.map((bar,i) => <option key={i} value={i}>第 {bar.number} 小节</option>)}
        </select>}
        {data.bars.length > 0 && <button onClick={() => {
          scroll.current.scrollTop = 0
          pinned.current = null
          setRaw(!raw)
        }}>{raw ? '查看排版' : '查看原文'}</button>}
      </div>}
      {ready && source?.notice && <div className="memo-source-note">
        <span>{pinkRows && <strong className="memo-pink-label">极短 HOLD</strong>}{source.notice}</span>
        {memos[key] && <a href={import.meta.env.BASE_URL + 'memos/' + memos[key] + '.txt'}
          target="_blank" rel="noreferrer">对照旧谱 ↗</a>}
      </div>}
      {ready ? <div className={'memo-scroll' + (raw ? ' is-raw' : '')} ref={scroll} tabIndex={0}
        onPointerOver={previewGroup} onPointerOut={previewGroup} onClick={toggleGroup}>
        {raw ? <pre>{data.text}</pre> : data.bars.map((bar,i) => <Measure key={i} bar={bar} pink={pinkRows?.[bar.number]?.replaceAll(' ', '')} />)}
      </div> : <div className="memo-empty" role="status">
        {!page ? <><b>暂未收录数字谱</b><p>这首歌的 {song.difficulty} 谱面还没有数字谱。</p></>
          : data?.error ? <><b>数字谱加载失败</b><button onClick={() => { setData(null); retry(attempt + 1) }}>重新加载</button></>
          : '正在加载数字谱…'}
      </div>}
      {ready && <footer>
        <span>{raw ? '原始谱文' : '点按数字固定高亮，再点同组取消'}</span>
        <a href={sourceUrl} target="_blank" rel="noreferrer">{source?.label ?? 'sonicy_memo'} ↗</a>
      </footer>}
    </div>
  </dialog>
}
