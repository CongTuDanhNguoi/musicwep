import { createContext, useContext } from 'react'
import type { Track } from './api'

// Cho các danh sách chèn bài vào hàng đợi mà không phải truyền callback qua nhiều lớp.
export type QueueActions = {
  playNext: (t: Track) => void
  enqueue: (t: Track) => void
  playNextAll: (ts: Track[]) => void
  enqueueAll: (ts: Track[]) => void
}
export const QueueCtx = createContext<QueueActions>({ playNext: () => {}, enqueue: () => {}, playNextAll: () => {}, enqueueAll: () => {} })
export const useQueue = () => useContext(QueueCtx)
