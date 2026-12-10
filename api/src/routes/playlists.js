import { one, query, tx } from '../db.js'
import { ApiError, requireUser } from '../http.js'
import { trackPublic, trackVisible } from './tracks.js'
import { validName } from '../validate.js'

async function ownPlaylist(id, uid) {
  const p = await one('SELECT * FROM playlists WHERE id = ? AND owner_id = ?', [id, uid])
  if (!p) throw new ApiError('not_found', 404)
  return p
}

export function registerPlaylistRoutes(router) {
  router.get('/playlists', async (req, res) => {
    const u = await requireUser(req)
    const rows = await query(
      `SELECT p.id, p.name, COUNT(pt.track_id) AS n
       FROM playlists p LEFT JOIN playlist_tracks pt ON pt.playlist_id = p.id
       WHERE p.owner_id = ? AND p.kind = 'playlist' GROUP BY p.id, p.name ORDER BY p.created_at DESC, p.id DESC`,
      [u.id],
    )
    res.json(rows.map((r) => ({ id: Number(r.id), name: r.name, count: Number(r.n) })))
  })

  router.post('/playlists', async (req, res) => {
    const u = await requireUser(req)
    const name = String(req.body?.name ?? '').trim()
    if (!validName(name, 80)) throw new ApiError('bad_name', 422)
    const r = await query('INSERT INTO playlists (owner_id, name) VALUES (?, ?)', [u.id, name])
    res.status(201).json({ id: Number(r.insertId) })
  })

  // Bài không còn xem được vẫn giữ chỗ nhưng chỉ báo "không khả dụng".
  router.get('/playlists/:id', async (req, res) => {
    const u = await requireUser(req)
    const id = Number(req.params.id)
    const p = await ownPlaylist(id, u.id)
    const rows = await query(
      `SELECT t.*, u.display_name AS owner_name
       FROM playlist_tracks pt JOIN tracks t ON t.id = pt.track_id JOIN users u ON u.id = t.owner_id
       WHERE pt.playlist_id = ? ORDER BY pt.position`,
      [id],
    )
    const items = rows.map((r) =>
      trackVisible(r, u.id)
        ? { id: Number(r.id), available: true, track: trackPublic(r, u.id) }
        : { id: Number(r.id), available: false, track: null },
    )
    res.json({ id: Number(p.id), name: p.name, items })
  })

  router.patch('/playlists/:id', async (req, res) => {
    const u = await requireUser(req)
    const id = Number(req.params.id)
    await ownPlaylist(id, u.id)
    const name = String(req.body?.name ?? '').trim()
    if (!validName(name, 80)) throw new ApiError('bad_name', 422)
    await query('UPDATE playlists SET name = ? WHERE id = ?', [name, id])
    res.json({ ok: true })
  })

  router.delete('/playlists/:id', async (req, res) => {
    const u = await requireUser(req)
    const id = Number(req.params.id)
    // Sách phải xóa qua /books/:id để file chương và bìa cũng được dọn.
    if ((await ownPlaylist(id, u.id)).kind !== 'playlist') throw new ApiError('not_found', 404)
    await query('DELETE FROM playlists WHERE id = ?', [id])
    res.json({ ok: true })
  })

  // Gửi cả danh sách theo thứ tự mới. Chỉ nhận bài đang xem được, hoặc bài đã có sẵn trong playlist.
  router.put('/playlists/:id/tracks', async (req, res) => {
    const u = await requireUser(req)
    const id = Number(req.params.id)
    await ownPlaylist(id, u.id)
    const raw = req.body?.track_ids
    if (!Array.isArray(raw)) throw new ApiError('bad_request', 422)
    const ids = [...new Set(raw)]
    if (ids.some((v) => !Number.isInteger(v) || v < 1)) throw new ApiError('bad_request', 422)

    // Chỉ kiểm các bài mới thêm, bằng một truy vấn IN thay vì một truy vấn cho mỗi bài.
    const existing = new Set((await query('SELECT track_id FROM playlist_tracks WHERE playlist_id = ?', [id])).map((r) => Number(r.track_id)))
    const fresh = ids.filter((tid) => !existing.has(tid))
    if (fresh.length) {
      const found = new Map((await query('SELECT * FROM tracks WHERE id IN (?)', [fresh])).map((t) => [Number(t.id), t]))
      for (const tid of fresh) {
        const t = found.get(tid)
        if (!t || !trackVisible(t, u.id)) throw new ApiError('not_found', 404)
      }
    }

    await tx(async (q) => {
      await q('DELETE FROM playlist_tracks WHERE playlist_id = ?', [id])
      // Một lệnh cho cả danh sách: sách vài trăm chương không phải ghi từng dòng.
      if (ids.length) await q('INSERT INTO playlist_tracks (playlist_id, track_id, position) VALUES ?', [ids.map((tid, pos) => [id, tid, pos])])
    })
    res.json({ ok: true })
  })
}
