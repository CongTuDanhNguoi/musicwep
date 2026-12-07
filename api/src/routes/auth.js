import bcrypt from 'bcryptjs'
import { one, query, tx } from '../db.js'
import { ApiError, checkAttempts, clearSession, currentUser, recordAttempt, requireUser, setSession } from '../http.js'
import { validUsername } from '../validate.js'

// Cookie vừa đặt chưa nằm trong req nên currentUser(req) trả null; đọc thẳng theo id.
const userById = (id) => one('SELECT id, username, display_name, is_admin FROM users WHERE id = ? AND is_active = 1', [id])

// Người quen có thể gõ tên đăng nhập hoặc tên hiển thị. Tên hiển thị có thể trùng nên trả về danh sách.
const byName = (name) =>
  query('SELECT id, password_hash, is_active FROM users WHERE (username = ? OR display_name = ?) AND is_active = 1 ORDER BY username = ? DESC LIMIT 5', [name, name, name])
const inviteOk = (c) => !!c && !c.revoked && c.used_count < c.max_uses && (c.expires_at === null || new Date(c.expires_at) > new Date())
// Cột lưu lần thử chỉ dài 40 ký tự.
const attemptKey = (name) => name.slice(0, 40)

export function registerAuthRoutes(router) {
  // Cổng: thư đồng chỉ cho biết tên này có trong nhà hay không. Đoán sai bị chặn như đoán mật khẩu.
  router.post('/auth/knock', async (req, res) => {
    const name = String(req.body?.name ?? '').trim()
    await checkAttempts(req, 'knock')
    if (!name || (await byName(name)).length === 0) {
      await recordAttempt(req, 'knock')
      throw new ApiError('unknown_name', 422)
    }
    res.json({ ok: true })
  })

  router.post('/auth/invite', async (req, res) => {
    await checkAttempts(req, 'register')
    const c = await one('SELECT max_uses, used_count, expires_at, revoked FROM invite_codes WHERE code = ?', [String(req.body?.invite ?? '').trim()])
    if (!inviteOk(c)) {
      await recordAttempt(req, 'register')
      throw new ApiError('invite_invalid', 422)
    }
    res.json({ ok: true })
  })

  // Đoán mã mời cũng bị chặn như đoán mật khẩu.
  router.post('/auth/register', async (req, res) => {
    const b = req.body ?? {}
    const username = String(b.username ?? '').trim().toLowerCase()
    let display = String(b.display_name ?? '').trim()
    const password = String(b.password ?? '')
    const invite = String(b.invite ?? '').trim()

    await checkAttempts(req, 'register')
    if (!validUsername(username)) throw new ApiError('bad_username', 422)
    if (display === '' || [...display].length > 40) display = username
    if ([...password].length < 8) throw new ApiError('weak_password', 422)

    const hash = await bcrypt.hash(password, 10)
    const uid = await tx(async (q) => {
      const [c] = await q('SELECT id, max_uses, used_count, expires_at, revoked FROM invite_codes WHERE code = ? FOR UPDATE', [invite])
      if (!inviteOk(c)) return { bad: true }
      const [taken] = await q('SELECT 1 FROM users WHERE username = ?', [username])
      if (taken) return { taken: true }
      const r = await q('INSERT INTO users (username, display_name, password_hash) VALUES (?, ?, ?)', [username, display, hash])
      await q('UPDATE invite_codes SET used_count = used_count + 1 WHERE id = ?', [c.id])
      return { id: Number(r.insertId) }
    })
    if (uid.bad) {
      await recordAttempt(req, 'register')
      throw new ApiError('invite_invalid', 422)
    }
    if (uid.taken) throw new ApiError('username_taken', 422)

    setSession(req, res, uid.id, hash)
    res.status(201).json(await userById(uid.id))
  })

  router.post('/auth/login', async (req, res) => {
    const b = req.body ?? {}
    const username = String(b.username ?? '').trim().toLowerCase()
    const password = String(b.password ?? '')

    await checkAttempts(req, attemptKey(username))
    let u = null
    for (const row of await byName(username)) {
      if (await bcrypt.compare(password, row.password_hash)) { u = row; break }
    }
    if (!u) {
      await recordAttempt(req, attemptKey(username))
      throw new ApiError('bad_credentials', 401)
    }
    setSession(req, res, Number(u.id), u.password_hash)
    await query('UPDATE users SET last_login_at = NOW() WHERE id = ?', [u.id])
    res.json(await userById(u.id))
  })

  // Đổi mật khẩu: phải biết mật khẩu hiện tại, đoán sai bị chặn như đăng nhập.
  router.put('/auth/password', async (req, res) => {
    const me = await requireUser(req)
    const current = String(req.body?.current ?? '')
    const next = String(req.body?.next ?? '')
    const key = `pw:${me.username}`

    await checkAttempts(req, key)
    if ([...next].length < 8) throw new ApiError('weak_password', 422)
    const row = await one('SELECT password_hash FROM users WHERE id = ?', [me.id])
    if (!(await bcrypt.compare(current, row.password_hash))) {
      await recordAttempt(req, key)
      throw new ApiError('wrong_password', 422)
    }
    if (next === current) throw new ApiError('same_password', 422)
    const hash = await bcrypt.hash(next, 10)
    await query('UPDATE users SET password_hash = ? WHERE id = ?', [hash, me.id])
    setSession(req, res, Number(me.id), hash) // máy đang dùng vẫn đăng nhập
    res.json({ ok: true })
  })

  router.post('/auth/logout', (req, res) => {
    clearSession(req, res)
    res.json({ ok: true })
  })

  router.get('/me', async (req, res) => {
    res.json(await requireUser(req))
  })
}
