import { randomBytes } from 'node:crypto'
import { promises as fs } from 'node:fs'
import { extname, join } from 'node:path'
import multer from 'multer'
import { one, query } from '../db.js'
import { ApiError, requireUser } from '../http.js'
import { audioError, coverError, MAX_IMAGE_BYTES, redrawTrackCover, sendRanged } from '../media.js'
import { validTitle } from '../validate.js'

// Quy tắc xem bài: một chỗ duy nhất. Dùng cho stream, cover, playlist và lịch sử.
export function trackVisible(t, uid) {
  return t.deleted_at === null && Number(t.hidden_by_admin) === 0 && (Number(t.owner_id) === uid || t.visibility === 'members')
}

// Dạng gửi ra ngoài của một bài. r cần có các cột của tracks và owner_name.
export function trackPublic(r, uid) {
  return {
    id: Number(r.id),
    title: r.title,
    visibility: r.visibility,
    has_cover: r.cover_name !== null || !!r.has_cover,
    created_at: r.created_at,
    owner_name: r.owner_name,
    mine: Number(r.owner_id) === uid,
  }
}

export async function trackRow(id) {
  const t = await one('SELECT * FROM tracks WHERE id = ?', [id])
  if (!t) throw new ApiError('not_found', 404)
  return t
}

// Bài không xem được và bài không tồn tại cùng trả 404, để không lộ bài riêng tư.
export async function visibleTrack(id, uid) {
  const t = await trackRow(id)
  if (!trackVisible(t, uid)) throw new ApiError('not_found', 404)
  return t
}

// Xóa là xóa hẳn file khỏi đĩa (để trả lại hạn mức), giữ dòng trong DB đánh dấu đã xóa.
export async function purgeTrack(t, cfg) {
  await fs.unlink(join(cfg.storageDir, 'audio', t.file_name)).catch(() => {})
  if (t.cover_name) await fs.unlink(join(cfg.storageDir, 'covers', t.cover_name)).catch(() => {})
  await query('UPDATE tracks SET deleted_at = NOW(), cover_name = NULL, cover_bytes = 0, size_bytes = 0 WHERE id = ?', [t.id])
}

