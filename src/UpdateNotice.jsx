import { useEffect, useRef } from 'react'
import './UpdateNotice.css'

const date = '2026-12-17'
const version = date.replaceAll('-', '')
const seenKey = 'jubeat.lv10.update.' + version
const siteUrl = 'https://honoohane.github.io/jubeat-sss/'

export function MigrationNotice({ banner = false }) {
  return <aside className={banner ? 'migration-banner' : 'migration-card'}>
    <strong>难易度表新网址</strong>
    <p>群友反映旧网址在国内被墙了，得开 VPN 才能访问。以后统一迁徙到以下新地址：</p>
    <a href={siteUrl}>{siteUrl}</a>
  </aside>
}

const updates = [
  {
    title: "新增 jubeat U'nit 官方谱面雷达",
    detail: '在歌曲信息卡中查看六项谱面数值。',
    icon: <><path d="M12 2 21 7v10l-9 5-9-5V7Z"/><path d="m12 5 6 4-2 5-4 5-6-4 3-6Z" fill="currentColor" fillOpacity=".25"/></>
  },
  {
    title: '新增数字谱查看功能',
    detail: '点击封面即可查看数字谱。',
    icon: <>{Array.from({ length: 16 }, (_, i) => <rect key={i} x={2.5+i%4*5} y={2.5+Math.floor(i/4)*5}
      width="3.5" height="3.5" rx=".7" stroke="none" fill="currentColor" opacity={[2,5,6,8,11,13].includes(i) ? 1 : .25}/>)}</>
  },
  {
    title: '新增随机选歌',
    detail: '从当前筛选结果中随机抽取 1～10 首歌。',
    icon: <path d="M3 5h2c6 0 8 14 14 14h2m-3-3 3 3-3 3M3 19h2c2 0 3-1 5-4m4-6c2-3 3-4 5-4h2m-3-3 3 3-3 3"/>
  },
  {
    title: '音乐魔方曲库更新至 20261215 版本',
    detail: '新增 Sephirot、Our Faith、STERLING SILVER 和 AI。',
    icon: <><path d="M10 17V5l11-2v12M10 9l11-2"/><ellipse cx="6.5" cy="18" rx="3.5" ry="3"/><ellipse cx="17.5" cy="16" rx="3.5" ry="3"/></>
  }
]

export default function UpdateNotice() {
  const dialog = useRef(null)

  useEffect(() => {
    const el = dialog.current
    if (el.open) return
    for (const storage of ['localStorage', 'sessionStorage']) {
      try {
        if (window[storage].getItem(seenKey)) return
        window[storage].setItem(seenKey, '1')
        break
      } catch {
        // Fall back to session storage if persistent storage is blocked.
      }
    }
    el.showModal()
  }, [])

  return <>
    <button className="title-version" aria-haspopup="dialog" onClick={() => dialog.current.showModal()}>
      ver. {version}　<span>更新一览 ›</span>
    </button>
    <dialog className="update-notice" ref={dialog} aria-labelledby="update-heading"
      onClick={e => { if (e.target === dialog.current) dialog.current.close() }}>
      <div className="update-body">
        <header>
          <p>JUBEAT　/　LV.10 SSS</p>
          <h2 id="update-heading">更新一览</h2>
          <time dateTime={date}>{date.replaceAll('-', '.')}</time>
        </header>
        <MigrationNotice />
        <time className="previous-update" dateTime="2026-12-15">2026.12.15</time>
        <ul>
          {updates.map(({ title, detail, icon }) => <li key={title}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{icon}</svg>
            <div><h3>{title}</h3><p>{detail}</p></div>
          </li>)}
        </ul>
        <form method="dialog"><button>我知道了</button></form>
      </div>
    </dialog>
  </>
}
