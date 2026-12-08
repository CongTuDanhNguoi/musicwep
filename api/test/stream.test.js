import assert from 'node:assert/strict'
import fs from 'node:fs'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import http from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import express from 'express'
import { sendRanged } from '../src/media.js'

test('người nghe ngắt giữa chừng thì file được đóng', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'ncp-'))
  const file = join(dir, 'a.mp3')
  await writeFile(file, Buffer.alloc(30_000_000))
  const streams = []
  const real = fs.ReadStream.prototype._construct
  t.mock.method(fs.ReadStream.prototype, '_construct', function (cb) { streams.push(this); return real.call(this, cb) })
  const app = express().get('/', (req, res) => sendRanged(req, res, file, 'audio/mpeg', 'no-store'))
  const srv = app.listen(0)
  t.after(async () => { srv.closeAllConnections(); srv.close(); await rm(dir, { recursive: true, force: true }) })
  await new Promise((done) => {
    const q = http.get({ port: srv.address().port }, (res) => res.once('data', () => { q.destroy(); done() }))
  })
  await new Promise((r) => setTimeout(r, 500))
  assert.equal(streams.length, 1)
  assert.equal(streams[0].destroyed, true)
})
