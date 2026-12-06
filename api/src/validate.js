export const MAX_AUDIO_BYTES = 20 * 1024 * 1024
export const MAX_COVER_BYTES = 3 * 1024 * 1024
export const MAX_COVER_SIDE = 4000
export const USER_QUOTA_BYTES = 300 * 1024 * 1024
export const MAX_PLAYLIST_TRACKS = 500

export function validUsername(s) {
  return /^[a-z0-9_]{3,20}$/.test(s)
}

// Đếm ký tự theo code point (giống mb_strlen bên PHP), không đếm byte.
export function validName(s, max) {
  const n = [...s.trim()].length
  return n >= 1 && n <= max
}

export function validTitle(s) {
  return validName(s, 120)
}

// Mục đích: xác nhận file là mp3 thật, không tin đuôi tên file. Kiểm tra mã nhận dạng ID3 hoặc khung đồng bộ MPEG.
export function isMp3Head(buf) {
  if (buf.length < 3) return false
  if (buf.subarray(0, 3).toString('latin1') === 'ID3') return true
  return buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0
}
