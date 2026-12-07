// Các phép thuần trên danh sách id bài của một playlist (dễ test, không đụng mạng).
export const MAX_TRACKS = 500

export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list
  const next = list.slice()
  const [x] = next.splice(from, 1)
  next.splice(to, 0, x)
  return next
}

// Thêm không trùng; quá giới hạn thì giữ nguyên.
export function addUnique(ids: number[], id: number, max = MAX_TRACKS): number[] {
  return ids.includes(id) || ids.length >= max ? ids : [...ids, id]
}

// Danh sách id không trùng, giữ thứ tự xuất hiện đầu tiên, cắt theo giới hạn.
export function uniqueIds(ids: number[], max = MAX_TRACKS): number[] {
  return [...new Set(ids)].slice(0, max)
}
