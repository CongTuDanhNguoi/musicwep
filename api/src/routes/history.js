import { query } from '../db.js'
import { ApiError, requireUser } from '../http.js'
import { trackPublic, trackVisible, visibleTrack } from './tracks.js'

export function registerHistoryRoutes(router) {
  router.get('/history', async (req, res) => {
    const u = await requireUser(req)
    const rows = await query(
      `SELECT h.id AS history_id, h.played_at, t.*, u.display_name AS owner_name
       FROM play_history h JOIN tracks t ON t.id = h.track_id JOIN users u ON u.id = t.owner_id
       WHERE h.user_id = ? ORDER BY h.played_at DESC, h.id DESC LIMIT 200`,
      [u.id],
    )
    res.json(
      rows
        .filter((r) => trackVisible(r, u.id))
        .map((r) => ({ history_id: Number(r.history_id), played_at: r.played_at, track: trackPublic(r, u.id) })),
    )
  })

  // Client chỉ gọi khi đã nghe đủ 30 giây hoặc nửa bài. Server vẫn kiểm quyền xem bài.
  router.post('/history', async (req, res) => {
    const u = await requireUser(req)
    const tid = req.body?.track_id
    if (!Number.isInteger(tid)) throw new ApiError('bad_request', 422)
    const t = await visibleTrack(tid, u.id)
    // Chương sách không vào lịch sử nhạc, để không lấn bài hát.
    if (t.kind === 'music') await query('INSERT INTO play_history (user_id, track_id) VALUES (?, ?)', [u.id, tid])
    res.status(201).json({ ok: true })
  })

  router.delete('/history/:id', async (req, res) => {
    const u = await requireUser(req)
    await query('DELETE FROM play_history WHERE id = ? AND user_id = ?', [Number(req.params.id), u.id])
    res.json({ ok: true })
  })

  router.delete('/history', async (req, res) => {
    const u = await requireUser(req)
    await query('DELETE FROM play_history WHERE user_id = ?', [u.id])
    res.json({ ok: true })
  })
}
