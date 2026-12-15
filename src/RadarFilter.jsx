import { useLayoutEffect, useRef, useState } from 'react'
import { axes, max, noMinimums } from './radarRanges'
import './RadarFilter.css'

const directions = axes.map((_, i) => [Math.sin(i * Math.PI / 3), -Math.cos(i * Math.PI / 3)])
// Separate the six handles at zero so each remains draggable.
const inner = 26
const outer = 99
function point(value, axis) {
  const distance = inner + value / max * (outer - inner)
  return directions[axis].map(component => component * distance)
}
const labels = [[50,'24px'],[90,'31%'],[90,'69%'],[50,'calc(100% - 24px)'],[10,'69%'],[10,'31%']]

export function useFilterPopup(anchor, setOpen, panel) {
  useLayoutEffect(() => {
    const button = anchor.current
    const popup = panel.current
    function position() {
      const rect = button.getBoundingClientRect()
      const width = document.documentElement.clientWidth
      const height = window.innerHeight
      const gap = 10
      const left = Math.min(rect.right - popup.offsetWidth, width - gap - popup.offsetWidth)
      const below = rect.bottom + gap
      const above = rect.top - gap - popup.offsetHeight
      const top = below + popup.offsetHeight <= height - gap ? below
        : above >= gap ? above : (height - popup.offsetHeight) / 2
      popup.style.left = Math.max(gap, width < 480 ? (width - popup.offsetWidth) / 2 : left) + 'px'
      popup.style.top = Math.max(gap, top) + 'px'
    }
    function dismiss(event) {
      if (!button.contains(event.target) && !popup.contains(event.target)) setOpen(false)
    }
    function escape(event) {
      if (event.key === 'Escape') {
        setOpen(false)
        button.focus({ preventScroll: true })
      }
    }
    position()
    const observer = new ResizeObserver(position)
    observer.observe(popup)
    popup.focus({ preventScroll: true })
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    document.addEventListener('keydown', escape)
    window.addEventListener('resize', position)
    window.addEventListener('scroll', position)
    return () => {
      observer.disconnect()
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
      document.removeEventListener('keydown', escape)
      window.removeEventListener('resize', position)
      window.removeEventListener('scroll', position)
    }
  }, [anchor, setOpen])
}

export default function RadarFilter({ anchor, setOpen, minimums, onChange, count }) {
  const panel = useRef(null)
  const drag = useRef(null)
  const [active, setActive] = useState(null)
  const [empty, setEmpty] = useState(null)

  useFilterPopup(anchor, setOpen, panel)

  function change(axis, value) {
    const next = Math.max(0, Math.min(max, Math.round(value)))
    onChange(prev => prev[axis] === next ? prev : prev.map((v,i) => i === axis ? next : v))
  }

  function track(event) {
    if (event.type === 'pointermove' && !drag.current) return
    const svg = event.currentTarget
    const {x,y} = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse())
    const distances = directions.map(([dx,dy]) => dx*x + dy*y)
    if (event.type === 'pointerdown') {
      if (drag.current || event.button !== 0 || Math.hypot(x,y) < 9) return
      const axis = distances.indexOf(Math.max(...distances))
      svg.setPointerCapture(event.pointerId)
      setActive(axis)
      drag.current = {axis, id: event.pointerId}
    }
    if (drag.current?.id !== event.pointerId) return
    const {axis} = drag.current
    change(axis, (distances[axis] - inner) * max / (outer - inner))
  }

  return <section ref={panel} role="dialog" tabIndex={-1} className="rf-panel" id="radar-filter" aria-label="雷达筛选">
    <div className="rf-heading">
      <strong>雷达下限</strong>
      <button type="button" className="rf-close" aria-label="关闭雷达筛选"
        onClick={() => { setOpen(false); anchor.current.focus({ preventScroll: true }) }}>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M3 3L13 13M13 3L3 13" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/>
        </svg>
      </button>
    </div>
    <div className="rf-chart">
      <svg className="rf-plot" viewBox="-164 -138 328 276" aria-hidden="true"
        onPointerDown={track} onPointerMove={track}
        onLostPointerCapture={() => { drag.current = null; setActive(null) }}>
        <defs>
          <radialGradient id="rf-gold" gradientUnits="userSpaceOnUse" cx="0" cy="0" r={outer}>
            <stop stopColor="#ffe28c"/>
            <stop offset="1" stopColor="#f6a01a"/>
          </radialGradient>
        </defs>
        {[max,150,100,50,0].map(value =>
          <polygon key={value} points={axes.map((_,i) => point(value,i)).join(' ')} fill={value === max ? '#e9edfb' : 'none'}
            stroke={value === max ? '#95a5c5' : '#c6d0e4'}/>)}
        {directions.map(([dx,dy],i) =>
          <line key={i} x1={dx*inner} y1={dy*inner} x2={dx*outer} y2={dy*outer}
            stroke={active === i ? '#d18913' : '#b8c4dc'} strokeWidth={active === i ? 2 : 1}/>)}
        <polygon points={minimums.map(point).join(' ')} stroke="#d78a0a" strokeWidth="2"
          strokeLinejoin="round" fill="url(#rf-gold)" fillOpacity=".68"/>
        {[50,100,150,max].map(value => {
          const radius = inner + value / max * (outer - inner)
          return <text className="rf-tick" key={value} x={radius * .433} y={-radius * .75}>{value}</text>
        })}
        {minimums.map((value,i) => {
          const [cx,cy] = point(value,i)
          return <circle key={i} cx={cx} cy={cy} r={active === i ? 8 : 6} fill="#fff8d5" stroke="#d48400" strokeWidth="2.5"/>
        })}
      </svg>
      {axes.map((name,i) => <label key={name} data-current={active === i || minimums[i] > 0} style={{left:labels[i][0]+'%',top:labels[i][1]}}>
        {name}
        <input type="number" inputMode="numeric" min="0" max={max} step="1"
          aria-label={name+' 下限'} title={name+' 最低值（0–200）'}
          value={empty === i ? '' : minimums[i]}
          onFocus={e => {setActive(i); e.target.select()}}
          onChange={e => {
            setEmpty(e.target.value === '' ? i : null)
            change(i, Number(e.target.value))
          }}
          onBlur={() => {setEmpty(null); setActive(null)}}
          onKeyDown={e => {if (e.key === 'Enter') e.currentTarget.blur()}}/>
      </label>)}
    </div>
    <div className="rf-footer">
      <span aria-live="polite">匹配 <strong>{count}</strong> 曲</span>
      <button type="button" onClick={() => onChange(noMinimums)} disabled={!minimums.some(Boolean)}>
        重置雷达
      </button>
    </div>
  </section>
}
