import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { api, errorText, type PlaylistDetail, type PlaylistItem, type PlaylistSummary, type Track } from './api'
import { Sheet, useUi } from './Dialogs'
import { Icon } from './Icons'
import { addUnique, moveItem } from './playlist'
import { useQueue } from './QueueCtx'
import { Empty, Skeleton, TrackRow } from './TrackList'
import { TrackPicker } from './TrackPicker'

type Props = { currentId: number | null; onPlay: (list: Track[], i: number, shuffle?: boolean) => void }

const tracksOf = (items: PlaylistItem[]) => items.flatMap((i) => (i.track ? [i.track] : []))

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
      const { id } = await api.createPlaylist(name)
      setName('')
      setOpenId(id) // tạo xong vào thẳng playlist để thêm bài
    } catch (err) {
      toast(errorText(err))
    }
  }

  // Phát cả playlist ngay từ danh sách, không cần mở vào.
  const playList = async (p: PlaylistSummary) => {
    try {
      const ts = tracksOf((await api.playlist(p.id)).items)
      if (ts.length === 0) return toast('Playlist này chưa có bài nào để phát.')
      onPlay(ts, 0)
    } catch (e) {
      toast(errorText(e))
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
                <span className="name"><span className="clamp">{p.name}</span></span>
                <span className="muted">{p.count} bài</span>
              </span>
            </button>
            <button className="more" onClick={() => void playList(p)} disabled={p.count === 0} aria-label={`Phát playlist ${p.name}`}><Icon.Play /></button>
          </li>
        ))}
      </ul>
    </section>
  )
}

