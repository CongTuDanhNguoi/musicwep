import type { ReactNode } from 'react'
import { coverUrl, type Track } from './api'
import { Icon } from './Icons'
import { RowMenu } from './RowMenu'

// Ảnh mặc định khi bài không có hình bìa: trăng và núi, chỉ dùng màu trong bảng. Vị trí trăng đổi theo id.
function DefaultArt({ id }: { id: number }) {
  const moonX = [31, 17, 25][id % 3]
  return (
    <svg viewBox="0 0 48 48" width="100%" height="100%" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice">
      <rect width="48" height="48" fill="#1B2328" />
      <circle cx={moonX} cy="15" r="6" fill="#EFE3C8" />
      <path d="M0 36 L12 26 L22 33 L34 24 L48 34 V48H0Z" fill="#4F5D3A" />
      <path d="M0 42 L16 35 L30 41 L48 36 V48H0Z" fill="#10161A" />
    </svg>
  )
}

export function Cover({ track, size = 48 }: { track: Pick<Track, 'id' | 'has_cover'>; size?: number | string }) {
  const s = typeof size === 'number' ? size + 'px' : size
  return (
    <span className="cover" style={{ width: s, height: s }}>
      {track.has_cover ? <img src={coverUrl(track.id)} alt="" loading="lazy" /> : <DefaultArt id={track.id} />}
    </span>
  )
}

function Eq() {
  return <span className="eq" aria-hidden="true"><i /><i /><i /></span>
}

export function TrackRow({ track, now, onPlay }: { track: Track; now: boolean; onPlay: () => void }) {
  return (
    <button className={'row' + (now ? ' now' : '')} onClick={onPlay} aria-current={now ? 'true' : undefined} aria-label={`Phát ${track.title}, ${track.owner_name}${now ? ', đang phát' : ''}`}>
      <Cover track={track} />
      <span className="meta">
        <span className="name">{track.title}{now && <Eq />}</span>
        <span className="muted sub">
          {track.owner_name}
          {track.mine && (track.visibility === 'private' ? <span className="badge"><Icon.Lock /> Riêng tư</span> : <span className="badge">Công khai</span>)}
        </span>
      </span>
    </button>
  )
}

export function Skeleton({ rows = 4 }: { rows?: number }) {
  return (
    <ul className="tracks" aria-busy="true" aria-label="Đang tải">
      {Array.from({ length: rows }, (_, i) => (
        <li key={i} className="skel-row"><span className="skel sq" /><span className="skel-lines"><span className="skel l1" /><span className="skel l2" /></span></li>
      ))}
    </ul>
  )
}

type Props = {
  title: string
  tracks: Track[]
  loaded: boolean
  empty: ReactNode
  currentId: number | null
  onPlay: (index: number) => void
  onChanged: () => Promise<void>
}

export function TrackList({ title, tracks, loaded, empty, currentId, onPlay, onChanged }: Props) {
  return (
    <section className="paper view">
      <h2>{title}</h2>
      {!loaded && <Skeleton />}
      {loaded && tracks.length === 0 && empty}
      {loaded && tracks.length > 0 && (
        <ul className="tracks">
          {tracks.map((t, i) => (
            <li key={t.id} className={t.id === currentId ? 'now' : ''}>
              <TrackRow track={t} now={t.id === currentId} onPlay={() => onPlay(i)} />
              <RowMenu track={t} onChanged={onChanged} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export function Empty({ title, text, action, onAction }: { title: string; text: string; action?: string; onAction?: () => void }) {
  return (
    <div className="empty">
      <span className="cover" style={{ width: 72, height: 72 }}><DefaultArt id={1} /></span>
      <p className="empty-title">{title}</p>
      <p className="muted">{text}</p>
      {action && <button className="btn primary" onClick={onAction}>{action}</button>}
    </div>
  )
}
