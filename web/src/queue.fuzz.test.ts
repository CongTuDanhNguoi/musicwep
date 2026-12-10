import { describe, expect, it } from 'vitest'
import {
  clearUpNext, goBack, insertMany, insertNext, jumpTo, nextIndex, promote, prune, removeAt,
  reorderManual, startQueue, takeUpNext, type QueueState,
} from './queue'

// Kiểm ngẫu nhiên: chạy nhiều chuỗi thao tác, sau mỗi bước hàng đợi phải còn hợp lệ.
type T = { id: number }

function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 2 ** 32
  }
}

function valid(s: QueueState<T>): string | null {
  if (s.list.length === 0) return s.index === -1 || s.index === 0 ? null : `index ${s.index} với list rỗng`
  if (s.index < 0 || s.index >= s.list.length) return `index ${s.index} ngoài list ${s.list.length}`
  if (s.upNext < 0 || s.index + s.upNext > s.list.length - 1) return `upNext ${s.upNext} vượt list`
  return null
}

describe('queue: bất biến dưới thao tác ngẫu nhiên', () => {
  it('index và upNext luôn hợp lệ', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const r = rng(seed)
      const pick = (n: number) => Math.floor(r() * n)
      let s: QueueState<T> = startQueue(Array.from({ length: 1 + pick(6) }, (_, i) => ({ id: i + 1 })), 0)
      let nextId = 100
      for (let step = 0; step < 60; step++) {
        const op = pick(9)
        const n = s.list.length
        const t = { id: nextId++ % 12 }
        if (op === 0) s = insertNext(s, t, r() < 0.5)
        else if (op === 1) s = insertMany(s, [t, { id: nextId++ % 12 }], r() < 0.5)
        else if (op === 2 && n) s = removeAt(s, pick(n))
        else if (op === 3 && n) s = prune(s, () => r() < 0.7)
        else if (op === 4 && n) s = reorderManual(s, pick(n), pick(n))
        else if (op === 5 && n) s = promote(s, pick(n))
        else if (op === 6) s = takeUpNext(s) ?? s
        else if (op === 7 && n) {
          const nx = nextIndex(n, s.index, r() < 0.3, 'all', r)
          if (nx !== null) s = jumpTo(s, nx)
        } else if (op === 8) s = goBack(s) ?? clearUpNext(s)
        const err = valid(s)
        if (err) throw new Error(`seed ${seed} bước ${step} op ${op}: ${err}`)
      }
    }
  })
})
