import { describe, expect, it } from 'vitest'
import { BACH_CAU, LANTERN, MOON, PALETTE, POODLE, THU_DONG, runs } from './Pixel'

describe('pixel sprites', () => {
  for (const [name, rows] of Object.entries({ BACH_CAU, POODLE, MOON, LANTERN, THU_DONG })) {
    it(`${name}: mọi hàng cùng chiều dài và chỉ dùng ký tự có trong bảng màu`, () => {
      const w = rows[0].length
      expect(rows.every((r) => r.length === w)).toBe(true)
      for (const r of rows) for (const ch of r) expect(ch === '.' || ch in PALETTE).toBe(true)
    })
  }

  it('runs gộp ô liền nhau cùng màu', () => {
    expect(runs(['AA.B'.replace(/A/g, 'W').replace('B', 'W')])).toEqual([
      { x: 0, y: 0, w: 2, c: PALETTE.W },
      { x: 3, y: 0, w: 1, c: PALETTE.W },
    ])
  })
})
