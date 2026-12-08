import { readFile, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { one } from '../db.js'
import { ApiError, requireAdmin, requireUser } from '../http.js'
import { sendRanged } from '../media.js'

// Nhạc nền: mỗi phần trỏ tới một bài đã đăng. Lưu trong một file ở storage, không cần đổi database.
const SLOTS = ['gate', 'home', 'study']

// Chỉ bài nhạc công khai còn nguyên vẹn. Chủ bài chuyển về riêng tư thì nhạc nền ngừng phát ngay.
export const canBeBgm = (t) =>
  !!t && t.kind === 'music' && t.visibility === 'members' && t.deleted_at === null && Number(t.hidden_by_admin) === 0

export function slotStore(file) {
  const read = async () => {
    try {
      return JSON.parse(await readFile(file, 'utf8'))
    } catch (e) {
      if (e.code === 'ENOENT') return {}
      throw e
    }
  }
  // Xếp hàng các lần ghi: đọc rồi ghi cả file, chạy chồng nhau thì lần trước bị mất.
  let queue = Promise.resolve()
  const save = (slot, id) => {
    const done = queue.then(async () => {
      await writeFile(`${file}.tmp`, JSON.stringify({ ...(await read()), [slot]: id }))
      await rename(`${file}.tmp`, file)
    })
    queue = done.catch(() => {})
    return done
  }
  return { read, save }
}

export function registerBgmRoutes(router, cfg) {
  const { read, save } = slotStore(join(cfg.storageDir, 'bgm.json'))
  const track = async (id) => {
    const t = id ? await one('SELECT * FROM tracks WHERE id = ?', [id]) : null
    return canBeBgm(t) ? t : null
  }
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
    await sendRanged(req, res, join(cfg.storageDir, 'audio', t.file_name), 'audio/mpeg', 'private, max-age=86400')
  })

  router.put('/admin/bgm/:slot', async (req, res) => {
    await requireAdmin(req)
    const slot = slotOf(req)
    const id = Number(req.body?.track_id) || 0
    if (id && !(await track(id))) throw new ApiError('not_found', 404)
    await save(slot, id)
    res.json({ ok: true })
  })
}
