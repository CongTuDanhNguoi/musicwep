import { useEffect, useState, type FormEvent } from 'react'
import { api, errorText, type Track } from './api'
import { Sheet, useUi } from './Dialogs'
import { Icon } from './Icons'
import { MAX_TRACKS } from './playlist'

type Row = { id: number; name: string; count: number; has: boolean }

// Chọn playlist cho một bài: mỗi playlist là một ô tick (bấm để thêm hoặc bỏ), bảng giữ nguyên để chọn nhiều playlist,
// và có ô tạo playlist mới ngay trên cùng (tạo xong bài tự vào đó).
export function AddToPlaylistSheet({ track, onClose }: { track: Track; onClose: () => void }) {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [busy, setBusy] = useState<number | null>(null)
  const [name, setName] = useState('')
  const { toast } = useUi()

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const ls = await api.playlists()
        const ds = await Promise.all(ls.map((l) => api.playlist(l.id)))
        if (alive) setRows(ls.map((l, i) => ({ ...l, has: ds[i].items.some((it) => it.id === track.id) })))
      } catch (e) {
        toast(errorText(e))
        onClose()
      }
    })()
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Đọc lại playlist ngay trước khi ghi để không đè lên thay đổi ở nơi khác.
  const toggle = async (r: Row) => {
    setBusy(r.id)
    try {
      const ids = (await api.playlist(r.id)).items.map((i) => i.id)
      const has = ids.includes(track.id)
      if (!has && ids.length >= MAX_TRACKS) return toast(`"${r.name}" đã đầy (${MAX_TRACKS} bài).`)
      await api.setPlaylistTracks(r.id, has ? ids.filter((x) => x !== track.id) : [...ids, track.id])
      setRows((rs) => rs && rs.map((x) => (x.id === r.id ? { ...x, has: !has, count: x.count + (has ? -1 : 1) } : x)))
      toast(has ? `Đã bỏ khỏi "${r.name}".` : `Đã thêm vào "${r.name}".`)
    } catch (e) {
      toast(errorText(e))
    } finally {
      setBusy(null)
    }
  }

  const create = async (e: FormEvent) => {
    e.preventDefault()
    const n = name.trim()
    if (!n) return
    try {
      const { id } = await api.createPlaylist(n)
      await api.setPlaylistTracks(id, [track.id])
      setRows((rs) => [{ id, name: n, count: 1, has: true }, ...(rs ?? [])])
      setName('')
      toast(`Đã tạo "${n}" và thêm bài.`)
    } catch (err) {
      toast(errorText(err))
    }
  }

  return (
    <Sheet open onClose={onClose} title="Thêm vào playlist">
      <div className="sheet-body">
        <h3 className="sheet-title">Thêm vào playlist</h3>
        <p className="muted clamp" title={track.title}>{track.title}</p>
        <form className="inline-form" onSubmit={create}>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="Tạo playlist mới" aria-label="Tên playlist mới" />
          <button className="btn primary" disabled={!name.trim()}>Tạo</button>
        </form>
        {rows === null && <p className="muted">Đang tải…</p>}
        {rows?.length === 0 && <p className="muted">Chưa có playlist nào. Đặt tên ở ô trên để tạo.</p>}
        <div className="pl-checks">
          {rows?.map((r) => (
            <button key={r.id} className="item pl-check" role="checkbox" aria-checked={r.has} disabled={busy === r.id} onClick={() => toggle(r)}>
              <span className="chk" data-on={r.has ? '1' : undefined}>{r.has && <Icon.Check />}</span>
              <span className="pl-name">{r.name}</span>
              <span className="muted">{r.count} bài</span>
            </button>
          ))}
        </div>
        <button className="btn primary" onClick={onClose}>Xong</button>
      </div>
    </Sheet>
  )
}
