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

// Nghe nhạc thì hết danh sách quay lại đầu, không đứng im. Sách giữ lựa chọn lặp (tắt là dừng ở chương cuối).
export const effectiveRepeat = (r: Repeat, inBook: boolean): Repeat => (inBook || r !== 'off' ? r : 'all')

// ---- Trạng thái hàng đợi: danh sách đang phát, bài hiện tại, `upNext` bài người dùng tự chèn ngay sau bài hiện tại,
// và `trail` là vệt các bài đã nghe (để "Bài trước" quay lại đúng bài vừa nghe, kể cả khi xáo trộn). ----
type Item = { id: number }
type Mark = { id: number; u: number }
export type QueueState<T> = { list: T[]; index: number; upNext: number; trail: Mark[] }

export function emptyQueue<T>(): QueueState<T> {
  return { list: [], index: -1, upNext: 0, trail: [] }
}

export const startQueue = <T>(list: T[], index: number): QueueState<T> => ({ list, index, upNext: 0, trail: [] })

const pushTrail = <T extends Item>(s: QueueState<T>): Mark[] => {
  const cur = s.list[s.index]
  return cur ? [...s.trail.slice(-99), { id: cur.id, u: s.upNext }] : s.trail
}

// front: chèn ngay sau bài hiện tại; ngược lại nối sau các bài đã tự chèn. Bài đã nằm trong khối tự chèn thì được dời chỗ, không nhân đôi.
export function insertNext<T extends Item>(s: QueueState<T>, t: T, front: boolean): QueueState<T> {
  const cur = s.list[s.index]
  if (!cur) return startQueue([t], 0)
  const end = s.index + 1 + s.upNext
  const kept = s.list.slice(s.index + 1, end).filter((x) => x.id !== t.id)
  const block = front ? [t, ...kept] : [...kept, t]
  return { ...s, list: [...s.list.slice(0, s.index + 1), ...block, ...s.list.slice(end)], upNext: block.length }
}

// Chèn nhiều bài (cả playlist) giữ nguyên thứ tự của chúng.
export function insertMany<T extends Item>(s: QueueState<T>, ts: T[], front: boolean): QueueState<T> {
  if (!s.list[s.index]) return ts.length ? startQueue(ts, 0) : s
  return (front ? [...ts].reverse() : ts).reduce((a, t) => insertNext(a, t, front), s)
}

export function removeAt<T>(s: QueueState<T>, i: number): QueueState<T> {
  if (i === s.index || i < 0 || i >= s.list.length) return s
  const list = s.list.filter((_, k) => k !== i)
  if (i < s.index) return { ...s, list, index: s.index - 1 }
  return { ...s, list, upNext: i <= s.index + s.upNext ? s.upNext - 1 : s.upNext }
}

// Bỏ mọi bài (trừ bài đang phát) không còn khả dụng; bài đang phát thì do người gọi quyết định.
export function prune<T>(s: QueueState<T>, ok: (t: T) => boolean): QueueState<T> {
  let r = s
  for (let i = s.list.length - 1; i >= 0; i--) if (i !== s.index && !ok(s.list[i])) r = removeAt(r, i)
  return r
}

// Dời một bài trong khối tự chèn sang vị trí khác của khối (kéo thả hoặc phím mũi tên).
export function reorderManual<T>(s: QueueState<T>, from: number, to: number): QueueState<T> {
  const lo = s.index + 1
  const hi = s.index + s.upNext
  if (from === to || from < lo || from > hi || to < lo || to > hi) return s
  const list = s.list.slice()
  const [t] = list.splice(from, 1)
  list.splice(to, 0, t)
  return { ...s, list }
}
export const moveManual = <T>(s: QueueState<T>, i: number, dir: -1 | 1) => reorderManual(s, i, i + dir)

// Đưa một bài từ phần "từ danh sách" lên ngay sau bài đang phát.
export function promote<T>(s: QueueState<T>, i: number): QueueState<T> {
  if (i <= s.index + s.upNext || i >= s.list.length) return s
  const list = s.list.filter((_, k) => k !== i)
  list.splice(s.index + 1, 0, s.list[i])
  return { ...s, list, upNext: s.upNext + 1 }
}

export function clearUpNext<T>(s: QueueState<T>): QueueState<T> {
  if (s.upNext === 0) return s
  return { ...s, list: [...s.list.slice(0, s.index + 1), ...s.list.slice(s.index + 1 + s.upNext)], upNext: 0 }
}

// Bài kế tiếp trong khối tự chèn, hoặc null nếu hết khối (khi đó theo thứ tự thường / xáo trộn).
export function takeUpNext<T extends Item>(s: QueueState<T>): QueueState<T> | null {
  return s.upNext > 0 ? { ...s, index: s.index + 1, upNext: s.upNext - 1, trail: pushTrail(s) } : null
}

// Sang bài ở vị trí i (người dùng chọn, hoặc bài kế theo thứ tự/xáo trộn); ghi bài cũ vào vệt.
export const jumpTo = <T extends Item>(s: QueueState<T>, i: number): QueueState<T> => ({ ...s, index: i, upNext: 0, trail: pushTrail(s) })

// Về bài vừa nghe trước đó. shortcut: bài trùng id trong danh sách thì lấy lần xuất hiện đầu; hết vệt thì lùi một ô.
export function goBack<T extends Item>(s: QueueState<T>): QueueState<T> | null {
  const trail = s.trail.slice()
  while (trail.length) {
    const m = trail.pop()!
    const i = s.list.findIndex((x) => x.id === m.id)
    if (i >= 0 && i !== s.index) return { ...s, index: i, upNext: Math.min(m.u, s.list.length - 1 - i), trail }
  }
  return s.index > 0 ? { ...s, index: s.index - 1, upNext: 0, trail } : null
}
