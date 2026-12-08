import { describe, expect, it } from 'vitest'
import { inAppBrowser } from './format'

describe('inAppBrowser', () => {
  it('nhận ra trình duyệt trong Facebook, bỏ qua Chrome và Safari', () => {
    expect(inAppBrowser('Mozilla/5.0 (iPhone) Mobile/15E148 [FBAN/FBIOS;FBAV/450.0]')).toBe(true)
    expect(inAppBrowser('Mozilla/5.0 (Linux; Android 14) Chrome/120 Mobile [FB_IAB/FB4A;FBAV/440.0;]')).toBe(true)
    expect(inAppBrowser('Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/120 Mobile Safari/537.36')).toBe(false)
    expect(inAppBrowser('Mozilla/5.0 (iPhone) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1')).toBe(false)
  })
})
