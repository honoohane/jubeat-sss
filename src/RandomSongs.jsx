import { useRef, useState } from 'react'
import { useFilterPopup } from './RadarFilter'
import './RandomSongs.css'

const MAX_DRAW = 10

function shuffle(songs) {
  const list = [...songs]
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const temp = list[i]
    list[i] = list[j]
    list[j] = temp
  }
  return list
}

export default function RandomSongs({ anchor, setOpen, levels, songs, jacket, size, setSize }) {
  const panel = useRef(null)
  const results = useRef(null)
  const [order, setOrder] = useState(() => shuffle(songs))
  const [editing, setEditing] = useState(false)
  useFilterPopup(anchor, setOpen, panel)
  const [sort, setSort] = useState('random')
  const picks = order.slice(0, size)
  if (sort !== 'random') {
    const direction = sort.endsWith('asc') ? 1 : -1
    // The table lists custom ratings from 12.0++ down to 10.0--.
    const rank = sort.startsWith('custom')
      ? song => levels.indexOf(song.customLevel)
      : song => Number(song.officialLevel)
    picks.sort((a, b) => {
      if (sort.startsWith('official')) return direction * (rank(a) - rank(b))
      const x = rank(a), y = rank(b)
      const unknown = index => index < 0 || levels[index] === '未定'
      if (unknown(x) || unknown(y)) return Number(unknown(x)) - Number(unknown(y))
      return direction * (y - x)
    })
  }
  function change(value) {
    setEditing(value === '')
    if (value !== '') setSize(Math.max(1, Math.min(MAX_DRAW, Math.floor(Number(value)))))
  }
  return <section className="rf-panel random-panel" role="dialog" aria-label="随机选歌" ref={panel} tabIndex={-1}>
    <div className="rf-heading">
      <strong>随机选歌</strong>
      <div className="draw-size">
        <button aria-label="减少一首" disabled={size <= 1} onClick={() => change(size - 1)}>−</button>
        <input aria-label="抽取数量" type="number" inputMode="numeric" min="1" max={MAX_DRAW}
          value={editing ? '' : size} onFocus={e => e.target.select()} onBlur={() => setEditing(false)}
          onChange={e => change(e.target.value)} />
        <button aria-label="增加一首" disabled={size >= Math.min(MAX_DRAW, songs.length)} onClick={() => change(size + 1)}>+</button>
      </div>
      <select className="draw-sort" aria-label="排序" value={sort} onChange={event => {
        setSort(event.target.value)
        results.current.scrollTop = 0
      }}>
        <option value="random">抽取顺序</option>
        <option value="official-asc">难度 ↑</option>
        <option value="official-desc">难度 ↓</option>
        <option value="custom-asc">定数 ↑</option>
        <option value="custom-desc">定数 ↓</option>
      </select>
      <button className="rf-close" aria-label="关闭随机选歌" onClick={() => {
        setOpen(false)
        anchor.current.focus({ preventScroll: true })
      }}>×</button>
    </div>
    <ol ref={results}>
      {picks.map((song,i) => <li key={song.id}>
        <small>{String(i+1).padStart(2,'0')}</small>
        <img width="38" height="38" src={jacket(song)} alt="" />
        <div className="draw-info">
          <span title={song.title}>{song.title}</span>
          <div className="draw-official" data-diff={song.difficulty}>
            <b>{song.difficulty}</b>{song.officialLevel}
          </div>
        </div>
        <div className="draw-rating">
          <small>定数</small>
          {song.customLevel && song.customLevel !== '未定'
            ? <strong>{song.customLevel.replace(/[+-]+$/, '')}<sup>{song.customLevel.match(/[+-]+$/)?.[0]}</sup></strong>
            : <span>未定</span>}
        </div>
      </li>)}
    </ol>
    {!songs.length && <p>没有符合条件的歌曲，请放宽筛选范围。</p>}
    <div className="rf-footer">
      <span aria-live="polite">已抽 <strong>{picks.length}</strong> / {songs.length} 曲</span>
      <button disabled={songs.length < 2} onClick={() => {
        setOrder(shuffle(songs))
        results.current.scrollTop = 0
      }}>重新抽取</button>
    </div>
  </section>
}
