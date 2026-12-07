import { useEffect, useRef } from 'react'
import type { Track } from './api'
import { Icon } from './Icons'

type Props = {
  list: Track[]
  index: number
  upNext: number
  onJump: (i: number) => void
  onRemove: (i: number) => void
  onReorder: (from: number, to: number) => void
  onPromote: (i: number) => void
  onClearUp: () => void
}

// Hàng đợi chia ba phần: đã phát, tiếp theo trong hàng đợi (tự chèn: kéo thả hoặc phím mũi tên để đổi thứ tự), tiếp theo từ danh sách.
export function Queue({ list, index, upNext, onJump, onRemove, onReorder, onPromote, onClearUp }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const now = useRef<HTMLLIElement>(null)
  const drag = useRef<number | null>(null)

  // Cuộn trong khung hàng đợi tới bài đang phát (không dùng scrollIntoView để khỏi cuộn cả trang).
  useEffect(() => {
    const b = box.current
    const n = now.current
    if (b && n) b.scrollTop = n.offsetTop - b.clientHeight / 2 + n.clientHeight / 2
  }, [])

  const upEnd = index + upNext
  // Khóa theo id + lần xuất hiện, để dòng không bị dựng lại khi đổi chỗ (giữ được con trỏ kéo và focus).
  const seen = new Map<number, number>()
  const keys = list.map((t) => {
    const n = seen.get(t.id) ?? 0
    seen.set(t.id, n + 1)
    return `${t.id}:${n}`
  })

  const moveDrag = (e: React.PointerEvent) => {
    if (drag.current === null) return
    const li = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('li[data-i]')
    const to = li ? Number(li.dataset.i) : NaN
    if (Number.isNaN(to) || to === drag.current || to <= index || to > upEnd) return
    onReorder(drag.current, to)
    drag.current = to
  }

  const row = (i: number) => {
    const t = list[i]
    const manual = i > index && i <= upEnd
    const fromList = i > upEnd
    return (
      <li key={keys[i]} ref={i === index ? now : undefined} data-i={i} className={i === index ? 'now' : i < index ? 'done' : ''}>
        {manual && (
          <button
            className="ic q-btn q-grip"
            aria-label={`Đổi thứ tự "${t.title}": kéo, hoặc nhấn mũi tên lên xuống`}
            onPointerDown={(e) => { drag.current = i; e.currentTarget.setPointerCapture(e.pointerId) }}
            onPointerMove={moveDrag}
            onPointerUp={() => { drag.current = null }}
            onPointerCancel={() => { drag.current = null }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowUp') { e.preventDefault(); onReorder(i, i - 1) }
              if (e.key === 'ArrowDown') { e.preventDefault(); onReorder(i, i + 1) }
            }}
          ><Icon.Grip /></button>
        )}
        <button className="q-main" aria-current={i === index ? 'true' : undefined} onClick={() => onJump(i)}>
          <span className="muted q-n">{i === index ? '▶' : i + 1}</span>
          <span className="q-t">{t.title}</span>
        </button>
        {fromList && <button className="ic q-btn" onClick={() => onPromote(i)} aria-label={`Phát "${t.title}" tiếp theo`}><Icon.Top /></button>}
        {i !== index && <button className="ic q-btn" onClick={() => onRemove(i)} aria-label={`Bỏ "${t.title}" khỏi hàng đợi`}><Icon.Close /></button>}
      </li>
    )
  }
  const range = (a: number, b: number) => Array.from({ length: Math.max(0, b - a) }, (_, k) => a + k)

  if (!list[index]) return <p className="muted">Hàng đợi trống.</p>
  return (
    <div className="queue" ref={box}>
      {index > 0 && <h4>Đã phát</h4>}
      <ol>{range(0, index).map(row)}</ol>
      <h4>Đang phát</h4>
      <ol>{row(index)}</ol>
      {upNext > 0 && (
        <>
          <h4>
            Tiếp theo trong hàng đợi · {upNext}
            <button className="link" onClick={onClearUp}>Xóa hết</button>
          </h4>
          <ol>{range(index + 1, upEnd + 1).map(row)}</ol>
        </>
      )}
      {upEnd + 1 < list.length && <h4>Tiếp theo từ danh sách</h4>}
      <ol>{range(upEnd + 1, list.length).map(row)}</ol>
    </div>
  )
}
