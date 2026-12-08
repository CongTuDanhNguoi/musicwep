import type { api } from './api'
import { addUnique } from './playlist'

// Danh sách chương trên màn hình có thể đã cũ (đang tải dở), nên luôn đọc lại sách ngay trước khi ghi.
type Api = Pick<typeof api, 'book' | 'setPlaylistTracks' | 'patch' | 'remove'>

export async function dropChapter(a: Api, bookId: number, trackId: number) {
  const now = await a.book(bookId)
  await a.setPlaylistTracks(bookId, now.items.map((it) => it.id).filter((id) => id !== trackId))
}

// Gắn file vừa tải vào cuối sách. Trả về false nếu đã gắn nhưng không đổi được chế độ công khai cho kịp sách.
export async function attachChapter(a: Api, bookId: number, trackId: number, visibility: 'private' | 'members') {
  try {
    const now = await a.book(bookId)
    await a.setPlaylistTracks(bookId, addUnique(now.items.map((it) => it.id), trackId))
  } catch (e) {
    // Máy chủ có thể đã gắn xong mà câu trả lời không về: chỉ xóa file khi chắc chắn nó chưa nằm trong sách.
    const check = await a.book(bookId).catch(() => null)
    if (!check?.items.some((it) => it.id === trackId)) {
      if (check) await a.remove(trackId).catch(() => {})
      throw e
    }
  }
  // Sách có thể đã đổi công khai/riêng tư trong lúc file này đang tải.
  try {
    const after = await a.book(bookId)
    if (after.visibility !== visibility) await a.patch(trackId, { visibility: after.visibility })
    return true
  } catch {
    return false
  }
}
