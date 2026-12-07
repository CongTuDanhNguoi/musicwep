import { useEffect, useRef, useState } from 'react'
import { api, coverUrl, streamUrl, type Track } from './api'
import { Sheet, useUi } from './Dialogs'
import { Icon } from './Icons'
import type { Repeat } from './queue'
import { AddToPlaylistSheet } from './AddToPlaylist'
import { QueueView } from './QueuePanel'
import { Cover } from './TrackList'

type Props = {
  track: Track | null
  queue: Track[]
  index: number
  repeat: Repeat
  shuffle: boolean
  canPrev: boolean
  canNext: boolean
  onPrev: () => void
  onNext: () => void
  upNext: number
  onJump: (i: number) => void
  onRemove: (i: number) => void
  onReorder: (from: number, to: number) => void
  onPromote: (i: number) => void
  onClearUp: () => void
  hold: boolean // vừa khôi phục hàng đợi sau khi tải lại trang: chưa tự phát
  onPlayed: () => void
  onShuffle: () => void
  onRepeat: () => void
}

const fmt = (s: number) => (Number.isFinite(s) && s >= 0 ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00')
const repeatLabel = { off: 'Lặp: tắt', all: 'Lặp: tất cả', one: 'Lặp: một bài' } as const

function PlayPause({ playing }: { playing: boolean }) {
  return (
    <span className="pp" data-on={playing ? '1' : undefined}>
      <span className="pp-play"><Icon.Play /></span>
      <span className="pp-pause"><Icon.Pause /></span>
    </span>
  )
}

export function Player(p: Props) {
  const { track } = p
  const audio = useRef<HTMLAudioElement>(null)
  const [playing, setPlaying] = useState(false)
  const [pos, setPos] = useState(0)
  const [dur, setDur] = useState(0)
  const [open, setOpen] = useState(false)
  const [queueOpen, setQueueOpen] = useState(false)
  const [plOpen, setPlOpen] = useState(false)
  const logged = useRef(false) // đã ghi lịch sử cho lần phát này chưa
  const retryAt = useRef(0)
  const latest = useRef(p)
  latest.current = p
  const { toast } = useUi()
  // Hẹn giờ tắt: tắt sau N phút (mốc thời gian) hoặc khi hết bài đang phát.
  const [sleepOpen, setSleepOpen] = useState(false)
  const [customMin, setCustomMin] = useState('')
  const [sleepAt, setSleepAt] = useState<number | null>(null)
  const [sleepEnd, setSleepEnd] = useState<number | null>(null) // id bài mà hẹn giờ sẽ dừng ở cuối
  const [now, setNow] = useState(Date.now())
  const sleepRef = useRef({ at: null as number | null, end: false, toast })
  sleepRef.current = { at: sleepAt, end: sleepEnd !== null, toast }

  // Đổi bài thì tự phát. Thẻ <audio> luôn nằm ngoài vùng đổi trang và ngoài hộp thoại nên không bị ngắt.
  useEffect(() => {
    const a = audio.current
    if (!a) return
    if (!track) {
      a.pause()
      a.removeAttribute('src')
      a.load()
      setOpen(false)
      setPos(0)
      setDur(0)
      return
    }
    a.src = streamUrl(track.id)
    setSleepEnd((id) => (id === track.id ? id : null))
    logged.current = false
    retryAt.current = 0
    setPos(0)
    if (!latest.current.hold) a.play().catch(() => setPlaying(false))
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.owner_name,
        artwork: track.has_cover ? [{ src: coverUrl(track.id), sizes: '600x600', type: 'image/jpeg' }] : [],
      })
      const ms = navigator.mediaSession
      ms.setActionHandler('play', () => void a.play())
      ms.setActionHandler('pause', () => a.pause())
      ms.setActionHandler('previoustrack', () => latest.current.onPrev())
      ms.setActionHandler('nexttrack', () => latest.current.onNext())
      ms.setActionHandler('seekto', (d) => { if (typeof d.seekTime === 'number') a.currentTime = d.seekTime })
    }
  }, [track])

  const stopBySleep = () => {
    audio.current?.pause()
    setSleepAt(null)
    setSleepEnd(null)
    sleepRef.current.toast('Đã tắt nhạc theo hẹn giờ.')
  }
  const checkSleep = () => {
    const at = sleepRef.current.at
    if (at !== null && Date.now() >= at) stopBySleep()
  }
  useEffect(() => {
    if (sleepAt === null) return
    const id = setInterval(() => { setNow(Date.now()); checkSleep() }, 1000)
    return () => clearInterval(id)
  }, [sleepAt])

  const setTimer = (minutes: number) => {
    setNow(Date.now())
    setSleepEnd(null)
    setSleepAt(Date.now() + minutes * 60000)
    setSleepOpen(false)
    toast(`Sẽ tắt nhạc sau ${minutes} phút.`)
  }
  const setTimerEnd = () => {
    setSleepAt(null)
    setSleepEnd(track?.id ?? null)
    setSleepOpen(false)
    toast('Sẽ tắt nhạc khi hết bài này.')
  }
  const clearTimer = () => {
    setSleepAt(null)
    setSleepEnd(null)
    setSleepOpen(false)
    toast('Đã tắt hẹn giờ.')
  }
  const sleepLeft = sleepAt === null ? 0 : Math.max(0, Math.ceil((sleepAt - now) / 1000))

  // CSS đọc thuộc tính này để chạy equalizer và đĩa xoay, nên không phải render lại danh sách.
  useEffect(() => {
    document.documentElement.toggleAttribute('data-playing', playing)
    return () => document.documentElement.removeAttribute('data-playing')
  }, [playing])

  const toggle = () => {
    const a = audio.current
    if (!a) return
    if (a.paused) void a.play()
    else a.pause()
  }
  const prev = () => {
    const a = audio.current
    if (a && a.currentTime > 3) a.currentTime = 0
    else if (p.canPrev) p.onPrev()
  }
  const seek = (v: number) => { if (audio.current) audio.current.currentTime = v }

  const onTime = (a: HTMLAudioElement) => {
    const t = a.currentTime
    setPos(t)
    checkSleep()
    const d = a.duration
    if ('mediaSession' in navigator && Number.isFinite(d) && d > 0) {
      try { navigator.mediaSession.setPositionState({ duration: d, position: Math.min(t, d), playbackRate: a.playbackRate }) } catch { /* trình duyệt cũ */ }
    }
    // Ghi lịch sử khi nghe đủ 30 giây hoặc nửa bài (cái nào ngắn hơn). Rớt mạng thì thử lại sau 15 giây.
    if (track && !logged.current && d > 0 && t >= Math.min(30, d / 2) && Date.now() >= retryAt.current) {
      logged.current = true
      api.addHistory(track.id).catch(() => {
        logged.current = false
        retryAt.current = Date.now() + 15000
      })
    }
  }

  const ended = () => {
    const a = audio.current
    if (sleepEnd !== null && sleepEnd === track?.id) {
      stopBySleep()
      return
    }
    if (p.repeat === 'one' && a) {
      a.currentTime = 0
      void a.play()
    } else if (p.canNext) p.onNext()
    else setPlaying(false)
  }

  const failed = () => {
    setPlaying(false)
    toast('Không phát được bài này.')
    if (p.canNext) setTimeout(() => latest.current.onNext(), 1200)
  }

  const progress = dur ? Math.min(1, pos / dur) : 0

  return (
    <>
      <audio
        ref={audio}
        onPlay={() => { setPlaying(true); latest.current.onPlayed(); if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing' }}
        onPause={() => { setPlaying(false); if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused' }}
        onTimeUpdate={(e) => onTime(e.currentTarget)}
        onLoadedMetadata={(e) => setDur(e.currentTarget.duration)}
        onEnded={ended}
        onError={() => track && failed()}
      />
      {track && (
        <div className="mini">
          <button className="mini-open" onClick={() => setOpen(true)} aria-label={`Mở trình phát: ${track.title}`}>
            <Cover track={track} size={44} />
            <span className="meta">
              <span className="name"><span className="clamp">{track.title}</span></span>
              <span className="muted clamp">{track.owner_name}</span>
            </span>
          </button>
          <button className="ic q-open" onClick={() => setQueueOpen(true)} aria-label={`Hàng đợi, còn ${Math.max(0, p.queue.length - p.index - 1)} bài`}>
            <Icon.Queue />
            {p.queue.length - p.index - 1 > 0 && <span className="q-count">{Math.min(99, p.queue.length - p.index - 1)}</span>}
          </button>
          <button className="ic play" onClick={toggle} aria-label={playing ? 'Tạm dừng' : 'Phát'}><PlayPause playing={playing} /></button>
          <button className="ic" onClick={p.onNext} disabled={!p.canNext} aria-label="Bài sau"><Icon.Next /></button>
          <span className="mini-bar" style={{ transform: `scaleX(${progress})` }} aria-hidden="true" />
        </div>
      )}

      <Sheet open={open && !!track} onClose={() => setOpen(false)} title="Đang phát" variant="full">
        {track && (
          <div className="np">
            <header>
              <button className="ic" onClick={() => setOpen(false)} aria-label="Thu nhỏ trình phát"><Icon.Down /></button>
              <span>Đang phát</span>
              <span className="np-spacer" />
            </header>
            <div className="np-cover"><Cover track={track} size="100%" /></div>
            <div className="np-info">
              <h2 className="np-title">{track.title}</h2>
              <p className="muted">{track.owner_name}</p>
            </div>
            <div className="np-seek">
              <span className="muted time">{fmt(pos)}</span>
              <input
                type="range" min={0} max={dur || 0} step={1} value={Math.min(pos, dur || 0)}
                onChange={(e) => seek(Number(e.target.value))}
                aria-label="Vị trí bài hát" aria-valuetext={`${fmt(pos)} trên ${fmt(dur)}`}
              />
              <span className="muted time">-{fmt(Math.max(0, dur - pos))}</span>
            </div>
            <div className="np-ctrl">
              <button className="ic" aria-pressed={p.shuffle} aria-label="Xáo trộn" onClick={p.onShuffle}><Icon.Shuffle /></button>
              <button className="ic" onClick={prev} aria-label="Bài trước"><Icon.Prev /></button>
              <button className="ic big" onClick={toggle} aria-label={playing ? 'Tạm dừng' : 'Phát'}><PlayPause playing={playing} /></button>
              <button className="ic" onClick={p.onNext} disabled={!p.canNext} aria-label="Bài sau"><Icon.Next /></button>
              <button className="ic" aria-pressed={p.repeat !== 'off'} aria-label={repeatLabel[p.repeat]} onClick={p.onRepeat}>
                {p.repeat === 'one' ? <Icon.RepeatOne /> : <Icon.Repeat />}
              </button>
            </div>
            <div className="np-extra">
              <button className="link" aria-haspopup="dialog" onClick={() => setQueueOpen(true)}>
                Hàng đợi ({p.queue.length})
              </button>
              <button className="link" aria-haspopup="dialog" onClick={() => setPlOpen(true)}>Playlist</button>
              <button className="link" aria-pressed={sleepAt !== null || sleepEnd === track.id} onClick={() => setSleepOpen(true)}>
                Hẹn giờ{sleepAt !== null ? ` · ${fmt(sleepLeft)}` : sleepEnd === track.id ? ' · hết bài' : ''}
              </button>
            </div>
          </div>
        )}
      </Sheet>

      {plOpen && track && <AddToPlaylistSheet track={track} onClose={() => setPlOpen(false)} />}

      <Sheet open={queueOpen} onClose={() => setQueueOpen(false)} title="Hàng đợi">
        <div className="sheet-body">
          <h3 className="sheet-title">Hàng đợi</h3>
          <QueueView list={p.queue} index={p.index} upNext={p.upNext} onJump={p.onJump} onRemove={p.onRemove} onReorder={p.onReorder} onPromote={p.onPromote} onClearUp={p.onClearUp} />
        </div>
      </Sheet>

      <Sheet open={sleepOpen} onClose={() => setSleepOpen(false)} title="Hẹn giờ tắt nhạc">
        <div className="sheet-body">
          <h3 className="sheet-title">Hẹn giờ tắt nhạc</h3>
          <p className="muted">Nhạc sẽ tự dừng, không phát bài tiếp theo.</p>
          <div className="sleep-grid">
            {[15, 30, 45, 60].map((m) => (
              <button key={m} className="btn" onClick={() => setTimer(m)}>{m} phút</button>
            ))}
          </div>
          <form className="sleep-custom" onSubmit={(e) => {
            e.preventDefault()
            const n = Math.round(Number(customMin))
            if (!Number.isFinite(n) || n < 1 || n > 720) toast('Nhập số phút từ 1 đến 720.')
            else setTimer(n)
          }}>
            <label>
              Nhập số phút
              <input type="number" inputMode="numeric" min={1} max={720} step={1} value={customMin} onChange={(e) => setCustomMin(e.target.value)} placeholder="ví dụ 20" />
            </label>
            <button className="btn primary">Hẹn giờ</button>
          </form>
          <button className="item" onClick={setTimerEnd}>Khi hết bài này</button>
          {(sleepAt !== null || sleepEnd !== null) && <button className="item danger" onClick={clearTimer}>Tắt hẹn giờ</button>}
        </div>
      </Sheet>
    </>
  )
}
