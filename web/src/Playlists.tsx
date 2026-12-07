import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { api, errorText, type PlaylistDetail, type PlaylistSummary, type Track } from './api'
import { useUi } from './Dialogs'
import { useQueue } from './QueueCtx'
import { Empty, QuickAdd, Skeleton, TrackRow } from './TrackList'

type Props = { currentId: number | null; onPlay: (list: Track[], i: number) => void }

export function Playlists({ currentId, onPlay }: Props) {
  const [lists, setLists] = useState<PlaylistSummary[] | null>(null)
  const [openId, setOpenId] = useState<number | null>(null)
  const [name, setName] = useState('')
  const { toast } = useUi()

  const load = useCallback(async () => {
    try {
      setLists(await api.playlists())
    } catch (e) {
      toast(errorText(e))
    }
  }, [toast])
  useEffect(() => { void load() }, [load])

  const create = async (e: FormEvent) => {
    e.preventDefault()
    try {
      await api.createPlaylist(name)
      setName('')
      await load()
    } catch (err) {
      toast(errorText(err))
    }
  }

  if (openId !== null) {
    return <PlaylistView id={openId} currentId={currentId} onPlay={onPlay} onBack={() => { setOpenId(null); void load() }} />
  }

  return (
    <section className="paper view">
      <h2>Playlist</h2>
      <form className="inline-form" onSubmit={create}>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Tên playlist mới" aria-label="Tên playlist mới" required />
        <button className="btn primary">Tạo</button>
      </form>
      {lists === null && <Skeleton rows={3} />}
      {lists?.length === 0 && <Empty title="Chưa có playlist nào" text="Đặt tên ở ô trên để tạo playlist đầu tiên." />}
      <ul className="tracks">
        {lists?.map((p) => (
          <li key={p.id}>
            <button className="row" onClick={() => setOpenId(p.id)}>
              <span className="meta">
                <span className="name">{p.name}</span>
                <span className="muted">{p.count} bài</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

function PlaylistView({ id, currentId, onPlay, onBack }: { id: number; currentId: number | null; onPlay: Props['onPlay']; onBack: () => void }) {
  const [pl, setPl] = useState<PlaylistDetail | null>(null)
  const { confirm, prompt, toast } = useUi()
  const queue = useQueue()

  const load = useCallback(async () => {
    try {
      setPl(await api.playlist(id))
    } catch (e) {
      toast(errorText(e))
    }
  }, [id, toast])
  useEffect(() => { void load() }, [load])

  if (!pl) return <section className="paper view"><Skeleton rows={3} /></section>

  const save = async (ids: number[]) => {
    try {
      await api.setPlaylistTracks(id, ids)
      await load()
    } catch (e) {
      toast(errorText(e))
    }
  }
  const ids = pl.items.map((i) => i.id)
  const move = (i: number, d: number) => {
    const next = [...ids]
    ;[next[i], next[i + d]] = [next[i + d], next[i]]
    void save(next)
  }
  const playable = pl.items.flatMap((i) => (i.track ? [i.track] : []))

  return (
    <section className="paper view">
      <button className="link back" onClick={onBack}>← Tất cả playlist</button>
      <h2>{pl.name}</h2>
      <p className="muted">{pl.items.length} bài</p>
      <div className="btn-row">
        {playable.length > 0 && <button className="btn primary" onClick={() => onPlay(playable, 0)}>Phát tất cả</button>}
        {playable.length > 0 && <button className="btn" onClick={() => queue.playNextAll(playable)}>Phát tiếp theo</button>}
        {playable.length > 0 && <button className="btn" onClick={() => queue.enqueueAll(playable)}>Thêm vào hàng đợi</button>}
        <button className="btn" onClick={async () => {
          const n = await prompt({ title: 'Đổi tên playlist', ok: 'Lưu', input: { label: 'Tên mới', value: pl.name } })
          if (!n) return
          try { await api.renamePlaylist(id, n); await load() } catch (e) { toast(errorText(e)) }
        }}>Đổi tên</button>
        <button className="btn danger" onClick={async () => {
          if (!(await confirm({ title: `Xóa playlist "${pl.name}"?`, body: 'Các bài trong đó vẫn còn nguyên.', ok: 'Xóa', danger: true }))) return
          try { await api.deletePlaylist(id); toast('Đã xóa playlist.'); onBack() } catch (e) { toast(errorText(e)) }
        }}>Xóa playlist</button>
      </div>
      {pl.items.length === 0 && <Empty title="Playlist trống" text='Mở "⋯" ở một bài rồi chọn "Thêm vào playlist".' />}
      <ul className="tracks">
        {pl.items.map((it, i) => (
          <li key={it.id}>
            {it.track ? (
              <TrackRow track={it.track} now={it.id === currentId} onPlay={() => onPlay(playable, playable.indexOf(it.track!))} />
            ) : (
              <span className="row unavailable"><span className="meta"><span className="name">Bài không còn khả dụng</span></span></span>
            )}
            {it.track && <QuickAdd track={it.track} />}
            <span className="actions">
              <button className="link" disabled={i === 0} onClick={() => move(i, -1)} aria-label="Đưa lên">↑</button>
              <button className="link" disabled={i === pl.items.length - 1} onClick={() => move(i, 1)} aria-label="Đưa xuống">↓</button>
              <button className="link danger" onClick={() => save(ids.filter((x) => x !== it.id))}>Bỏ</button>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
