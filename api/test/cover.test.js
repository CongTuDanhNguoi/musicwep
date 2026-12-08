import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import { redrawBookCover, redrawTrackCover } from '../src/media.js'

test('bìa sách: ảnh ngang 16:9 giữ trọn trong khung 3:4', async (t) => {
  sharp.cache(false) // Windows không xoá được file còn bị giữ
  const dir = await mkdtemp(join(tmpdir(), 'bia-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  // nền đỏ, mép trái xanh lá: nếu bị cắt giữa thì mép xanh biến mất
  const edge = await sharp({ create: { width: 80, height: 720, channels: 3, background: '#00ff00' } }).png().toBuffer()
  await sharp({ create: { width: 1280, height: 720, channels: 3, background: '#ff0000' } })
    .composite([{ input: edge, left: 0, top: 0 }]).png().toFile(join(dir, 'a.png'))
  await redrawBookCover(join(dir, 'a.png'), join(dir, 'b.jpg'))
  const { data, info } = await sharp(join(dir, 'b.jpg')).raw().toBuffer({ resolveWithObject: true })
  assert.deepEqual([info.width, info.height], [600, 800])
  const at = (x, y) => [...data.subarray((y * 600 + x) * info.channels, (y * 600 + x) * info.channels + 3)]
  assert.ok(at(10, 400)[1] > 200, 'mép trái của ảnh gốc phải còn')
  assert.ok(at(300, 400)[0] > 240, 'ảnh chính giữ nguyên độ sáng')
  assert.ok(at(300, 20)[0] < 180, 'chỗ trống là nền tối')
})

test('bìa bài hát giữ nguyên tỉ lệ gốc', async (t) => {
  sharp.cache(false)
  const dir = await mkdtemp(join(tmpdir(), 'bia-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await sharp({ create: { width: 1280, height: 720, channels: 3, background: '#ff0000' } }).png().toFile(join(dir, 'a.png'))
  await redrawTrackCover(join(dir, 'a.png'), join(dir, 'b.jpg'))
  const m = await sharp(join(dir, 'b.jpg')).metadata()
  assert.deepEqual([m.width, m.height], [800, 450])
})
