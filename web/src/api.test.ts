import { describe, expect, it } from 'vitest'
import { ApiFail, coverUrl, errorText, streamUrl } from './api'

describe('api helpers', () => {
  it('dịch mã lỗi sang tiếng Việt', () => {
    expect(errorText(new ApiFail('invite_invalid', 422))).toContain('Thiệp mời')
  })
  it('mã lỗi lạ vẫn ra câu chung, không lộ mã', () => {
    expect(errorText(new ApiFail('xyz', 500))).toBe('Có lỗi xảy ra.')
  })
  it('lỗi mạng ra câu riêng', () => {
    expect(errorText(new TypeError('Failed to fetch'))).toContain('kết nối')
  })
  it('đường dẫn phát và hình bìa đi qua API có kiểm quyền', () => {
    expect(streamUrl(7)).toBe('/api/tracks/7/stream')
    expect(coverUrl(7)).toBe('/api/tracks/7/cover')
  })
})