export function registerTrackRoutes(router, cfg) {
  const tmpDir = join(cfg.storageDir, 'tmp')
  const upload = multer({
    dest: tmpDir,
    limits: { files: 2, fields: 10 }, // không giới hạn dung lượng, nên phải kiểm đăng nhập trước khi nhận file
  }).fields([
    { name: 'audio', maxCount: 1 },
    { name: 'cover', maxCount: 1 },
  ])

  router.get('/tracks', async (req, res) => {
    const u = await requireUser(req)
    const q = String(req.query.q ?? '').trim()
    let sql = `SELECT t.id, t.title, t.visibility, t.size_bytes, t.cover_name,
                      t.created_at, t.owner_id, u.display_name AS owner_name
               FROM tracks t JOIN users u ON u.id = t.owner_id
               WHERE t.deleted_at IS NULL AND t.hidden_by_admin = 0 AND t.kind = 'music'
                 AND (t.owner_id = ? OR t.visibility = 'members')`
    const args = [u.id]
    if (q !== '') {
      sql += ' AND t.title LIKE ?'
      args.push(`%${q.replace(/[\\%_]/g, '\\$&')}%`)
    }
    const rows = await query(`${sql} ORDER BY t.created_at DESC, t.id DESC`, args)
    res.json(rows.map((r) => trackPublic(r, u.id)))
  })

  router.post('/tracks/upload', (req, res, next) => {
    // Người lạ bị từ chối trước khi có byte nào ghi xuống đĩa.
    requireUser(req).then(() => upload(req, res, async (err) => {
      const files = req.files || {}
      const cleanup = () => Promise.all(Object.values(files).flat().map((f) => fs.unlink(f.path).catch(() => {})))
      try {
        if (err) {
          throw new ApiError('upload_failed', 400)
        }
        const u = await requireUser(req)
        const title = String(req.body.title ?? '').trim()
        const vis = req.body.visibility === 'members' ? 'members' : 'private'
        const kind = req.body.kind === 'audio' ? 'audio' : 'music'
        if (!validTitle(title)) throw new ApiError('bad_title', 422)
        if (req.body.rights !== '1') throw new ApiError('rights_required', 422)

        const a = files.audio?.[0]
        if (!a) throw new ApiError('audio_missing', 422)
        const audioErr = await audioError(a.path, a.originalname, a.size, kind)
        if (audioErr) throw new ApiError(audioErr, 422)

        const c = files.cover?.[0]
        if (c) {
          const coverErr = await coverError(c.path, c.size)
          if (coverErr) throw new ApiError(coverErr, 422)
        }

        const audioDir = join(cfg.storageDir, 'audio')
        const coverDir = join(cfg.storageDir, 'covers')
        await fs.mkdir(audioDir, { recursive: true })
        await fs.mkdir(coverDir, { recursive: true })

        const ext = extname(a.originalname).toLowerCase()
        const audioName = `${randomBytes(16).toString('hex')}${ext}`
        const mime = ext === '.mp3' ? 'audio/mpeg' : 'audio/mp4'
        let coverName = null
        let coverBytes = 0
        try {
          await fs.rename(a.path, join(audioDir, audioName))
          if (c) {
            coverName = `${randomBytes(16).toString('hex')}.jpg`
            await redrawTrackCover(c.path, join(coverDir, coverName))
            coverBytes = (await fs.stat(join(coverDir, coverName))).size
          }
          const r = await query(
            `INSERT INTO tracks (owner_id, title, visibility, kind, file_name, mime, size_bytes, cover_name, cover_bytes)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [u.id, title, vis, kind, audioName, mime, a.size, coverName, coverBytes],
          )
          await cleanup()
          res.status(201).json({ id: Number(r.insertId) })
        } catch (e) {
          await fs.unlink(join(audioDir, audioName)).catch(() => {})
          if (coverName) await fs.unlink(join(coverDir, coverName)).catch(() => {})
          throw e
        }
      } catch (e) {
        await cleanup()
        next(e)
      }
    }), next)
  })

  router.patch('/tracks/:id', async (req, res) => {
    const u = await requireUser(req)
    const id = Number(req.params.id)
    const t = await trackRow(id)
    if (Number(t.owner_id) !== u.id || t.deleted_at !== null) throw new ApiError('not_found', 404)
    const b = req.body ?? {}
    const title = Object.hasOwn(b, 'title') ? String(b.title).trim() : t.title
    const vis = b.visibility ?? t.visibility
    if (!validTitle(title) || !['private', 'members'].includes(vis)) throw new ApiError('bad_request', 422)
    await query('UPDATE tracks SET title = ?, visibility = ? WHERE id = ?', [title, vis, id])
    res.json({ ok: true })
  })

  // Đổi hình bìa của bài đã đăng. Hình cũ bị xóa sau khi hình mới đã ghi xong.
  const coverUpload = multer({ dest: tmpDir, limits: { files: 1, fields: 2, fileSize: MAX_IMAGE_BYTES } }).single('cover')
  router.post('/tracks/:id/cover', (req, res, next) => {
    requireUser(req).then(() => coverUpload(req, res, async (err) => {
      const c = req.file
      const cleanup = () => (c ? fs.unlink(c.path).catch(() => {}) : null)
      try {
        if (err) throw new ApiError('upload_failed', 400)
        const u = await requireUser(req)
        const t = await trackRow(Number(req.params.id))
        if (Number(t.owner_id) !== u.id || t.deleted_at !== null) throw new ApiError('not_found', 404)
        if (!c) throw new ApiError('cover_missing', 422)
        const coverErr = await coverError(c.path, c.size)
        if (coverErr) throw new ApiError(coverErr, 422)

        const coverDir = join(cfg.storageDir, 'covers')
        await fs.mkdir(coverDir, { recursive: true })
        const name = `${randomBytes(16).toString('hex')}.jpg`
        await redrawTrackCover(c.path, join(coverDir, name))
        const bytes = (await fs.stat(join(coverDir, name))).size
        await query('UPDATE tracks SET cover_name = ?, cover_bytes = ? WHERE id = ?', [name, bytes, t.id])
        if (t.cover_name) await fs.unlink(join(coverDir, t.cover_name)).catch(() => {})
        await cleanup()
        res.json({ ok: true })
      } catch (e) {
        await cleanup()
        next(e)
      }
    }), next)
  })

  router.delete('/tracks/:id', async (req, res) => {
    const u = await requireUser(req)
    const t = await trackRow(Number(req.params.id))
    if (Number(t.owner_id) !== u.id || t.deleted_at !== null) throw new ApiError('not_found', 404)
    await purgeTrack(t, cfg)
    res.json({ ok: true })
  })

  router.get('/tracks/:id/stream', async (req, res) => {
    const u = await requireUser(req)
    const t = await visibleTrack(Number(req.params.id), u.id)
    await sendRanged(req, res, join(cfg.storageDir, 'audio', t.file_name), 'audio/mpeg', 'private, no-store')
  })

  router.get('/tracks/:id/cover', async (req, res) => {
    const u = await requireUser(req)
    const t = await visibleTrack(Number(req.params.id), u.id)
    if (!t.cover_name) throw new ApiError('not_found', 404)
    // no-cache: đổi hình xong thì trình duyệt hỏi lại, không giữ hình cũ cả ngày.
    await sendRanged(req, res, join(cfg.storageDir, 'covers', t.cover_name), 'image/jpeg', 'private, no-cache')
  })
}
