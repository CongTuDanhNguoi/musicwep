import { useCallback, useEffect, useState } from 'react'
import { api, errorText, type HistoryItem, type Track } from './api'
import { useUi } from './Dialogs'
import { Empty, QuickAdd, Skeleton, TrackRow } from './TrackList'

type Props = { currentId: number | null; onPlay: (list: Track[], i: number) => void }

export function History({ currentId, onPlay }: Props) {
  const [items, setItems] = useState<HistoryItem[] | null>(null)
  const { confirm, toast } = useUi()

  const load = useCallback(async () => {
    try {
      setItems(await api.history())
    } catch (e) {
      toast(errorText(e))
    }
  }, [toast])
  useEffect(() => { void load() }, [load])

  const act = async (fn: () => Promise<unknown>) => {
    try {
      await fn()
      await load()
    } catch (e) {
      toast(errorText(e))
    }
  }

  const tracks = (items ?? []).map((h) => h.track)
  return (
    <section className="paper view">
      <h2>Lịch sử nghe</h2>
      {items === null && <Skeleton rows={3} />}
      {items?.length === 0 && <Empty title="Chưa có bài nào" text="Nghe hơn 30 giây là bài sẽ hiện ở đây." />}
      {items && items.length > 0 && (
        <button className="link danger back" onClick={async () => {
          if (await confirm({ title: 'Xóa toàn bộ lịch sử nghe?', ok: 'Xóa hết', danger: true })) void act(() => api.clearHistory())
        }}>Xóa hết</button>
      )}
      <ul className="tracks">
        {items?.map((h, i) => (
          <li key={h.history_id}>
            <TrackRow track={h.track} now={h.track.id === currentId} onPlay={() => onPlay(tracks, i)} />
            <QuickAdd track={h.track} />
            <span className="actions">
              <span className="muted">{h.played_at.slice(0, 16).replace('T', ' ')}</span>
              <button className="link danger" onClick={() => act(() => api.deleteHistory(h.history_id))} aria-label={`Xóa dòng ${h.track.title}`}>Xóa</button>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
