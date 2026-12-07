import { test } from 'node:test'
import assert from 'node:assert/strict'
import { passwordStamp, setSecret, stillValid } from '../src/http.js'

test('đổi mật khẩu thì phiên cũ hết hiệu lực; cookie phát trước bản này vẫn dùng được', () => {
  setSecret('khoa-thu')
  const data = { uid: 1, pv: passwordStamp('hash-cu') }
  assert.equal(stillValid(data, 'hash-cu'), true)
  assert.equal(stillValid(data, 'hash-moi'), false)
  assert.equal(stillValid({ uid: 1 }, 'hash-moi'), true)
})
