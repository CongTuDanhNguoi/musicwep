import { useEffect, useState } from 'react'
import { api, type Track } from './api'
import { Sheet } from './Dialogs'
import { Icon } from './Icons'

// Bảng tìm và thêm bài vào một danh sách (dùng cho playlist). Bỏ trống ô tìm thì hiện toàn bộ bài xem được.
export function TrackPicker({ open, have, onAdd, onClose }: { open: boolean; have: Set<number>; onAdd: (t: Track) => void; onClose: () => void }) {
  const [q, setQ] = useState('')
  const [res, setRes] = useState<Track[] | null>(null)

  useEffect(() => {
    if (!open) return
    let alive = true
    const t = setTimeout(() => {
      api.tracks(q.trim()).then((r) => alive && setRes(r)).catch(() => alive && setRes([]))
    }, q ? 250 : 0)
    return () => { alive = false; clearTimeout(t) }
  }, [q, open])

  return (
    <Sheet open={open} onClose={onClose} title="Thêm bài vào playlist">
      <div className="sheet-body">
        <h3 className="sheet-title">Thêm bài</h3>
        <div className="q-search">
          <Icon.Search />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm bài hát" aria-label="Tìm bài hát để thêm" enterKeyHint="search" />
          {q && <button className="clear" onClick={() => setQ('')} aria-label="Xóa tìm kiếm"><Icon.Close /></button>}
        </div>
        <div className="queue">
          {res === null && <p className="muted q-empty">Đang tải…</p>}
          {res?.length === 0 && <p className="muted q-empty">Không thấy bài nào.</p>}
          <ol>
            {res?.map((t) => (
              <li key={t.id}>
                <span className="q-main q-res">
                  <span className="q-t">{t.title}</span>
                  <span className="muted q-o">{t.owner_name}</span>
                </span>
                {have.has(t.id)
                  ? <span className="q-btn q-done" aria-label="Đã có trong playlist"><Icon.Check /></span>
                  : <button className="ic q-btn" onClick={() => onAdd(t)} aria-label={`Thêm "${t.title}" vào playlist`}><Icon.Plus /></button>}
              </li>
            ))}
          </ol>
        </div>
        <button className="btn primary" onClick={onClose}>Xong</button>
      </div>
    </Sheet>
  )
}
