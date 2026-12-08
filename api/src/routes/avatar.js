import { promises as fs } from 'node:fs'
import { join } from 'node:path'
import multer from 'multer'
import { ApiError, requireUser } from '../http.js'
import { coverError, MAX_IMAGE_BYTES, redrawCover, sendRanged } from '../media.js'

// Ảnh đại diện lưu thành storage/avatars/<id>.jpg, nên không cần cột mới trong DB.
export function registerAvatarRoutes(router, cfg) {
  const dir = join(cfg.storageDir, 'avatars')
  const upload = multer({ dest: join(cfg.storageDir, 'tmp'), limits: { files: 1, fileSize: MAX_IMAGE_BYTES } }).single('avatar')

  // Chỉ người đã đăng nhập mới xem được ảnh đại diện.
  router.get('/users/:id/avatar', async (req, res) => {
    await requireUser(req)
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id < 1) throw new ApiError('not_found', 404)
    await sendRanged(req, res, join(dir, `${id}.jpg`), 'image/jpeg', 'private, no-cache')
  })

  router.post('/me/avatar', (req, res, next) => {
    requireUser(req).then(() => upload(req, res, async (err) => {
      const f = req.file
      const cleanup = () => (f ? fs.unlink(f.path).catch(() => {}) : null)
      try {
        if (err) throw new ApiError('upload_failed', 400)
        const u = await requireUser(req)
        if (!f) throw new ApiError('cover_missing', 422)
        const bad = await coverError(f.path, f.size)
        if (bad) throw new ApiError(bad, 422)
        await fs.mkdir(dir, { recursive: true })
        await redrawCover(f.path, join(dir, `${u.id}.jpg`))
        await cleanup()
        res.json({ ok: true })
      } catch (e) {
        await cleanup()
        next(e)
      }
    }), next)
  })
}
