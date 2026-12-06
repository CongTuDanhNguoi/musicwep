import { randomBytes, randomInt } from 'node:crypto'
import bcrypt from 'bcryptjs'
import { one, query } from '../db.js'
import { ApiError, requireAdmin } from '../http.js'
import { purgeTrack, trackRow } from './tracks.js'

export function registerAdminRoutes(router, cfg) {
  router.get('/admin/users', async (req, res) => {
    await requireAdmin(req)
    const rows = await query(
      `SELECT u.id, u.username, u.display_name, u.is_admin, u.is_active, u.created_at, u.last_login_at,
              (SELECT COUNT(*) FROM tracks t WHERE t.owner_id = u.id AND t.deleted_at IS NULL) AS track_count
       FROM users u ORDER BY u.id`,
    )
    res.json(
      rows.map((r) => ({
        id: Number(r.id),
        username: r.username,
        display_name: r.display_name,
        is_admin: !!r.is_admin,
        is_active: !!r.is_active,
        created_at: r.created_at,
        last_login_at: r.last_login_at,
        track_count: Number(r.track_count),
      })),
    )
  })

  router.patch('/admin/users/:id', async (req, res) => {
    const me = await requireAdmin(req)
    const id = Number(req.params.id)
    const b = req.body ?? {}
    if (!(await one('SELECT id FROM users WHERE id = ?', [id]))) throw new ApiError('not_found', 404)
    const touchesRole = Object.hasOwn(b, 'is_active') || Object.hasOwn(b, 'is_admin')
    if (touchesRole && id === me.id) throw new ApiError('cannot_change_self', 422)

    const out = { ok: true }
    for (const col of ['is_active', 'is_admin']) {
      if (Object.hasOwn(b, col)) await query(`UPDATE users SET ${col} = ? WHERE id = ?`, [b[col] ? 1 : 0, id])
    }
    if (b.reset_password) {
      // Mật khẩu tạm chỉ hiện đúng một lần ở phản hồi này.
      const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789'
      let tmp = ''
      for (let i = 0; i < 12; i++) tmp += alphabet[randomInt(alphabet.length)]
      await query('UPDATE users SET password_hash = ? WHERE id = ?', [await bcrypt.hash(tmp, 10), id])
      out.temp_password = tmp
    }
    res.json(out)
  })

  router.get('/admin/invites', async (req, res) => {
    await requireAdmin(req)
    const rows = await query('SELECT id, code, max_uses, used_count, expires_at, revoked, created_at FROM invite_codes ORDER BY id DESC LIMIT 200')
    res.json(
      rows.map((r) => ({
        id: Number(r.id),
        code: r.code,
        max_uses: Number(r.max_uses),
        used_count: Number(r.used_count),
        expires_at: r.expires_at,
        revoked: !!r.revoked,
      })),
    )
  })

  router.post('/admin/invites', async (req, res) => {
    const me = await requireAdmin(req)
    const b = req.body ?? {}
    const uses = Math.max(1, Math.min(100, Number(b.max_uses ?? 1) | 0))
    const days = Math.max(0, Math.min(365, Number(b.days ?? 7) | 0))
    const code = randomBytes(5).toString('hex').slice(0, 10).toUpperCase()
    const expires = days > 0 ? new Date(Date.now() + days * 86400000) : null
    await query('INSERT INTO invite_codes (code, created_by, max_uses, expires_at) VALUES (?, ?, ?, ?)', [code, me.id, uses, expires])
    res.status(201).json({ code })
  })

  router.delete('/admin/invites/:id', async (req, res) => {
    await requireAdmin(req)
    await query('UPDATE invite_codes SET revoked = 1 WHERE id = ?', [Number(req.params.id)])
    res.json({ ok: true })
  })

  router.get('/admin/tracks', async (req, res) => {
    await requireAdmin(req)
    const rows = await query(
      `SELECT t.id, t.title, t.visibility, t.size_bytes, t.cover_bytes, t.hidden_by_admin, t.created_at, u.display_name AS owner_name
       FROM tracks t JOIN users u ON u.id = t.owner_id WHERE t.deleted_at IS NULL ORDER BY t.id DESC LIMIT 500`,
    )
    res.json(
      rows.map((r) => ({
        id: Number(r.id),
        title: r.title,
        visibility: r.visibility,
        owner_name: r.owner_name,
        bytes: Number(r.size_bytes) + Number(r.cover_bytes),
        hidden: !!r.hidden_by_admin,
        created_at: r.created_at,
      })),
    )
  })

  router.patch('/admin/tracks/:id', async (req, res) => {
    await requireAdmin(req)
    const t = await trackRow(Number(req.params.id))
    if (t.deleted_at !== null) throw new ApiError('not_found', 404)
    const hidden = req.body?.hidden ? 1 : 0
    await query('UPDATE tracks SET hidden_by_admin = ? WHERE id = ?', [hidden, t.id])
    res.json({ ok: true })
  })

  router.delete('/admin/tracks/:id', async (req, res) => {
    await requireAdmin(req)
    const t = await trackRow(Number(req.params.id))
    if (t.deleted_at !== null) throw new ApiError('not_found', 404)
    await purgeTrack(t, cfg)
    res.json({ ok: true })
  })

  router.get('/admin/stats', async (req, res) => {
    await requireAdmin(req)
    const users = Number((await one('SELECT COUNT(*) AS n FROM users')).n)
    const tracks = Number((await one('SELECT COUNT(*) AS n FROM tracks WHERE deleted_at IS NULL')).n)
    const bytes = Number((await one('SELECT COALESCE(SUM(size_bytes + cover_bytes), 0) AS n FROM tracks WHERE deleted_at IS NULL')).n)
    res.json({
      users,
      tracks,
      bytes_used: bytes,
      warn_bytes: cfg.diskWarnBytes,
      over_warning: bytes >= cfg.diskWarnBytes,
    })
  })
}
