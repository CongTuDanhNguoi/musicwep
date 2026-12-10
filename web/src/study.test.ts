import { describe, expect, it, vi } from 'vitest'
import { startBook } from './Study'
import type { BookDetail } from './api'

const items = [1, 2, 3].map((id) => ({ id, available: id !== 2, track: id !== 2 ? { id, title: 'c' + id } : null }))
const book = (progress: BookDetail['progress']) => ({ id: 9, items, progress }) as unknown as BookDetail

describe('startBook', () => {
  it('nghe tiếp đúng chương, đúng giây, đúng tốc độ; bỏ chương đã mất', () => {
    const play = vi.fn()
    startBook(book({ track_id: 3, position_sec: 40, speed: 1.5, updated_at: '' }), play)
    expect(play.mock.calls[0][0].map((t: { id: number }) => t.id)).toEqual([1, 3])
    expect(play.mock.calls[0].slice(1)).toEqual([1, { book: { id: 9, speed: 1.5 }, resume: { trackId: 3, pos: 40 } }])
  })
  it('chọn chương khác thì bắt đầu từ đầu chương', () => {
    const play = vi.fn()
    startBook(book({ track_id: 3, position_sec: 40, speed: 1, updated_at: '' }), play, 0)
    expect(play.mock.calls[0][2].resume).toBeUndefined()
  })
  it('từ đầu sách: bỏ vị trí nghe dở dù chương đầu là chương đang dở', () => {
    const play = vi.fn()
    startBook(book({ track_id: 1, position_sec: 40, speed: 1, updated_at: '' }), play, 0, 0)
    expect(play.mock.calls[0][2].resume).toEqual({ trackId: 1, pos: 0 })
  })
  it('sách không còn chương nghe được thì không phát', () => {
    const play = vi.fn()
    expect(startBook({ id: 9, items: [], progress: null } as unknown as BookDetail, play)).toBe(false)
    expect(play).not.toHaveBeenCalled()
  })
})
