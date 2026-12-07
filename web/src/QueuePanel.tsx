import { useEffect, useRef } from 'react'
import type { Track } from './api'
import { Icon } from './Icons'

type Props = {
  list: Track[]
  index: number
  upNext: number
  onJump: (i: number) => void
  onRemove: (i: number) => void
  onMove: (i: number, dir: -1 | 1) => void
  onClearUp: () => void
}

// Hàng đợi chia ba phần: đã phát, tiếp theo trong hàng đợi (tự chèn, đổi thứ tự được), tiếp theo từ danh sách.
export function Queue({ list, index, upNext, onJump, onRemove, onMove, onClearUp }: Props) {
  const now = useRef<HTMLLIElement>(null)
  useEffect(() => { now.current?.scrollIntoView({ block: 'center' }) }, [])

  const upEnd = index + upNext // chỉ số cuối của khối tự chèn
  const row = (t: Track, i: number) => {
    const manual = i > index && i <= upEnd
    return (
      <li key={`${i}-${t.id}`} ref={i === index ? now : undefined} className={i === index ? 'now' : i < index ? 'done' : ''}>
        <button className="q-main" aria-current={i === index ? 'true' : undefined} onClick={() => onJump(i)}>
          <span className="muted q-n">{i === index ? '▶' : i + 1}</span>
          <span className="q-t">{t.title}</span>
        </button>
        {manual && (
          <>
            <button className="ic q-btn q-up" disabled={i === index + 1} onClick={() => onMove(i, -1)} aria-label={`Đưa "${t.title}" lên`}><Icon.Down /></button>
            <button className="ic q-btn" disabled={i === upEnd} onClick={() => onMove(i, 1)} aria-label={`Đưa "${t.title}" xuống`}><Icon.Down /></button>
          </>
        )}
        {i !== index && <button className="ic q-btn" onClick={() => onRemove(i)} aria-label={`Bỏ "${t.title}" khỏi hàng đợi`}><Icon.Close /></button>}
      </li>
    )
  }

  const done = list.slice(0, index)
  const rest = list.slice(upEnd + 1)
  return (
    <div className="queue">
      {done.length > 0 && <h4>Đã phát</h4>}
      <ol>{done.map((t, i) => row(t, i))}</ol>
      <h4>Đang phát</h4>
      <ol>{list[index] && row(list[index], index)}</ol>
      {upNext > 0 && (
        <>
          <h4>
            Tiếp theo trong hàng đợi · {upNext}
            <button className="link" onClick={onClearUp}>Xóa hết</button>
          </h4>
          <ol>{list.slice(index + 1, upEnd + 1).map((t, k) => row(t, index + 1 + k))}</ol>
        </>
      )}
      {rest.length > 0 && <h4>Tiếp theo từ danh sách</h4>}
      <ol>{rest.map((t, k) => row(t, upEnd + 1 + k))}</ol>
    </div>
  )
}
