import { describe, expect, it, vi } from 'vitest'
import { attachChapter, dropChapter } from './chapters'

function fake(ids: number[], visibility: 'private' | 'members' = 'members') {
  const state = { ids: [...ids], visibility }
  const a = {
    book: vi.fn(async () => ({ visibility: state.visibility, items: state.ids.map((id) => ({ id })) })),
    setPlaylistTracks: vi.fn(async (_: number, next: number[]) => { state.ids = next; return { ok: true as const } }),
    patch: vi.fn(async () => ({ ok: true as const })),
    remove: vi.fn(async () => ({ ok: true as const })),
  }
  return { state, a: a as unknown as Parameters<typeof dropChapter>[0], spy: a }
}

describe('chương sách', () => {
  it('xóa một chương không làm mất chương vừa gắn', async () => {
    const f = fake([1, 2])
    await attachChapter(f.a, 9, 3, 'members')
    await dropChapter(f.a, 9, 1)
    expect(f.state.ids).toEqual([2, 3])
  })

  it('sách đổi sang riêng tư giữa chừng thì chương mới cũng riêng tư', async () => {
    const f = fake([1], 'private')
    expect(await attachChapter(f.a, 9, 2, 'members')).toBe(true)
    expect(f.spy.patch).toHaveBeenCalledWith(2, { visibility: 'private' })
  })

  it('mất câu trả lời nhưng đã gắn thì không xóa file; chưa gắn thì xóa', async () => {
    const done = fake([1])
    done.spy.setPlaylistTracks.mockImplementationOnce(async (_, next) => { done.state.ids = next; throw new Error('mạng') })
    await attachChapter(done.a, 9, 2, 'members')
    expect(done.spy.remove).not.toHaveBeenCalled()

    const failed = fake([1])
    failed.spy.setPlaylistTracks.mockRejectedValueOnce(new Error('mạng'))
    await expect(attachChapter(failed.a, 9, 2, 'members')).rejects.toThrow('mạng')
    expect(failed.spy.remove).toHaveBeenCalledWith(2)
  })
})
