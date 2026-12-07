import { describe, expect, it } from 'vitest'
import { addUnique, moveItem, uniqueIds } from './playlist'

describe('playlist', () => {
  it('đổi chỗ một bài', () => {
    expect(moveItem([1, 2, 3, 4], 0, 2)).toEqual([2, 3, 1, 4])
    expect(moveItem([1, 2, 3], 2, 0)).toEqual([3, 1, 2])
  })
  it('đổi chỗ ngoài phạm vi thì giữ nguyên', () => {
    const l = [1, 2, 3]
    expect(moveItem(l, 1, 1)).toBe(l)
    expect(moveItem(l, -1, 2)).toBe(l)
    expect(moveItem(l, 0, 3)).toBe(l)
  })
  it('thêm không trùng và tôn trọng giới hạn', () => {
    expect(addUnique([1, 2], 3)).toEqual([1, 2, 3])
    const l = [1, 2]
    expect(addUnique(l, 2)).toBe(l)
    expect(addUnique(l, 3, 2)).toBe(l)
  })
  it('id không trùng, giữ thứ tự đầu tiên và cắt giới hạn', () => {
    expect(uniqueIds([3, 1, 3, 2, 1])).toEqual([3, 1, 2])
    expect(uniqueIds([1, 2, 3, 4], 2)).toEqual([1, 2])
  })
})
