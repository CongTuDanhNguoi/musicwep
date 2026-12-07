// Các phép thuần trên danh sách id bài của một playlist (dễ test, không đụng mạng).
export function moveItem<T>(list: T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return list
  const next = list.slice()
  const [x] = next.splice(from, 1)
  next.splice(to, 0, x)
  return next
}

// Thêm không trùng.
export function addUnique(ids: number[], id: number): number[] {
  return ids.includes(id) ? ids : [...ids, id]
}

// Danh sách id không trùng, giữ thứ tự xuất hiện đầu tiên.
export function uniqueIds(ids: number[]): number[] {
  return [...new Set(ids)]
}
