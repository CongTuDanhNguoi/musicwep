import { createReadStream, promises as fs } from 'node:fs'
import { extname } from 'node:path'
import { pipeline } from 'node:stream'
import { ApiError } from './http.js'
import { isMp3Head, MAX_COVER_SIDE } from './validate.js'

// Tải sharp khi cần, không tải lúc khởi động: nếu thư viện native lỗi trên hosting thì app vẫn chạy, chỉ upload ảnh bị lỗi.
let sharpLib = null
async function loadSharp() {
  sharpLib ??= (await import('sharp')).default
  return sharpLib
}

// Âm thanh: nhạc chỉ mp3; sách nói thêm m4a và m4b (họ MP4: có khối 'ftyp' ở byte 4).
// Trả về mã lỗi, hoặc null nếu file đúng định dạng.
export async function audioError(path, origName, size, kind = 'music') {
  if (!size) return 'audio_empty'
  const ext = extname(origName).toLowerCase()
  const allowed = kind === 'audio' ? ['.mp3', '.m4a', '.m4b'] : ['.mp3']
  if (!allowed.includes(ext)) return 'audio_type'
  const fh = await fs.open(path, 'r')
  try {
    const head = Buffer.alloc(12)
    const { bytesRead } = await fh.read(head, 0, 12, 0)
    const h = head.subarray(0, bytesRead)
    const isMp4 = h.length >= 8 && h.subarray(4, 8).toString('latin1') === 'ftyp'
    if (ext === '.mp3') return isMp3Head(h.subarray(0, 4)) ? null : 'audio_type'
    return isMp4 ? null : 'audio_type'
  } finally {
    await fh.close()
  }
}

export const MAX_IMAGE_BYTES = 15 * 1024 * 1024

// Trả về mã lỗi, hoặc null nếu là ảnh jpg/png/webp đủ kích thước.
export async function coverError(path, size) {
  if (!size) return 'cover_empty'
  let meta
  try {
    const sharp = await loadSharp()
    meta = await sharp(path, { limitInputPixels: 50_000_000 }).metadata()
  } catch {
    return 'cover_type'
  }
  if (!['jpeg', 'png', 'webp'].includes(meta.format)) return 'cover_type'
  if (meta.width > MAX_COVER_SIDE || meta.height > MAX_COVER_SIDE) return 'cover_too_large'
  return null
}

// Vẽ lại thành JPEG vuông 600x600 (cắt giữa): bỏ siêu dữ liệu và mọi thứ lạ nhúng trong ảnh.
export async function redrawCover(src, dest) {
  const sharp = await loadSharp()
  await sharp(src)
    .rotate() // xoay theo thông tin của máy ảnh trước khi nó bị bỏ đi
    .resize(600, 600, { fit: 'cover', position: 'centre' })
    .jpeg({ quality: 85 })
    .toFile(dest)
}

// Bìa sách đúng dáng quyển sách (3:4): giữ trọn ảnh, chỗ trống lấp bằng chính ảnh đó làm mờ và tối đi.
export async function redrawBookCover(src, dest) {
  const sharp = await loadSharp()
  const front = await sharp(src).rotate().resize(600, 800, { fit: 'inside' }).png().toBuffer()
  const back = await sharp(src).rotate().resize(600, 800, { fit: 'cover' }).blur(24).modulate({ brightness: 0.55 }).png().toBuffer()
  await sharp(back).composite([{ input: front }]).jpeg({ quality: 85 }).toFile(dest)
}

// Bìa bài hát giữ nguyên tỉ lệ ảnh gốc, chỉ thu nhỏ; cũng được vẽ lại để bỏ siêu dữ liệu.
export async function redrawTrackCover(src, dest) {
  const sharp = await loadSharp()
  await sharp(src).rotate().resize(800, 800, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 85 }).toFile(dest)
}

// Gửi file có hỗ trợ Range (để tua bài). Chỉ nhận dạng bytes=a-b, bytes=a-, bytes=-n.
export async function sendRanged(req, res, path, mime, cache) {
  let stat
  try {
    stat = await fs.stat(path)
  } catch {
    throw new ApiError('not_found', 404)
  }
  if (!stat.isFile()) throw new ApiError('not_found', 404)
  const size = stat.size
  let start = 0
  let end = size - 1
  let status = 200
  const range = req.get('range')
  if (range) {
    const m = /^bytes=(\d*)-(\d*)$/.exec(range.trim())
    if (!m || (m[1] === '' && m[2] === '')) {
      res.set('Content-Range', `bytes */${size}`).status(416).end()
      return
    }
    if (m[1] === '') {
      start = Math.max(0, size - Number(m[2]))
    } else {
      start = Number(m[1])
      if (m[2] !== '') end = Math.min(end, Number(m[2]))
    }
    if (start > end || start >= size) {
      res.set('Content-Range', `bytes */${size}`).status(416).end()
      return
    }
    status = 206
    res.set('Content-Range', `bytes ${start}-${end}/${size}`)
  }
  res.status(status)
  res.set({
    'Content-Type': mime,
    'Accept-Ranges': 'bytes',
    'Content-Length': String(end - start + 1),
    'Cache-Control': cache,
    'Content-Disposition': 'inline',
  })
  // pipeline đóng file cả khi người nghe ngắt giữa chừng (tua, đổi bài); pipe() thì để file mở mãi.
  pipeline(createReadStream(path, { start, end }), res, () => {})
}
