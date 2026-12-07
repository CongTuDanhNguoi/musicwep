import { createContext, useContext } from 'react'
import type { Track } from './api'

// Cho menu của từng bài chèn vào hàng đợi mà không phải truyền callback qua nhiều lớp.
export type QueueActions = { playNext: (t: Track) => void; enqueue: (t: Track) => void }
export const QueueCtx = createContext<QueueActions>({ playNext: () => {}, enqueue: () => {} })
export const useQueue = () => useContext(QueueCtx)
