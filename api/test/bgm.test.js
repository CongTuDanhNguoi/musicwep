import assert from 'node:assert/strict'
import { mkdtemp, readdir, rm } from 'node:fs/promises'
import http from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { createApp } from '../src/app.js'
import { slotStore } from '../src/routes/bgm.js'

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
  const headers = { 'X-Requested-With': 'fetch' }
  const body = new FormData()
  body.set('audio', new Blob([new Uint8Array(100_000)]), 'x.mp3')
  assert.equal(await status('/admin/bgm/gate', { method: 'POST', headers, body }), 401)
  assert.equal(await status('/admin/bgm/gate', { method: 'DELETE', headers }), 401)
  assert.equal(await status('/admin/bgm'), 401)
  assert.deepEqual(await readdir(join(dir, 'tmp')), []) // người lạ không ghi được gì xuống đĩa
})

test('đổi nhiều phần cùng lúc không mất lựa chọn nào', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'bgm-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const store = slotStore(join(dir, 'bgm.json'))
  await Promise.all([store.save('gate', 1), store.save('home', 2), store.save('study', 3)])
  assert.deepEqual(await store.read(), { gate: 1, home: 2, study: 3 })
})

test('thêm đoạn đánh dấu dồn dập không mất đoạn nào; người lạ không đọc được', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'marks-'))
  const srv = http.createServer(await createApp({ secret: 'x'.repeat(40), storageDir: dir, staticDir: dir, diskWarnBytes: 1 }))
  await new Promise((r) => srv.listen(0, r))
  t.after(async () => { srv.closeAllConnections(); srv.close(); await rm(dir, { recursive: true, force: true }) })
  const store = slotStore(join(dir, '1.json'))
  await Promise.all([1, 2, 3].map((n) => store.save(9, (list = []) => [...list, n])))
  assert.deepEqual(await store.read(), { 9: [1, 2, 3] })
  assert.equal((await fetch(`http://127.0.0.1:${srv.address().port}/api/books/1/marks`)).status, 401)
})
