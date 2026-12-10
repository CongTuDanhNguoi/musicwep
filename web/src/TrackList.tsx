import type { ReactNode } from 'react'
import { coverUrl, type Track } from './api'
import { Icon } from './Icons'
import hien from './art/bach-cau-hien.webp'
import ho from './art/ho-trang.webp'
import { useQueue } from './QueueCtx'
import { RowMenu } from './RowMenu'

// Nút "+" cuối dòng: thêm bài vào hàng đợi bằng một lần bấm.
export function QuickAdd({ track }: { track: Track }) {
  const { enqueue } = useQueue()
  return <button className="more" onClick={() => enqueue(track)} aria-label={`Thêm "${track.title}" vào hàng đợi`}><Icon.Plus /></button>
}

// Ảnh mặc định khi bài không có hình bìa: trăng pixel trên núi. Vị trí trăng đổi theo id.
// Khung vuông cắt từ tranh hồ trăng: trăng, lầu chính, thuỷ đình, hoa sen, đèn trời, cầu.
const CROPS = ['385 55 175 175', '670 190 250 250', '100 260 230 230', '985 585 170 170', '770 40 220 220', '985 350 220 220']

function DefaultArt({ id }: { id: number }) {
  return (
    <svg viewBox={CROPS[id % CROPS.length]} width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <image href={ho} width="1344" height="756" />
    </svg>
  )
}

export function Cover({ track, size = 48, image }: { track: Pick<Track, 'id' | 'has_cover'>; size?: number | string; image?: string }) {
  const s = typeof size === 'number' ? size + 'px' : size
  return (
    <span className={image ? 'cover book-art' : 'cover'} style={{ width: s, height: s }}>
      {image || track.has_cover ? <img src={image ?? coverUrl(track.id)} alt="" loading="lazy" /> : <DefaultArt id={track.id} />}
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
        <span className="name"><span className="clamp" title={track.title}>{track.title}</span>{now && <Eq />}</span>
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
              <QuickAdd track={t} />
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
      <img src={hien} width="280" height="280" alt="" className="mascot painting" />
      <p className="empty-title">{title}</p>
      <p className="muted">{text}</p>
      {action && <button className="btn primary" onClick={onAction}>{action}</button>}
    </div>
  )
}
