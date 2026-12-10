import { useEffect, useRef, useState } from 'react'
import { api, errorText, bookCoverUrl, coverUrl, streamUrl, type Track } from './api'
import { Sheet, useUi } from './Dialogs'
import { Icon } from './Icons'
import type { Repeat } from './queue'
import { AddToPlaylistSheet } from './AddToPlaylist'
import { QueueView } from './QueuePanel'
import { Cover } from './TrackList'
import { fmt } from './format'
import { SleepSheet, useSleepTimer } from './SleepTimer'

export const BOOK_SPEEDS = [0.75, 1, 1.25, 1.5, 2]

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
  // Chế độ sách (Thư phòng): tốc độ, vị trí nghe dở cần tua tới khi mở sách, và lưu tiến độ.
  book: { id: number; speed: number; cover?: number } | null
  resume: { trackId: number; pos: number } | null
  onProgress: (trackId: number, pos: number) => void
  onSpeed: (s: number) => void
}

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
  const [sleepOpen, setSleepOpen] = useState(false)
  const logged = useRef(false) // đã ghi lịch sử cho lần phát này chưa
  const retryAt = useRef(0)
  const retries = useRef(0) // số lần nạp lại luồng đang lỗi, về 0 khi tiếng đã chạy lại
  const pendingSeek = useRef(0) // vị trí cần tua tới khi tải xong bài (mở sách đang nghe dở)
  const savedAt = useRef(-1) // vị trí lần cuối đã lưu tiến độ sách
  const latest = useRef(p)
  latest.current = p
  const { toast } = useUi()
  const timer = useSleepTimer(() => audio.current?.pause(), toast)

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
    a.playbackRate = latest.current.book?.speed ?? 1
    const r = latest.current.resume
    pendingSeek.current = r && r.trackId === track.id ? r.pos : 0
    savedAt.current = -1
    timer.keepEndFor(track.id)
    logged.current = false
    retryAt.current = 0
    retries.current = 0
    setPos(0)
    if (!latest.current.hold) a.play().catch(() => setPlaying(false))
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: track.title,
        artist: track.owner_name,
        artwork: latest.current.book?.cover ? [{ src: bookCoverUrl(latest.current.book.id, latest.current.book.cover), sizes: '600x800', type: 'image/jpeg' }] : track.has_cover ? [{ src: coverUrl(track.id), sizes: '600x600', type: 'image/jpeg' }] : [],
      })
      const ms = navigator.mediaSession
      ms.setActionHandler('play', () => void a.play())
      ms.setActionHandler('pause', () => a.pause())
      ms.setActionHandler('previoustrack', () => latest.current.onPrev())
      ms.setActionHandler('nexttrack', () => latest.current.onNext())
      ms.setActionHandler('seekto', (d) => { if (typeof d.seekTime === 'number') a.currentTime = d.seekTime })
      const isBook = !!latest.current.book
      ms.setActionHandler('seekbackward', isBook ? () => { a.currentTime = Math.max(0, a.currentTime - 15) } : null)
      ms.setActionHandler('seekforward', isBook ? () => { a.currentTime = Math.min(a.duration || Infinity, a.currentTime + 15) } : null)
    }
  }, [track])

  // Đổi tốc độ trong khi nghe sách thì áp ngay.
  useEffect(() => {
    if (audio.current) audio.current.playbackRate = p.book?.speed ?? 1
  }, [p.book?.speed])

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
  const skip = (d: number) => {
    const a = audio.current
    if (!a) return
    a.currentTime = Math.max(0, Math.min(a.duration || Infinity, a.currentTime + d))
  }

  // Không lưu khi chưa tua tới chỗ cũ hoặc vừa nạp bài (0 giây), kẻo ghi đè vị trí đang nghe dở.
  const keepPlace = (id: number, t: number) => {
    if (!latest.current.book || pendingSeek.current > 0 || t < 1) return
    savedAt.current = t
    latest.current.onProgress(id, t)
  }

  const onTime = (a: HTMLAudioElement) => {
    const t = a.currentTime
    setPos(t)
    timer.check()
    const d = a.duration
    if ('mediaSession' in navigator && Number.isFinite(d) && d > 0) {
      try { navigator.mediaSession.setPositionState({ duration: d, position: Math.min(t, d), playbackRate: a.playbackRate }) } catch { /* trình duyệt cũ */ }
    }
    // Sách: lưu vị trí mỗi 5 giây. Nhạc: ghi lịch sử khi nghe đủ 30 giây hoặc nửa bài. Rớt mạng thì thử lại sau 15 giây.
    if (track && Math.abs(t - savedAt.current) >= 5) keepPlace(track.id, t)
    if (!latest.current.book && track && !logged.current && d > 0 && t >= Math.min(30, d / 2) && Date.now() >= retryAt.current) {
      logged.current = true
      api.addHistory(track.id).catch(() => {
        logged.current = false
        retryAt.current = Date.now() + 15000
      })
    }
  }

  const ended = () => {
    const a = audio.current
    if (timer.endsHere(track?.id)) return
    if (p.repeat === 'one' && a && !p.book) {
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
  // Luồng lỗi giữa chừng (thường sau khi tua): nạp lại đúng chỗ đang nghe, thử tối đa 3 lần rồi mới báo lỗi.
  const recover = () => {
    const a = audio.current
    if (!a || !track) return
    if (retries.current >= 3) return failed()
    retries.current += 1
    pendingSeek.current = a.currentTime
    a.src = streamUrl(track.id)
    a.load()
    if (playing) void a.play().catch(() => {})
  }

  const progress = dur ? Math.min(1, pos / dur) : 0
  const speed = p.book?.speed ?? 1
  const mark = () => {
    if (!p.book || !track || !audio.current) return
    const at = audio.current.currentTime
    api.addMark(p.book.id, { track_id: track.id, position_sec: at })
      .then(() => { toast(`Đã đánh dấu phút ${fmt(at)}.`); window.dispatchEvent(new Event('ncp:marks')) })
      .catch((e) => toast(errorText(e)))
  }
  const art = p.book?.cover ? bookCoverUrl(p.book.id, p.book.cover) : undefined // nghe sách thì hiện bìa sách
  const nextSpeed = BOOK_SPEEDS[(BOOK_SPEEDS.indexOf(speed) + 1) % BOOK_SPEEDS.length]

  return (
    <>
      <audio
        ref={audio}
        onPlay={() => { setPlaying(true); latest.current.onPlayed(); if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing' }}
        onPause={(e) => {
          setPlaying(false)
          if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'paused'
          if (track) keepPlace(track.id, e.currentTarget.currentTime)
        }}
        onTimeUpdate={(e) => onTime(e.currentTarget)}
        onLoadedMetadata={(e) => {
          const a = e.currentTarget
          setDur(a.duration)
          a.playbackRate = latest.current.book?.speed ?? 1
          if (pendingSeek.current > 0 && pendingSeek.current < a.duration) a.currentTime = pendingSeek.current
          pendingSeek.current = 0
        }}
        onEnded={ended}
        onPlaying={() => { retries.current = 0 }}
        onError={recover}
      />
      {track && (
        <div className="mini">
          <button className="mini-open" onClick={() => setOpen(true)} aria-label={`Mở trình phát: ${track.title}`}>
            <Cover track={track} size={44} image={art} />
            <span className="meta">
              <span className="name"><span className="clamp">{track.title}</span></span>
              <span className="muted clamp">{track.owner_name}</span>
            </span>
          </button>
          {p.book ? (
            <button className="ic skip" onClick={() => skip(-15)} aria-label="Lùi 15 giây">−15</button>
          ) : (
            <button className="ic q-open" onClick={() => setQueueOpen(true)} aria-label={`Hàng đợi, còn ${Math.max(0, p.queue.length - p.index - 1)} bài`}>
              <Icon.Queue />
              {p.queue.length - p.index - 1 > 0 && <span className="q-count">{Math.min(99, p.queue.length - p.index - 1)}</span>}
            </button>
          )}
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
              <span>{p.book ? 'Đang nghe sách' : 'Đang phát'}</span>
              <span className="np-spacer" />
            </header>
            <div className={art ? 'np-cover book' : 'np-cover'}><Cover track={track} size="100%" image={art} /></div>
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
            {p.book ? (
              <div className="np-ctrl">
                <button className="ic" onClick={prev} aria-label="Chương trước"><Icon.Prev /></button>
                <button className="ic skip" onClick={() => skip(-15)} aria-label="Lùi 15 giây">−15</button>
                <button className="ic big" onClick={toggle} aria-label={playing ? 'Tạm dừng' : 'Phát'}><PlayPause playing={playing} /></button>
                <button className="ic skip" onClick={() => skip(15)} aria-label="Tiến 15 giây">+15</button>
                <button className="ic" onClick={p.onNext} disabled={!p.canNext} aria-label="Chương sau"><Icon.Next /></button>
              </div>
            ) : (
              <div className="np-ctrl">
                <button className="ic" aria-pressed={p.shuffle} aria-label="Xáo trộn" onClick={p.onShuffle}><Icon.Shuffle /></button>
                <button className="ic" onClick={prev} aria-label="Bài trước"><Icon.Prev /></button>
                <button className="ic big" onClick={toggle} aria-label={playing ? 'Tạm dừng' : 'Phát'}><PlayPause playing={playing} /></button>
                <button className="ic" onClick={p.onNext} disabled={!p.canNext} aria-label="Bài sau"><Icon.Next /></button>
                <button className="ic" aria-pressed={p.repeat !== 'off'} aria-label={repeatLabel[p.repeat]} onClick={p.onRepeat}>
                  {p.repeat === 'one' ? <Icon.RepeatOne /> : <Icon.Repeat />}
                </button>
              </div>
            )}
            <div className="np-extra">
              {p.book && <button className="link" onClick={() => p.onSpeed(nextSpeed)} aria-label={`Tốc độ ${speed} lần, bấm để đổi`}>Tốc độ {speed}×</button>}
              {p.book && <button className="link" onClick={mark}>Đánh dấu</button>}
              <button className="link" aria-haspopup="dialog" onClick={() => setQueueOpen(true)}>
                {p.book ? 'Mục lục' : 'Hàng đợi'} ({p.queue.length})
              </button>
              {!p.book && <button className="link" aria-haspopup="dialog" onClick={() => setPlOpen(true)}>Playlist</button>}
              <button className="link" aria-pressed={timer.sleepAt !== null || timer.sleepEnd === track.id} onClick={() => setSleepOpen(true)}>
                Hẹn giờ{timer.sleepAt !== null ? ` · ${fmt(timer.sleepLeft)}` : timer.sleepEnd === track.id ? ' · hết bài' : ''}
              </button>
            </div>
          </div>
        )}
      </Sheet>

      {plOpen && track && <AddToPlaylistSheet track={track} onClose={() => setPlOpen(false)} />}

      <Sheet open={queueOpen} onClose={() => setQueueOpen(false)} title={p.book ? 'Mục lục' : 'Hàng đợi'}>
        <div className="sheet-body">
          <h3 className="sheet-title">{p.book ? 'Mục lục' : 'Hàng đợi'}</h3>
          {p.book ? (
            <ol className="chapters">
              {p.queue.map((t, i) => (
                <li key={t.id} className="chapter" data-on={i === p.index ? '1' : undefined}>
                  <button className="chapter-play" aria-current={i === p.index ? 'true' : undefined} onClick={() => { p.onJump(i); setQueueOpen(false) }}>
                    <span className="num">{i + 1}</span>
                    <span className="clamp">{t.title}</span>
                  </button>
                </li>
              ))}
            </ol>
          ) : (
            <QueueView list={p.queue} index={p.index} upNext={p.upNext} onJump={p.onJump} onRemove={p.onRemove} onReorder={p.onReorder} onPromote={p.onPromote} onClearUp={p.onClearUp} />
          )}
        </div>
      </Sheet>

      <SleepSheet open={sleepOpen} onClose={() => setSleepOpen(false)} timer={timer} currentId={track?.id ?? null} toast={toast} />
    </>
  )
}
