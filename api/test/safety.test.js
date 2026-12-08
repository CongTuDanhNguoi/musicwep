import assert from 'node:assert/strict'
import { mkdtemp, readdir, rm, utimes, writeFile } from 'node:fs/promises'
import http from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { createApp } from '../src/app.js'
import { trackVisible } from '../src/routes/tracks.js'

test('ai được xem một bài', () => {
  const t = { owner_id: 1, visibility: 'private', hidden_by_admin: 0, deleted_at: null }
  assert.equal(trackVisible(t, 1), true)
  assert.equal(trackVisible(t, 2), false)
  assert.equal(trackVisible({ ...t, visibility: 'members' }, 2), true)
  assert.equal(trackVisible({ ...t, visibility: 'members', hidden_by_admin: 1 }, 2), false)
  assert.equal(trackVisible({ ...t, deleted_at: '2026-01-01' }, 1), false)
})

test('khởi động dọn file tạm cũ; người chưa đăng nhập không ghi được gì xuống đĩa', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'ncp-'))
  const tmp = join(dir, 'tmp')
  const cfg = { secret: 'x'.repeat(40), storageDir: dir, staticDir: dir, diskWarnBytes: 1 }
  await createApp(cfg)
  await writeFile(join(tmp, 'cu'), 'a')
  await utimes(join(tmp, 'cu'), new Date(0), new Date(0))
  await writeFile(join(tmp, 'moi'), 'a')
  const srv = http.createServer(await createApp(cfg))
  await new Promise((r) => srv.listen(0, r))
  t.after(async () => { srv.closeAllConnections(); srv.close(); await rm(dir, { recursive: true, force: true }) })
  assert.deepEqual(await readdir(tmp), ['moi'])
  for (const [url, field] of [['/api/me/avatar', 'avatar'], ['/api/books/1/cover', 'cover'], ['/api/tracks/1/cover', 'cover'], ['/api/tracks/upload', 'audio']]) {
    const body = new FormData()
    body.set(field, new Blob([new Uint8Array(100_000)]), 'x.jpg')
    const r = await fetch(`http://127.0.0.1:${srv.address().port}${url}`, { method: 'POST', body, headers: { 'X-Requested-With': 'fetch' } })
    assert.equal(r.status, 401, url)
    assert.deepEqual(await readdir(tmp), ['moi'], url)
  }
})
