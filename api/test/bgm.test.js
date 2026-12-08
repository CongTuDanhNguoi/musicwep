import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import http from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { createApp } from '../src/app.js'
import { canBeBgm, slotStore } from '../src/routes/bgm.js'

test('nhạc nền: người lạ chỉ chạm được phần màn mở đầu, không đổi được bài', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'bgm-'))
  const srv = http.createServer(await createApp({ secret: 'x'.repeat(40), storageDir: dir, staticDir: dir, diskWarnBytes: 1 }))
  await new Promise((r) => srv.listen(0, r))
  t.after(async () => { srv.closeAllConnections(); srv.close(); await rm(dir, { recursive: true, force: true }) })
  const status = async (url, init) => (await fetch(`http://127.0.0.1:${srv.address().port}/api${url}`, init)).status

  assert.deepEqual(await (await fetch(`http://127.0.0.1:${srv.address().port}/api/bgm`)).json(), { gate: 0, home: 0, study: 0 })
  assert.equal(await status('/bgm/gate'), 404) // chưa chọn bài
  assert.equal(await status('/bgm/home'), 401)
  assert.equal(await status('/bgm/study'), 401)
  assert.equal(await status('/bgm/khac'), 404)
  const put = { method: 'PUT', headers: { 'X-Requested-With': 'fetch', 'Content-Type': 'application/json' }, body: '{"track_id":1}' }
  assert.equal(await status('/admin/bgm/gate', put), 401)
})

test('bài nào được làm nhạc nền', () => {
  const ok = { kind: 'music', visibility: 'members', deleted_at: null, hidden_by_admin: 0 }
  assert.equal(canBeBgm(ok), true)
  assert.equal(canBeBgm({ ...ok, visibility: 'private' }), false)
  assert.equal(canBeBgm({ ...ok, hidden_by_admin: 1 }), false)
  assert.equal(canBeBgm({ ...ok, deleted_at: '2026-12-08' }), false)
  assert.equal(canBeBgm({ ...ok, kind: 'audio' }), false)
  assert.equal(canBeBgm(null), false)
})

test('đổi nhiều phần cùng lúc không mất lựa chọn nào', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'bgm-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const store = slotStore(join(dir, 'bgm.json'))
  await Promise.all([store.save('gate', 1), store.save('home', 2), store.save('study', 3)])
  assert.deepEqual(await store.read(), { gate: 1, home: 2, study: 3 })
})