function PlaylistView({ id, currentId, onPlay, onBack }: { id: number; currentId: number | null; onPlay: Props['onPlay']; onBack: () => void }) {
  const [pl, setPl] = useState<PlaylistDetail | null>(null)
  const [picker, setPicker] = useState(false)
  const [menu, setMenu] = useState(false)
  const { confirm, prompt, toast } = useUi()
  const queue = useQueue()
  const live = useRef(pl)
  live.current = pl
  const drag = useRef<number | null>(null)

  const load = useCallback(async () => {
    try {
      setPl(await api.playlist(id))
    } catch (e) {
      toast(errorText(e))
    }
  }, [id, toast])
  useEffect(() => { void load() }, [load])

  if (!pl) return <section className="paper view"><Skeleton rows={3} /></section>

  const playable = tracksOf(pl.items)
  const playAt = new Map(playable.map((t, i) => [t, i])) // tra vị trí O(1) thay vì indexOf trong mỗi dòng

  // Sửa trên màn hình trước, ghi lên máy chủ sau; lỗi thì tải lại để màn hình khớp với thật.
  const persist = async (items: PlaylistItem[]) => {
    try {
      await api.setPlaylistTracks(id, items.map((i) => i.id))
    } catch (e) {
      toast(errorText(e))
      await load()
    }
  }
  const apply = (items: PlaylistItem[]) => {
    setPl({ ...pl, items })
    void persist(items)
  }

  const remove = (i: number) => {
    const gone = pl.items[i]
    apply(pl.items.filter((_, k) => k !== i))
    toast('Đã bỏ khỏi playlist.', { label: 'Hoàn tác', run: () => {
      const cur = live.current
      if (!cur || cur.items.some((x) => x.id === gone.id)) return
      const items = cur.items.slice()
      items.splice(Math.min(i, items.length), 0, gone)
      setPl({ ...cur, items })
      void persist(items)
    } })
  }

  const add = (t: Track) => {
    const cur = live.current
    if (!cur) return
    const ids = addUnique(cur.items.map((x) => x.id), t.id)
    if (ids.length === cur.items.length) return toast(cur.items.some((x) => x.id === t.id) ? 'Bài này đã có.' : 'Playlist đã đầy (500 bài).')
    const items = [...cur.items, { id: t.id, available: true, track: t }]
    setPl({ ...cur, items })
    void persist(items)
  }

  const startDrag = (i: number, e: React.PointerEvent) => {
    drag.current = i
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  const moveDrag = (e: React.PointerEvent) => {
    if (drag.current === null) return
    const li = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('li[data-i]')
    const to = li ? Number(li.dataset.i) : NaN
    const cur = live.current
    if (!cur || Number.isNaN(to) || to === drag.current) return
    const items = moveItem(cur.items, drag.current, to)
    drag.current = to
    setPl({ ...cur, items })
  }
  const endDrag = () => {
    if (drag.current === null) return
    drag.current = null
    if (live.current) void persist(live.current.items)
  }

  const rename = async () => {
    setMenu(false)
    const n = await prompt({ title: 'Đổi tên playlist', ok: 'Lưu', input: { label: 'Tên mới', value: pl.name } })
    if (!n) return
    try { await api.renamePlaylist(id, n); await load() } catch (e) { toast(errorText(e)) }
  }
  const destroy = async () => {
    setMenu(false)
    if (!(await confirm({ title: `Xóa playlist "${pl.name}"?`, body: 'Các bài trong đó vẫn còn nguyên.', ok: 'Xóa', danger: true }))) return
    try { await api.deletePlaylist(id); toast('Đã xóa playlist.'); onBack() } catch (e) { toast(errorText(e)) }
  }

  return (
    <section className="paper view">
      <button className="link back" onClick={onBack}>← Tất cả playlist</button>
      <div className="pl-head">
        <div>
          <h2>{pl.name}</h2>
          <p className="muted">{pl.items.length} bài</p>
        </div>
        <button className="more" aria-label="Tùy chọn playlist" aria-haspopup="dialog" onClick={() => setMenu(true)}><Icon.More /></button>
      </div>
      <div className="btn-row">
        {playable.length > 0 && <button className="btn primary" onClick={() => onPlay(playable, 0, false)}>Phát tất cả</button>}
        {playable.length > 1 && <button className="btn" onClick={() => onPlay(playable, Math.floor(Math.random() * playable.length), true)}>Xáo trộn</button>}
        <button className="btn" onClick={() => setPicker(true)}>Thêm bài</button>
      </div>
      {pl.items.length === 0 && <Empty title="Playlist trống" text="Bấm “Thêm bài” để tìm và thêm bài vào đây." action="Thêm bài" onAction={() => setPicker(true)} />}
      <ul className="tracks">
        {pl.items.map((it, i) => (
          <li key={it.id} data-i={i} className={it.id === currentId ? 'now' : ''}>
            <button
              className="more grip"
              aria-label={`Đổi thứ tự: kéo, hoặc nhấn mũi tên lên xuống`}
              onPointerDown={(e) => startDrag(i, e)}
              onPointerMove={moveDrag}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onKeyDown={(e) => {
                const to = e.key === 'ArrowUp' ? i - 1 : e.key === 'ArrowDown' ? i + 1 : -1
                if (to < 0 || to >= pl.items.length) return
                e.preventDefault()
                apply(moveItem(pl.items, i, to))
              }}
            ><Icon.Grip /></button>
            {it.track ? (
              <TrackRow track={it.track} now={it.id === currentId} onPlay={() => onPlay(playable, playAt.get(it.track!)!)} />
            ) : (
              <span className="row unavailable"><span className="meta"><span className="name">Bài không còn khả dụng</span></span></span>
            )}
            <button className="more" onClick={() => remove(i)} aria-label={`Bỏ ${it.track?.title ?? 'bài này'} khỏi playlist`}><Icon.Close /></button>
          </li>
        ))}
      </ul>

      <TrackPicker open={picker} have={new Set(pl.items.map((x) => x.id))} onAdd={add} onClose={() => setPicker(false)} />

      <Sheet open={menu} onClose={() => setMenu(false)} title="Tùy chọn playlist">
        <div className="sheet-body">
          <h3 className="sheet-title">{pl.name}</h3>
          {playable.length > 0 && <button className="item" onClick={() => { setMenu(false); queue.playNextAll(playable) }}>Phát tiếp theo</button>}
          {playable.length > 0 && <button className="item" onClick={() => { setMenu(false); queue.enqueueAll(playable) }}>Thêm vào hàng đợi</button>}
          <button className="item" onClick={rename}>Đổi tên</button>
          <button className="item danger" onClick={destroy}>Xóa playlist</button>
        </div>
      </Sheet>
    </section>
  )
}
