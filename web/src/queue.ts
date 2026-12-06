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
