import { readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { one } from '../db.js'
import { ApiError, requireAdmin, requireUser } from '../http.js'
import { sendRanged } from '../media.js'
import { visibleTrack } from './tracks.js'

// Nhạc nền: mỗi phần trỏ tới một bài đã đăng. Lưu trong một file ở storage, không cần đổi database.
const SLOTS = ['gate', 'home', 'study']

export function registerBgmRoutes(router, cfg) {
  const file = join(cfg.storageDir, 'bgm.json')
  const read = async () => {
    try {
      return JSON.parse(await readFile(file, 'utf8'))
    } catch (e) {
      if (e.code === 'ENOENT') return {}
      throw e
    }
  }
  // Bài đã xóa hoặc bị ẩn thì coi như phần đó không có nhạc.
  const track = async (id) =>
    id ? one("SELECT id, file_name FROM tracks WHERE id = ? AND deleted_at IS NULL AND hidden_by_admin = 0 AND kind = 'music'", [id]) : null
  const slotOf = (req) => {
    if (!SLOTS.includes(req.params.slot)) throw new ApiError('not_found', 404)
    return req.params.slot
  }

  router.get('/bgm', async (_req, res) => {
    const set = await read()
    const out = {}
    for (const s of SLOTS) out[s] = (await track(set[s])) ? set[s] : 0
    res.json(out)
  })

  // Màn mở đầu chưa đăng nhập nên bài của nó ai cũng nghe được; hai phần còn lại chỉ thành viên.
  router.get('/bgm/:slot', async (req, res) => {
    const slot = slotOf(req)
    if (slot !== 'gate') await requireUser(req)
    const t = await track((await read())[slot])
    if (!t) throw new ApiError('not_found', 404)
    await sendRanged(req, res, join(cfg.storageDir, 'audio', t.file_name), 'audio/mpeg', 'private, no-store')
  })

  router.put('/admin/bgm/:slot', async (req, res) => {
    const me = await requireAdmin(req)
    const slot = slotOf(req)
    const id = Number(req.body?.track_id) || 0
    if (id) {
      await visibleTrack(id, me.id) // không cho đem bài riêng tư của người khác ra làm nhạc nền
      if (!(await track(id))) throw new ApiError('not_found', 404)
    }
    await writeFile(`${file}.tmp`, JSON.stringify({ ...(await read()), [slot]: id }))
    await rename(`${file}.tmp`, file)
    res.json({ ok: true })
  })
}
