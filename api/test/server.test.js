// Kiểm tra không cần database: máy chủ khởi động, chặn CSRF, không lộ mã nguồn, trả JSON cho lỗi.
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'node:http'
import { createApp } from '../src/app.js'

let server
let base
let staticDir

before(async () => {
  staticDir = await mkdtemp(join(tmpdir(), 'bch-'))
  await writeFile(join(staticDir, 'index.html'), '<!doctype html><title>Bạch Câu Hiên</title>')
  await writeFile(join(staticDir, 'server.js'), 'secret code')
  const cfg = { secret: 'test-secret', storageDir: staticDir, staticDir, diskWarnBytes: 1 }
  const app = await createApp(cfg)
  server = createServer(app)
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  base = `http://127.0.0.1:${server.address().port}`
})

after(() => server?.close())

test('/api/me không đăng nhập: 401 JSON', async () => {
  const r = await fetch(`${base}/api/me`)
  assert.equal(r.status, 401)
  assert.deepEqual(await r.json(), { error: 'unauthorized' })
})

test('POST thiếu header X-Requested-With: 403 csrf', async () => {
  const r = await fetch(`${base}/api/auth/logout`, { method: 'POST' })
  assert.equal(r.status, 403)
  assert.deepEqual(await r.json(), { error: 'csrf' })
})

test('đường dẫn API lạ: 404 JSON', async () => {
  const r = await fetch(`${base}/api/khong-co`)
  assert.equal(r.status, 404)
})

test('mã nguồn không được tải về', async () => {
  const r = await fetch(`${base}/server.js`)
  assert.equal(r.status, 404)
})

test('trang giao diện trả index.html kèm header bảo mật', async () => {
  const r = await fetch(`${base}/bat-ky/duong-dan`)
  assert.equal(r.status, 200)
  assert.match(await r.text(), /Bạch Câu Hiên/)
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff')
  assert.match(r.headers.get('content-security-policy'), /frame-ancestors 'none'/)
})
