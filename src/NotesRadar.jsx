import { useId } from 'react'
import './NotesRadar.css'

// BEMANIWiki U'nit TIME・NOTES RADER, 2026-12-15. The wiki calls HAND-TRIP "TRIP".
// Source: 'https://bemaniwiki.com/?jubeat+U%27nit/TIME%E3%83%BBNOTES+RADER%E3%83%AA%E3%82%B9%E3%83%88'
const axes = ['NOTES', 'PEAK', 'SLIDE', 'HAND-TRIP', 'HOLD', 'CHORD']
const labels = [[98,10],[171,44],[171,102],[98,141],[25,102],[25,44]]
const max = 200
const size = 49

function point(value, i) {
  const angle = i * Math.PI / 3
  const radius = size * value / max
  return [98 + radius * Math.sin(angle), 78 - radius * Math.cos(angle)]
}

export default function NotesRadar({ values }) {
  const gradientId = useId()
  const paint = `url(#${gradientId})`
  const valueColor = ratio => `hsl(${53 - 17 * ratio} 100% ${82 - 22 * ratio}%)`
  const points = values.map(point)
  return <svg className="radar-card" viewBox="0 0 196 156" role="img"
    aria-label={axes.map((name, i) => name + ' ' + values[i]).join(', ')}>
    <defs>
      <radialGradient id={gradientId} gradientUnits="userSpaceOnUse" cx="98" cy="78" r={size}>
        <stop stopColor="#fff6a4" />
        <stop offset=".5" stopColor="#ffda51" />
        <stop offset="1" stopColor="#e38b12" />
      </radialGradient>
    </defs>
    {[max, 150, 100, 50].map(level =>
      <polygon key={level} points={axes.map((_, i) => point(level, i)).join(' ')}
        stroke="#c0c7df" strokeOpacity={level === max ? .39 : .17} fill="none" />
    )}
    {axes.map((name, i) => {
      const [x, y] = point(max, i)
      return <line key={name} x1="98" y1="78" x2={x} y2={y} stroke="#c0c7df" opacity=".24" />
    })}
    <polygon points={points.join(' ')} fill={paint} fillOpacity=".64"
      stroke={paint} strokeWidth="2" strokeLinejoin="round" />
    {points.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.4" fill={paint} />)}
    {labels.map(([x, y], i) =>
      <text key={axes[i]} x={x} y={y} textAnchor="middle">
        {axes[i]}<tspan x={x} dy="13" style={{fill: valueColor(values[i] / max)}}>{values[i]}</tspan>
      </text>
    )}
  </svg>
}
