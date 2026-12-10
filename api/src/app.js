import express from 'express'
import { mkdir, readdir, stat, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { ApiError, requireCsrfHeader, setSecret } from './http.js'
import { registerAuthRoutes } from './routes/auth.js'
import { registerTrackRoutes } from './routes/tracks.js'
import { registerPlaylistRoutes } from './routes/playlists.js'
import { registerHistoryRoutes } from './routes/history.js'
import { registerBookRoutes } from './routes/books.js'
import { registerAdminRoutes } from './routes/admin.js'
import { registerAvatarRoutes } from './routes/avatar.js'
import { registerYoutubeRoutes } from './routes/youtube.js'
import { registerBgmRoutes } from './routes/bgm.js'

const CSP = "default-src 'self'; img-src 'self' data:; media-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'"

// Những đường dẫn của mã nguồn và dữ liệu không được phục vụ như file tĩnh.
const PRIVATE_PATH = /^\/(server\.js|package(-lock)?\.json|node_modules|api|db|scripts|storage)(\/|$)/

// File tải dở còn lại sau khi máy chủ khởi động lại. Chỉ xóa file cũ hơn một ngày, kẻo đụng bản đang chạy song song.
async function clearOldUploads(dir) {
  for (const name of await readdir(dir)) {
    const path = join(dir, name)
    const s = await stat(path).catch(() => null)
    if (s?.isFile() && Date.now() - s.mtimeMs > 86400_000) await unlink(path).catch(() => {})
  }
}

function errorHandler(err, req, res, _next) {
  if (err instanceof ApiError) return res.status(err.status).json({ error: err.code })
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'bad_json' })
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'bad_request' })
  // Lỗi 4xx của Express (ví dụ file giao diện không có) giữ nguyên mã, không đổi thành 500.
  if (err.status >= 400 && err.status < 500) return res.status(err.status).json({ error: err.status === 404 ? 'not_found' : 'bad_request' })
  console.error(err)
  res.status(500).json({ error: 'server_error' })
}

export async function createApp(cfg) {
  setSecret(cfg.secret)
  for (const d of ['audio', 'covers', 'tmp']) {
    await mkdir(join(cfg.storageDir, d), { recursive: true })
  }
  await clearOldUploads(join(cfg.storageDir, 'tmp'))

  const app = express()
  app.disable('x-powered-by')
  // Hosting đặt máy chủ sau một proxy HTTPS, cần tin header X-Forwarded-Proto để cookie có cờ Secure.
  app.set('trust proxy', 1)

  app.use((req, res, next) => {
    res.set({
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'same-origin',
      'X-Robots-Tag': 'noindex, nofollow',
      'Content-Security-Policy': CSP,
    })
    next()
  })

  const api = express.Router()
  api.use(requireCsrfHeader)
  api.use(express.json({ limit: '64kb' }))
  registerAuthRoutes(api)
  registerTrackRoutes(api, cfg)
  registerPlaylistRoutes(api)
  registerHistoryRoutes(api)
  registerBookRoutes(api, cfg)
  registerAdminRoutes(api, cfg)
  registerAvatarRoutes(api, cfg)
  registerYoutubeRoutes(api)
  registerBgmRoutes(api, cfg)
  api.use((req, res, next) => next(new ApiError('not_found', 404)))
  app.use('/api', api)

  app.use((req, res, next) => (PRIVATE_PATH.test(req.path) ? next(new ApiError('not_found', 404)) : next()))
  app.use(express.static(cfg.staticDir, { index: 'index.html', dotfiles: 'ignore' }))
  // Mọi đường dẫn khác của giao diện đều trả index.html (đơn ứng dụng một trang).
  app.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next()
    res.sendFile(join(cfg.staticDir, 'index.html'))
  })

  app.use(errorHandler)
  return app
}
