import { test } from 'node:test'
import assert from 'node:assert/strict'
import { youtubeThumb } from '../src/routes/youtube.js'

test('ảnh bìa youtube: lùi về cỡ nhỏ, từ chối mã lạ và video không có', async () => {
  const seen = []
  const get = async (url) => { seen.push(url); return { ok: url.endsWith('mqdefault.jpg'), arrayBuffer: async () => new Uint8Array([1, 2]).buffer } }
  assert.equal((await youtubeThumb('dQw4w9WgXcQ', get)).length, 2)
  assert.deepEqual(seen.map((u) => u.split('/').pop()), ['maxresdefault.jpg', 'mqdefault.jpg'])
  assert.ok(seen.every((u) => u.startsWith('https://i.ytimg.com/vi/dQw4w9WgXcQ/')))
  await assert.rejects(youtubeThumb('../../etc/pw', get), { code: 'youtube_not_found' })
  await assert.rejects(youtubeThumb('dQw4w9WgXcQ', async () => ({ ok: false })), { code: 'youtube_not_found' })
  assert.equal(seen.length, 2)
})
