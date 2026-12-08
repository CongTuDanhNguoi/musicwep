import { createHmac, timingSafeEqual } from 'node:crypto'
import { one, query } from './db.js'

export class ApiError extends Error {
  constructor(code, status = 400) {
    super(code)
    this.code = code
    this.status = status
  }
}

const COOKIE = 'ncp'
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000

let secret = ''
export function setSecret(s) {
  secret = s
}

// Yêu cầu đổi dữ liệu phải có header riêng: form từ trang khác không gửi được header này.
export function requireCsrfHeader(req, res, next) {
  if (req.method !== 'GET' && req.method !== 'HEAD' && req.get('X-Requested-With') !== 'fetch') {
    return next(new ApiError('csrf', 403))
  }
  next()
}

export function isHttps(req) {
  return req.secure || req.get('x-forwarded-proto') === 'https'
}

// Phiên là cookie có chữ ký HMAC: không cần lưu gì trên server.
function sign(payload) {
  return createHmac('sha256', secret).update(payload).digest('base64url')
}

// Dấu của mật khẩu nằm trong cookie: đổi hay đặt lại mật khẩu thì các phiên cũ tự hết hiệu lực.
export const passwordStamp = (hash) => sign(`pw:${hash}`).slice(0, 16)
// Cookie phát trước khi có dấu thì vẫn nhận, để không bắt mọi người đăng nhập lại (tự hết sau 30 ngày).
export const stillValid = (data, hash) => !data.pv || data.pv === passwordStamp(hash)

export function setSession(req, res, uid, hash) {
  const payload = Buffer.from(JSON.stringify({ uid, pv: passwordStamp(hash), exp: Date.now() + MAX_AGE_MS })).toString('base64url')
  res.cookie(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps(req),
    path: '/',
    maxAge: MAX_AGE_MS,
  })
}

export function clearSession(req, res) {
  res.clearCookie(COOKIE, { path: '/', secure: isHttps(req), httpOnly: true, sameSite: 'lax' })
}

function readSession(req) {
  const header = req.get('cookie') || ''
  const part = header.split(';').map((p) => p.trim()).find((p) => p.startsWith(`${COOKIE}=`))
  if (!part) return null
  const raw = decodeURIComponent(part.slice(COOKIE.length + 1))
  const dot = raw.lastIndexOf('.')
  if (dot < 0) return null
  const payload = raw.slice(0, dot)
  const given = Buffer.from(raw.slice(dot + 1))
  const want = Buffer.from(sign(payload))
  if (given.length !== want.length || !timingSafeEqual(given, want)) return null
  const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
  return data.exp > Date.now() ? data : null
}

// Trả về người dùng đang đăng nhập (đã kiểm tra còn hoạt động), hoặc null.
export async function currentUser(req) {
  if (req.user !== undefined) return req.user
  const data = readSession(req)
  const row = data && (await one('SELECT id, username, display_name, is_admin, password_hash FROM users WHERE id = ? AND is_active = 1', [data.uid]))
  if (!row || !stillValid(data, row.password_hash)) return (req.user = null)
  const { password_hash, ...user } = row
  return (req.user = user)
}

export async function requireUser(req) {
  const u = await currentUser(req)
  if (!u) throw new ApiError('unauthorized', 401)
  return u
}

export async function requireAdmin(req) {
  const u = await requireUser(req)
  if (!u.is_admin) throw new ApiError('forbidden', 403)
  return u
}

// Chặn đoán: quá 5 lần sai trong 15 phút theo cặp (IP, khóa) thì 429.
export async function checkAttempts(req, key) {
  const row = await one(
    'SELECT COUNT(*) AS n FROM login_attempts WHERE ip = ? AND username = ? AND at > (NOW() - INTERVAL 15 MINUTE)',
    [req.ip, key],
  )
  if (Number(row.n) >= 5) throw new ApiError('too_many_attempts', 429)
}

export async function recordAttempt(req, key) {
  await query('DELETE FROM login_attempts WHERE at < (NOW() - INTERVAL 1 DAY)')
  await query('INSERT INTO login_attempts (ip, username) VALUES (?, ?)', [req.ip, key])
}
