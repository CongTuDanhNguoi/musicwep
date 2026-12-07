import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { audioError } from '../src/media.js'

const dir = mkdtempSync(join(tmpdir(), 'ncp-audio-'))
const mp4 = Buffer.concat([Buffer.from([0, 0, 0, 32]), Buffer.from('ftypM4A '), Buffer.alloc(20)])
const mp3 = Buffer.from([0x49, 0x44, 0x33, 0x04, 0, 0, 0, 0]) // ID3

function file(name, bytes) {
  const p = join(dir, name)
  writeFileSync(p, bytes)
  return p
}

test('nhạc chỉ nhận mp3 thật', async () => {
  assert.equal(await audioError(file('a.mp3', mp3), 'a.mp3', mp3.length), null)
  assert.equal(await audioError(file('b.m4a', mp4), 'b.m4a', mp4.length), 'audio_type')
  assert.equal(await audioError(file('c.mp3', mp4), 'c.mp3', mp4.length), 'audio_type')
})

test('sách nói nhận mp3, m4a, m4b thật và từ chối file giả đuôi', async () => {
  assert.equal(await audioError(file('d.m4b', mp4), 'd.m4b', mp4.length, 'audio'), null)
  assert.equal(await audioError(file('e.m4a', mp4), 'e.m4a', mp4.length, 'audio'), null)
  assert.equal(await audioError(file('f.m4a', mp3), 'f.m4a', mp3.length, 'audio'), 'audio_type')
  assert.equal(await audioError(file('g.wav', mp3), 'g.wav', mp3.length, 'audio'), 'audio_type')
})

test('file rỗng bị từ chối', async () => {
  assert.equal(await audioError(file('h.mp3', Buffer.alloc(0)), 'h.mp3', 0), 'audio_empty')
})
