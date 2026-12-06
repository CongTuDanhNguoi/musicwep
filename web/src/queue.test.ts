import { describe, expect, it } from 'vitest'
import { nextIndex, nextRepeat, prevIndex } from './queue'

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
