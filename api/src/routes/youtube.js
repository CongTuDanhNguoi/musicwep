import { ApiError, requireUser } from '../http.js'

// Chỉ tải từ máy chủ ảnh của YouTube, đường dẫn dựng từ mã video đã kiểm, không mở link người dùng gửi.
// maxresdefault không phải video nào cũng có, mqdefault thì luôn có (cùng tỉ lệ 16:9).
export async function youtubeThumb(id, get = fetch) {
  if (!/^[\w-]{11}$/.test(id)) throw new ApiError('youtube_not_found', 404)
  for (const size of ['maxresdefault', 'mqdefault']) {
    const r = await get(`https://i.ytimg.com/vi/${id}/${size}.jpg`, { redirect: 'error', signal: AbortSignal.timeout(8000) }).catch(() => null)
    if (r?.ok) return Buffer.from(await r.arrayBuffer())
  }
  throw new ApiError('youtube_not_found', 404)
}

export function registerYoutubeRoutes(router) {
  router.get('/youtube-cover/:id', async (req, res) => {
    await requireUser(req)
    const image = await youtubeThumb(req.params.id)
    res.set('Cache-Control', 'private, max-age=3600').type('image/jpeg').send(image)
  })
}
