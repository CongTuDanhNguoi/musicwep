import { randomBytes } from 'node:crypto'
import { existsSync, promises as fs, statSync } from 'node:fs'
import { join } from 'node:path'
import multer from 'multer'
import { one, query, tx } from '../db.js'
import { ApiError, requireUser } from '../http.js'
import { slotStore } from './bgm.js'
import { purgeTrack, trackPublic, trackVisible } from './tracks.js'
import { validName } from '../validate.js'
import { coverError, MAX_IMAGE_BYTES, redrawBookCover, sendRanged } from '../media.js'

// Thư phòng: thể loại riêng của từng người; sách là danh sách chương có thứ tự.
// Sách riêng tư chỉ chủ xem được; sách công khai (members) mọi thành viên nghe được, như bài nhạc công khai.

async function ownGenre(id, uid) {
  const g = await one('SELECT * FROM genres WHERE id = ? AND owner_id = ?', [id, uid])
  if (!g) throw new ApiError('not_found', 404)
  return g
}

// Sửa sách: chỉ chủ sách.
async function ownBook(id, uid) {
  const b = await one("SELECT * FROM playlists WHERE id = ? AND owner_id = ? AND kind = 'book'", [id, uid])
  if (!b) throw new ApiError('not_found', 404) // sách của người khác cũng trả 404
  return b
}

// Xem sách: chủ, hoặc sách đã công khai. Sách riêng của người khác trả 404.
async function visibleBook(id, uid) {
  const b = await one(
    `SELECT p.*, u.display_name AS owner_name FROM playlists p JOIN users u ON u.id = p.owner_id
     WHERE p.id = ? AND p.kind = 'book' AND (p.owner_id = ? OR p.visibility = 'members')`,
    [id, uid],
  )
  if (!b) throw new ApiError('not_found', 404)
  return b
}

// Tên thể loại: một chuỗi, không rỗng, tối đa 40 ký tự.
const genreName = (v) => {
  const name = String(v ?? '').trim()
  if (!validName(name, 40)) throw new ApiError('bad_name', 422)
  return name
}

const progressOut = (pr) =>
  pr ? { track_id: Number(pr.track_id), position_sec: Number(pr.position_sec), speed: Number(pr.speed), updated_at: pr.updated_at } : null

// Danh sách sách kèm chỗ người đang xem đã nghe tới (để có nút "Nghe tiếp").
// position trong playlist_tracks đếm từ 0.
const listBooks = (uid, where, args) =>
  query(
    `SELECT p.id, p.name, p.genre_id, p.visibility, u.display_name AS owner_name,
            (SELECT COUNT(*) FROM playlist_tracks x WHERE x.playlist_id = p.id) AS n,
            cur.position AS cur_pos, bp.updated_at AS heard_at
     FROM playlists p JOIN users u ON u.id = p.owner_id
     LEFT JOIN book_progress bp ON bp.playlist_id = p.id AND bp.user_id = ?
     LEFT JOIN playlist_tracks cur ON cur.playlist_id = p.id AND cur.track_id = bp.track_id
     WHERE p.kind = 'book' AND ${where}
     ORDER BY p.created_at DESC, p.id DESC LIMIT 500`,
    [uid, ...args],
  )

const listItem = (r) => ({
  ...bookSummary(r),
  progress: r.cur_pos === null ? null : { chapter: Number(r.cur_pos) + 1, heard_at: r.heard_at },
})

const visibilityOf = (v) => (v === 'members' ? 'members' : 'private')

