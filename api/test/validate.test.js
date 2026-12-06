import { test } from 'node:test'
import assert from 'node:assert/strict'
import { isMp3Head, validName, validTitle, validUsername } from '../src/validate.js'

test('tên đăng nhập: 3 đến 20 ký tự chữ thường, số, gạch dưới', () => {
  assert.equal(validUsername('abc'), true)
  assert.equal(validUsername('ab'), false)
  assert.equal(validUsername('Abc'), false)
  assert.equal(validUsername('a'.repeat(21)), false)
})

test('tiêu đề và tên đếm theo ký tự, không theo byte', () => {
  assert.equal(validTitle('ộ'.repeat(120)), true) // 120 ký tự, mỗi ký tự 3 byte trong UTF-8
  assert.equal(validTitle('ộ'.repeat(121)), false)
  assert.equal(validName('   ', 80), false)
  assert.equal(validName('x'.repeat(80), 80), true)
})

test('mp3: nhận ID3 hoặc khung đồng bộ MPEG, từ chối file khác', () => {
  assert.equal(isMp3Head(Buffer.from('ID3\x04\x00', 'latin1')), true)
  assert.equal(isMp3Head(Buffer.from([0xff, 0xfb, 0x90, 0x64])), true)
  assert.equal(isMp3Head(Buffer.from('<?php', 'latin1')), false)
  assert.equal(isMp3Head(Buffer.from([0xff])), false)
})
