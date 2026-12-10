import { describe, expect, it } from 'vitest'
import { effectiveRepeat, nextIndex, nextRepeat, prevIndex } from './queue'

describe('hàng đợi', () => {
  it('đi tuần tự', () => expect(nextIndex(3, 0, false, 'off')).toBe(1))
  it('hết bài thì dừng khi không lặp', () => expect(nextIndex(3, 2, false, 'off')).toBeNull())
  it('hết bài thì quay lại đầu khi lặp tất cả', () => expect(nextIndex(3, 2, false, 'all')).toBe(0))
  it('xáo trộn không bao giờ trả về chính bài đang phát', () => {
    for (const r of [0, 0.25, 0.5, 0.75, 0.999]) expect(nextIndex(4, 2, true, 'off', () => r)).not.toBe(2)
  })
  it('xáo trộn chỉ có một bài: dừng hoặc lặp lại tùy chế độ', () => {
    expect(nextIndex(1, 0, true, 'off')).toBeNull()
    expect(nextIndex(1, 0, true, 'all')).toBe(0)
  })
  it('hàng đợi rỗng hoặc chưa chọn bài', () => {
    expect(nextIndex(0, 0, false, 'all')).toBeNull()
    expect(nextIndex(3, -1, false, 'all')).toBeNull()
  })
  it('bài trước và vòng chế độ lặp', () => {
    expect(prevIndex(0)).toBeNull()
    expect(prevIndex(2)).toBe(1)
    expect(nextRepeat('off')).toBe('all')
    expect(nextRepeat('all')).toBe('one')
    expect(nextRepeat('one')).toBe('off')
  })
})

import { clearUpNext, emptyQueue, goBack, insertMany, insertNext, jumpTo, moveManual, promote, prune, removeAt, reorderManual, startQueue, takeUpNext } from './queue'

const T = (id: number) => ({ id })
const ids = (s: { list: { id: number }[] }) => s.list.map((x) => x.id)

describe('hàng đợi tự chèn', () => {
  const base = startQueue([T(1), T(2), T(3), T(4)], 0)

  it('chưa phát gì thì bắt đầu phát bài đó', () => {
    const s = insertNext(emptyQueue<{ id: number }>(), T(9), true)
    expect(ids(s)).toEqual([9])
    expect(s.index).toBe(0)
  })
  it('Phát tiếp theo: chèn ngay sau bài hiện tại, bài sau chen lên trước', () => {
    const s = insertNext(insertNext(base, T(7), true), T(8), true)
    expect(ids(s)).toEqual([1, 8, 7, 2, 3, 4])
    expect(s.upNext).toBe(2)
  })
  it('Thêm vào hàng đợi: nối sau các bài đã tự chèn', () => {
    const s = insertNext(insertNext(base, T(7), false), T(8), false)
    expect(ids(s)).toEqual([1, 7, 8, 2, 3, 4])
  })
  it('bài đã có trong khối tự chèn thì dời chỗ, không nhân đôi', () => {
    const s = insertNext(insertNext(insertNext(base, T(7), false), T(8), false), T(7), false)
    expect(ids(s)).toEqual([1, 8, 7, 2, 3, 4])
    expect(s.upNext).toBe(2)
  })
  it('bỏ bài: chỉ số và khối tự chèn tự điều chỉnh', () => {
    const s = insertNext(insertNext(startQueue([T(1), T(2), T(3)], 1), T(7), true), T(8), true) // 1 2 8 7 3
    expect(ids(removeAt(s, 0))).toEqual([2, 8, 7, 3])
    expect(removeAt(s, 0).index).toBe(0)
    expect(removeAt(s, 2).upNext).toBe(1)
    expect(removeAt(s, 4).upNext).toBe(2)
    expect(removeAt(s, 1)).toBe(s) // không bỏ bài đang phát
  })
  it('đổi thứ tự chỉ trong khối tự chèn', () => {
    const s = insertNext(insertNext(base, T(7), false), T(8), false) // 1 7 8 2 3 4
    expect(ids(moveManual(s, 2, -1))).toEqual([1, 8, 7, 2, 3, 4])
    expect(moveManual(s, 2, 1)).toBe(s)
    expect(moveManual(s, 1, -1)).toBe(s)
  })
  it('xóa khối tự chèn và đi qua từng bài', () => {
    const s = insertNext(base, T(7), true)
    expect(ids(clearUpNext(s))).toEqual([1, 2, 3, 4])
    expect(takeUpNext(s)?.index).toBe(1)
    expect(takeUpNext(takeUpNext(s)!)).toBeNull()
    expect(jumpTo(s, 3).upNext).toBe(0)
  })
})

describe('hàng đợi nâng cao', () => {
  const base = startQueue([T(1), T(2), T(3), T(4), T(5)], 0)

  it('Bài trước quay lại đúng bài vừa nghe, kể cả khi nhảy xa (xáo trộn)', () => {
    const s = jumpTo(jumpTo(base, 3), 1) // 1 -> 4 -> 2
    const b1 = goBack(s)!
    expect(b1.list[b1.index].id).toBe(4)
    const b2 = goBack(b1)!
    expect(b2.list[b2.index].id).toBe(1)
    expect(goBack(b2)).toBeNull()
  })
  it('Bài trước khôi phục khối tự chèn', () => {
    const s = takeUpNext(insertNext(insertNext(base, T(7), false), T(8), false))! // đang ở 7, còn 8
    const b = goBack(s)!
    expect(b.list[b.index].id).toBe(1)
    expect(b.upNext).toBe(2)
  })
  it('dọn bài không còn khả dụng, giữ đúng chỉ số', () => {
    const s = insertNext(startQueue([T(1), T(2), T(3), T(4)], 2), T(9), true) // 1 2 3 9 4
    const p = prune(s, (t) => t.id !== 2 && t.id !== 9)
    expect(ids(p)).toEqual([1, 3, 4])
    expect(p.index).toBe(1)
    expect(p.upNext).toBe(0)
  })
  it('đưa bài từ danh sách lên ngay sau bài đang phát', () => {
    const s = promote(base, 4)
    expect(ids(s)).toEqual([1, 5, 2, 3, 4])
    expect(s.upNext).toBe(1)
    expect(promote(s, 1)).toBe(s) // đã ở khối tự chèn
  })
  it('kéo thả: dời bài trong khối, ra ngoài khối thì giữ nguyên', () => {
    const s = insertMany(base, [T(7), T(8), T(9)], false) // 1 7 8 9 2 ..
    expect(ids(reorderManual(s, 3, 1)).slice(0, 4)).toEqual([1, 9, 7, 8])
    expect(reorderManual(s, 3, 5)).toBe(s)
  })
  it('chèn cả playlist giữ thứ tự, và bắt đầu phát khi chưa có gì', () => {
    expect(ids(insertMany(base, [T(7), T(8)], true)).slice(0, 3)).toEqual([1, 7, 8])
    const e = insertMany(emptyQueue<{ id: number }>(), [T(7), T(8)], true)
    expect(ids(e)).toEqual([7, 8])
    expect(e.index).toBe(0)
  })
})

describe('effectiveRepeat', () => {
  it('nghe nhạc: tắt lặp vẫn quay lại đầu; sách giữ nguyên lựa chọn', () => {
    expect(effectiveRepeat('off', false)).toBe('all')
    expect(effectiveRepeat('one', false)).toBe('one')
    expect(effectiveRepeat('off', true)).toBe('off')
  })
})