export function registerBookRoutes(router, cfg) {
  // Bìa sách là file theo mã sách, không thêm cột nên không phải đổi cấu trúc database.
  const coverDir = join(cfg.storageDir, 'covers')
  const coverPath = (id) => join(coverDir, `book-${Number(id)}.jpg`)
  // cover_v là giờ sửa file (0 = chưa có bìa): web gắn vào địa chỉ ảnh để đổi hình là tải lại ngay.
  const withCover = (b) => ({ ...b, cover_v: Math.floor(statSync(coverPath(b.id), { throwIfNoEntry: false })?.mtimeMs ?? 0) })

  // ----- Thể loại -----
  router.get('/genres', async (req, res) => {
    const u = await requireUser(req)
    const rows = await query(
      `SELECT g.id, g.name, COUNT(p.id) AS n
       FROM genres g LEFT JOIN playlists p ON p.genre_id = g.id AND p.kind = 'book' AND p.owner_id = g.owner_id
       WHERE g.owner_id = ? GROUP BY g.id, g.name ORDER BY g.name`,
      [u.id],
    )
    res.json(rows.map((r) => ({ id: Number(r.id), name: r.name, count: Number(r.n) })))
  })

  router.post('/genres', async (req, res) => {
    const u = await requireUser(req)
    const name = genreName(req.body?.name)
    if (await one('SELECT id FROM genres WHERE owner_id = ? AND name = ?', [u.id, name])) throw new ApiError('duplicate', 409)
    const r = await query('INSERT INTO genres (owner_id, name) VALUES (?, ?)', [u.id, name])
    res.status(201).json({ id: Number(r.insertId) })
  })

  router.patch('/genres/:id', async (req, res) => {
    const u = await requireUser(req)
    const id = Number(req.params.id)
    await ownGenre(id, u.id)
    const name = genreName(req.body?.name)
    if (await one('SELECT id FROM genres WHERE owner_id = ? AND name = ? AND id <> ?', [u.id, name, id])) throw new ApiError('duplicate', 409)
    await query('UPDATE genres SET name = ? WHERE id = ?', [name, id])
    res.json({ ok: true })
  })

  // Xóa thể loại không xóa sách: sách chuyển về "chưa phân loại".
  router.delete('/genres/:id', async (req, res) => {
    const u = await requireUser(req)
    const id = Number(req.params.id)
    await ownGenre(id, u.id)
    await query('UPDATE playlists SET genre_id = NULL WHERE genre_id = ? AND owner_id = ?', [id, u.id])
    await query('DELETE FROM genres WHERE id = ?', [id])
    res.json({ ok: true })
  })

  // ----- Sách của tôi -----
  router.get('/books', async (req, res) => {
    const u = await requireUser(req)
    res.json((await listBooks(u.id, 'p.owner_id = ?', [u.id])).map((r) => withCover(listItem(r))))
  })

  // ----- Sách công khai của thành viên khác (đăng trước route /books/:id) -----
  router.get('/books/shared', async (req, res) => {
    const u = await requireUser(req)
    const rows = await listBooks(u.id, "p.visibility = 'members' AND p.owner_id <> ?", [u.id])
    res.json(rows.map((r) => withCover({ ...listItem(r), genre_id: null, owner_name: r.owner_name })))
  })

  router.post('/books', async (req, res) => {
    const u = await requireUser(req)
    const name = String(req.body?.name ?? '').trim()
    if (!validName(name, 80)) throw new ApiError('bad_name', 422)
    let genreId = null
    if (req.body?.genre_id !== undefined && req.body?.genre_id !== null) {
      genreId = Number(req.body.genre_id)
      await ownGenre(genreId, u.id)
    }
    const r = await query("INSERT INTO playlists (owner_id, name, kind, genre_id, visibility) VALUES (?, ?, 'book', ?, ?)", [u.id, name, genreId, visibilityOf(req.body?.visibility)])
    res.status(201).json({ id: Number(r.insertId) })
  })

  // Chi tiết sách: chủ hoặc thành viên khi sách công khai. Sửa danh sách chương dùng PUT /playlists/:id/tracks.
  router.get('/books/:id', async (req, res) => {
    const u = await requireUser(req)
    const id = Number(req.params.id)
    const b = await visibleBook(id, u.id)
    const rows = await query(
      `SELECT t.*, u.display_name AS owner_name
       FROM playlist_tracks pt JOIN tracks t ON t.id = pt.track_id JOIN users u ON u.id = t.owner_id
       WHERE pt.playlist_id = ? ORDER BY pt.position`,
      [id],
    )
    const items = rows.map((r) =>
      trackVisible(r, u.id)
        ? { id: Number(r.id), available: true, duration_sec: r.duration_sec === null ? null : Number(r.duration_sec), track: trackPublic(r, u.id) }
        : { id: Number(r.id), available: false, duration_sec: null, track: null },
    )
    const pr = await one('SELECT track_id, position_sec, speed, updated_at FROM book_progress WHERE user_id = ? AND playlist_id = ?', [u.id, id])
    res.json({
      ...withCover(bookSummary({ ...b, n: items.length })),
      owner_name: b.owner_name,
      mine: Number(b.owner_id) === u.id,
      items,
      progress: progressOut(pr),
    })
  })

  const coverUpload = multer({ dest: join(cfg.storageDir, 'tmp'), limits: { files: 1, fields: 2, fileSize: MAX_IMAGE_BYTES } }).single('cover')
  router.post('/books/:id/cover', (req, res, next) => {
    requireUser(req).then(() => coverUpload(req, res, async (err) => {
      const c = req.file
      const cleanup = () => (c ? fs.unlink(c.path).catch(() => {}) : null)
      try {
        if (err) throw new ApiError('upload_failed', 400)
        const u = await requireUser(req)
        const id = Number(req.params.id)
        await ownBook(id, u.id)
        if (!c) throw new ApiError('cover_missing', 422)
        const coverErr = await coverError(c.path, c.size)
        if (coverErr) throw new ApiError(coverErr, 422)
        await fs.mkdir(coverDir, { recursive: true })
        // Ghi ra file tạm rồi đổi tên: hỏng giữa chừng thì hình cũ vẫn còn.
        const tmp = join(coverDir, `${randomBytes(8).toString('hex')}.tmp`)
        await redrawBookCover(c.path, tmp)
        await fs.rename(tmp, coverPath(id))
        await cleanup()
        res.json({ ok: true })
      } catch (e) {
        await cleanup()
        next(e)
      }
    }), next)
  })

  router.get('/books/:id/cover', async (req, res) => {
    const u = await requireUser(req)
    const id = Number(req.params.id)
    await visibleBook(id, u.id)
    if (!existsSync(coverPath(id))) throw new ApiError('not_found', 404)
    await sendRanged(req, res, coverPath(id), 'image/jpeg', 'private, no-cache')
  })

  // Đổi công khai/riêng tư hoặc chuyển thể loại.
  // Khi công khai, các chương của chủ sách cũng thành công khai để người khác nghe được.
  router.patch('/books/:id', async (req, res) => {
    const u = await requireUser(req)
    const id = Number(req.params.id)
    await ownBook(id, u.id)
    const { visibility: vis, genre_id: gid } = req.body ?? {}
    if (vis === undefined && gid === undefined) throw new ApiError('bad_request', 422)
    if (vis !== undefined && vis !== 'members' && vis !== 'private') throw new ApiError('bad_request', 422)
    if (gid !== undefined && gid !== null) await ownGenre(Number(gid), u.id)
    await tx(async (q) => {
      if (gid !== undefined) await q('UPDATE playlists SET genre_id = ? WHERE id = ?', [gid === null ? null : Number(gid), id])
      if (vis === undefined) return
      await q('UPDATE playlists SET visibility = ? WHERE id = ?', [vis, id])
      await q(
        `UPDATE tracks t JOIN playlist_tracks pt ON pt.track_id = t.id
         SET t.visibility = ? WHERE pt.playlist_id = ? AND t.owner_id = ? AND t.deleted_at IS NULL`,
        [vis, id, u.id],
      )
    })
    res.json({ ok: true })
  })

  // Xóa sách: xóa luôn file các chương của chủ sách (chương không hiện ở thư viện nhạc nên để lại là rác trên đĩa),
  // trừ chương còn nằm trong sách khác.
  router.delete('/books/:id', async (req, res) => {
    const u = await requireUser(req)
    const id = Number(req.params.id)
    await ownBook(id, u.id)
    const files = await query(
      `SELECT t.* FROM playlist_tracks pt JOIN tracks t ON t.id = pt.track_id
       WHERE pt.playlist_id = ? AND t.owner_id = ? AND t.kind = 'audio' AND t.deleted_at IS NULL
         AND NOT EXISTS (SELECT 1 FROM playlist_tracks o WHERE o.track_id = t.id AND o.playlist_id <> ?)`,
      [id, u.id, id],
    )
    await query('DELETE FROM playlists WHERE id = ?', [id])
    await fs.unlink(coverPath(id)).catch(() => {})
    for (const t of files) await purgeTrack(t, cfg)
    res.json({ ok: true })
  })

  // Vị trí nghe dở: mỗi người nghe một vị trí cho mỗi sách. Ghi đè bằng lần ghi mới nhất.
  router.get('/books/:id/progress', async (req, res) => {
    const u = await requireUser(req)
    const id = Number(req.params.id)
    await visibleBook(id, u.id)
    const pr = await one('SELECT track_id, position_sec, speed, updated_at FROM book_progress WHERE user_id = ? AND playlist_id = ?', [u.id, id])
    res.json(progressOut(pr))
  })

  router.put('/books/:id/progress', async (req, res) => {
    const u = await requireUser(req)
    const id = Number(req.params.id)
    await visibleBook(id, u.id)
    const tid = req.body?.track_id
    const pos = Number(req.body?.position_sec)
    const speed = req.body?.speed === undefined ? 1 : Number(req.body.speed)
    if (!Number.isInteger(tid) || tid < 1) throw new ApiError('bad_request', 422)
    if (!Number.isFinite(pos) || pos < 0 || pos > 86400 * 7) throw new ApiError('bad_request', 422)
    if (!Number.isFinite(speed) || speed < 0.5 || speed > 3) throw new ApiError('bad_request', 422)
    // Chương phải thuộc sách này và còn xem được.
    const inBook = await one('SELECT t.* FROM playlist_tracks pt JOIN tracks t ON t.id = pt.track_id WHERE pt.playlist_id = ? AND pt.track_id = ?', [id, tid])
    if (!inBook || !trackVisible(inBook, u.id)) throw new ApiError('not_found', 404)
    await query(
      `INSERT INTO book_progress (user_id, playlist_id, track_id, position_sec, speed) VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE track_id = VALUES(track_id), position_sec = VALUES(position_sec), speed = VALUES(speed)`,
      [u.id, id, tid, pos, speed],
    )
    const saved = await one('SELECT updated_at FROM book_progress WHERE user_id = ? AND playlist_id = ?', [u.id, id])
    res.json({ ok: true, updated_at: saved.updated_at })
  })

  // Đoạn đã đánh dấu là của riêng từng người nghe: storage/marks/<người>.json, mỗi sách một danh sách.
  const marksDir = join(cfg.storageDir, 'marks')
  const stores = new Map() // giữ một hàng đợi ghi cho mỗi người
  const marksOf = async (req) => {
    const u = await requireUser(req)
    const id = Number(req.params.id)
    await visibleBook(id, u.id)
    if (!stores.has(u.id)) stores.set(u.id, slotStore(join(marksDir, `${u.id}.json`)))
    return { u, id, store: stores.get(u.id) }
  }
  const markList = async (store, id) => (await store.read())[id] ?? []

  router.get('/books/:id/marks', async (req, res) => {
    const { id, store } = await marksOf(req)
    res.json(await markList(store, id))
  })

  router.post('/books/:id/marks', async (req, res) => {
    const { u, id, store } = await marksOf(req)
    const tid = req.body?.track_id
    const pos = Number(req.body?.position_sec)
    if (!Number.isInteger(tid) || tid < 1) throw new ApiError('bad_request', 422)
    if (!Number.isFinite(pos) || pos < 0 || pos > 86400 * 7) throw new ApiError('bad_request', 422)
    const inBook = await one('SELECT t.* FROM playlist_tracks pt JOIN tracks t ON t.id = pt.track_id WHERE pt.playlist_id = ? AND pt.track_id = ?', [id, tid])
    if (!inBook || !trackVisible(inBook, u.id)) throw new ApiError('not_found', 404)
    const mark = { id: randomBytes(6).readUIntBE(0, 6), track_id: tid, position_sec: Math.floor(pos), note: '' }
    await fs.mkdir(marksDir, { recursive: true })
    await store.save(id, (list = []) => [...list, mark])
    res.json(mark)
  })

  router.patch('/books/:id/marks/:mark', async (req, res) => {
    const { id, store } = await marksOf(req)
    const mid = Number(req.params.mark)
    const note = String(req.body?.note ?? '').trim()
    if ([...note].length > 200) throw new ApiError('bad_request', 422)
    if (!(await markList(store, id)).some((m) => m.id === mid)) throw new ApiError('not_found', 404)
    await store.save(id, (list = []) => list.map((m) => (m.id === mid ? { ...m, note } : m)))
    res.json({ ok: true })
  })

  router.delete('/books/:id/marks/:mark', async (req, res) => {
    const { id, store } = await marksOf(req)
    const mid = Number(req.params.mark)
    if (!(await markList(store, id)).some((m) => m.id === mid)) throw new ApiError('not_found', 404)
    await store.save(id, (list = []) => list.filter((m) => m.id !== mid))
    res.json({ ok: true })
  })
}

function bookSummary(r) {
  return {
    id: Number(r.id),
    name: r.name,
    genre_id: r.genre_id === null ? null : Number(r.genre_id),
    visibility: r.visibility,
    count: Number(r.n),
  }
}
