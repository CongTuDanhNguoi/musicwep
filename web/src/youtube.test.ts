import { describe, expect, it } from 'vitest'
import { youtubeId } from './youtube'

describe('youtubeId', () => {
  it('nhận watch, youtu.be, shorts, music, thiếu https', () => {
    for (const l of ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10', 'https://youtu.be/dQw4w9WgXcQ?si=abc', 'youtube.com/shorts/dQw4w9WgXcQ', 'https://music.youtube.com/watch?v=dQw4w9WgXcQ', ' m.youtube.com/live/dQw4w9WgXcQ '])
      expect(youtubeId(l)).toBe('dQw4w9WgXcQ')
  })
  it('từ chối link khác và mã sai', () => {
    for (const l of ['', 'abc', 'https://example.com/watch?v=dQw4w9WgXcQ', 'https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ', 'https://youtu.be/ngan', 'https://youtube.com/@kenh'])
      expect(youtubeId(l)).toBeNull()
  })
})
