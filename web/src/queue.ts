export type Repeat = 'off' | 'all' | 'one'

// Chỉ số bài kế tiếp, hoặc null nếu hết hàng đợi. `rand` truyền vào để test được.
export function nextIndex(len: number, i: number, shuffle: boolean, repeat: Repeat, rand: () => number = Math.random): number | null {
  if (len === 0 || i < 0) return null
  if (shuffle) {
    if (len === 1) return repeat === 'off' ? null : 0
    let j = Math.floor(rand() * (len - 1))
    if (j >= i) j++
    return j
  }
  if (i < len - 1) return i + 1
  return repeat === 'all' ? 0 : null
}

export const prevIndex = (i: number): number | null => (i > 0 ? i - 1 : null)

export const nextRepeat = (r: Repeat): Repeat => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off')

// ---- Trạng thái hàng đợi: danh sách đang phát, bài hiện tại, và `upNext` bài người dùng tự chèn ngay sau bài hiện tại. ----
export type QueueState<T> = { list: T[]; index: number; upNext: number }
type Item = { id: number }

export function emptyQueue<T>(): QueueState<T> {
  return { list: [], index: -1, upNext: 0 }
}

export const startQueue = <T>(list: T[], index: number): QueueState<T> => ({ list, index, upNext: 0 })

// front: chèn ngay sau bài hiện tại; ngược lại nối sau các bài đã tự chèn. Bài đã nằm trong khối tự chèn thì được dời chỗ, không nhân đôi.
export function insertNext<T extends Item>(s: QueueState<T>, t: T, front: boolean): QueueState<T> {
  const cur = s.list[s.index]
  if (!cur) return startQueue([t], 0)
  const end = s.index + 1 + s.upNext
  const kept = s.list.slice(s.index + 1, end).filter((x) => x.id !== t.id)
  const block = front ? [t, ...kept] : [...kept, t]
  return { list: [...s.list.slice(0, s.index + 1), ...block, ...s.list.slice(end)], index: s.index, upNext: block.length }
}

export function removeAt<T>(s: QueueState<T>, i: number): QueueState<T> {
  if (i === s.index || i < 0 || i >= s.list.length) return s
  const list = s.list.filter((_, k) => k !== i)
  if (i < s.index) return { list, index: s.index - 1, upNext: s.upNext }
  return { list, index: s.index, upNext: i <= s.index + s.upNext ? s.upNext - 1 : s.upNext }
}

// Đổi chỗ một bài trong khối tự chèn với bài kề nó (dir -1 lên, +1 xuống); ra ngoài khối thì giữ nguyên.
export function moveManual<T>(s: QueueState<T>, i: number, dir: -1 | 1): QueueState<T> {
  const lo = s.index + 1
  const hi = s.index + s.upNext
  const j = i + dir
  if (i < lo || i > hi || j < lo || j > hi) return s
  const list = s.list.slice()
  ;[list[i], list[j]] = [list[j], list[i]]
  return { ...s, list }
}

export function clearUpNext<T>(s: QueueState<T>): QueueState<T> {
  if (s.upNext === 0) return s
  return { list: [...s.list.slice(0, s.index + 1), ...s.list.slice(s.index + 1 + s.upNext)], index: s.index, upNext: 0 }
}

// Bài kế tiếp trong khối tự chèn, hoặc null nếu hết khối (khi đó theo thứ tự thường / xáo trộn).
export function takeUpNext<T>(s: QueueState<T>): QueueState<T> | null {
  return s.upNext > 0 ? { ...s, index: s.index + 1, upNext: s.upNext - 1 } : null
}

export const jumpTo = <T>(s: QueueState<T>, i: number): QueueState<T> => ({ ...s, index: i, upNext: 0 })
