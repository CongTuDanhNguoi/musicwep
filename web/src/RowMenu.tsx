import { useEffect, useState } from 'react'
import { api, errorText, type PlaylistSummary, type Track } from './api'
import { Sheet, useUi } from './Dialogs'
import { Icon } from './Icons'

// Danh sách playlist để thêm bài. Có mục "Tạo playlist mới" ở cuối.
export function AddToPlaylistSheet({ track, onClose }: { track: Track; onClose: () => void }) {
  const [lists, setLists] = useState<PlaylistSummary[] | null>(null)
  const { prompt, toast } = useUi()

  useEffect(() => {
    api.playlists().then(setLists).catch((e) => { toast(errorText(e)); onClose() })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const add = async (pid: number, name: string) => {
    try {
      const d = await api.playlist(pid)
      const ids = d.items.map((i) => i.id)
      if (ids.includes(track.id)) toast(`Bài này đã có trong "${name}".`)
      else {
        await api.setPlaylistTracks(pid, [...ids, track.id])
        toast(`Đã thêm vào "${name}".`)
      }
      onClose()
    } catch (e) {
      toast(errorText(e))
    }
  }

  const create = async () => {
    const name = await prompt({ title: 'Playlist mới', ok: 'Tạo và thêm', input: { label: 'Tên playlist', value: '' } })
    if (!name) return
    try {
      const { id } = await api.createPlaylist(name)
      await add(id, name.trim())
    } catch (e) {
      toast(errorText(e))
    }
  }

  return (
    <Sheet open onClose={onClose} title="Thêm vào playlist">
      <div className="sheet-body">
        <h3 className="sheet-title">Thêm vào playlist</h3>
        {lists === null && <p className="muted">Đang tải…</p>}
        {lists?.map((p) => (
          <button key={p.id} className="item" onClick={() => add(p.id, p.name)}>
            {p.name} <span className="muted">{p.count} bài</span>
          </button>
        ))}
        <button className="item" onClick={create}>+ Tạo playlist mới</button>
      </div>
    </Sheet>
  )
}

// Nút "⋯" cuối mỗi dòng: gom thao tác vào một chỗ, đủ lớn để bấm bằng ngón tay.
export function RowMenu({ track, onChanged }: { track: Track; onChanged: () => Promise<void> }) {
  const [open, setOpen] = useState(false)
  const [adding, setAdding] = useState(false)
  const { confirm, toast } = useUi()

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setOpen(false)
    try {
      await fn()
      await onChanged()
      toast(ok)
    } catch (e) {
      toast(errorText(e))
    }
  }

  return (
    <>
      <button className="more" aria-label={`Tùy chọn cho ${track.title}`} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <Icon.More />
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={track.title}>
        <div className="sheet-body">
          <h3 className="sheet-title">{track.title}</h3>
          <button className="item" onClick={() => { setOpen(false); setAdding(true) }}>Thêm vào playlist</button>
          {track.mine && (
            <>
              <button className="item" onClick={() => run(() => api.patch(track.id, { visibility: track.visibility === 'private' ? 'members' : 'private' }), track.visibility === 'private' ? 'Đã chuyển sang công khai.' : 'Đã chuyển sang riêng tư.')}>
                {track.visibility === 'private' ? 'Chuyển sang công khai' : 'Chuyển sang riêng tư'}
              </button>
              <button className="item danger" onClick={async () => {
                setOpen(false)
                if (await confirm({ title: `Xóa "${track.title}"?`, body: 'Không khôi phục được.', ok: 'Xóa', danger: true })) void run(() => api.remove(track.id), 'Đã xóa bài.')
              }}>Xóa bài</button>
            </>
          )}
        </div>
      </Sheet>
      {adding && <AddToPlaylistSheet track={track} onClose={() => setAdding(false)} />}
    </>
  )
}
