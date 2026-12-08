import { promises as fs } from 'node:fs'
import { join } from 'node:path'
import multer from 'multer'
import { ApiError, requireAdmin, requireUser } from '../http.js'
import { audioError, sendRanged } from '../media.js'

// Nhạc nền: mỗi phần một file mp3 riêng ở storage/bgm, tên và phiên bản ghi trong bgm.json. Không cần đổi database.
const SLOTS = ['gate', 'home', 'study']

export function slotStore(file) {
  const read = async () => {
    try {
      return JSON.parse(await fs.readFile(file, 'utf8'))
    } catch (e) {
      if (e.code === 'ENOENT') return {}
      throw e
    }
  }
  // Xếp hàng các lần ghi: đọc rồi ghi cả file, chạy chồng nhau thì lần trước bị mất.
  let queue = Promise.resolve()
  const save = (slot, value) => {
    const done = queue.then(async () => {
      const all = await read()
      all[slot] = typeof value === 'function' ? value(all[slot]) : value // hàm: tính từ giá trị mới nhất
      await fs.writeFile(`${file}.tmp`, JSON.stringify(all))
      await fs.rename(`${file}.tmp`, file)
    })
    queue = done.catch(() => {})
    return done
  }
  return { read, save }
}

export function registerBgmRoutes(router, cfg) {
  const dir = join(cfg.storageDir, 'bgm')
  const { read, save } = slotStore(join(cfg.storageDir, 'bgm.json'))
  const upload = multer({ dest: join(cfg.storageDir, 'tmp'), limits: { files: 1 } }).single('audio')
  const path = (slot) => join(dir, `${slot}.mp3`)
  const slotOf = (req) => {
    if (!SLOTS.includes(req.params.slot)) throw new ApiError('not_found', 404)
    return req.params.slot
  }

  // Phiên bản của từng phần, 0 là không có nhạc.
  router.get('/bgm', async (_req, res) => {
    const set = await read()
    res.json(Object.fromEntries(SLOTS.map((s) => [s, set[s]?.v ?? 0])))
  })

  router.get('/admin/bgm', async (req, res) => {
    await requireAdmin(req)
    const set = await read()
    res.json(Object.fromEntries(SLOTS.map((s) => [s, set[s]?.name ?? ''])))
  })

  // Màn mở đầu chưa đăng nhập nên bài của nó ai cũng nghe được; hai phần còn lại chỉ thành viên.
  router.get('/bgm/:slot', async (req, res) => {
    const slot = slotOf(req)
    if (slot !== 'gate') await requireUser(req)
    if (!(await read())[slot]?.v) throw new ApiError('not_found', 404)
    await sendRanged(req, res, path(slot), 'audio/mpeg', 'private, max-age=86400')
  })

  router.post('/admin/bgm/:slot', (req, res, next) => {
    // Người lạ bị từ chối trước khi có byte nào ghi xuống đĩa.
    requireAdmin(req).then(() => upload(req, res, async (err) => {
      const f = req.file
      const cleanup = () => (f ? fs.unlink(f.path).catch(() => {}) : null)
      try {
        if (err) throw new ApiError('upload_failed', 400)
        const slot = slotOf(req)
        if (!f) throw new ApiError('audio_missing', 422)
        const bad = await audioError(f.path, f.originalname, f.size, 'music')
        if (bad) throw new ApiError(bad, 422)
        await fs.mkdir(dir, { recursive: true })
        await fs.rename(f.path, path(slot))
        await save(slot, { v: Date.now(), name: String(req.body.name ?? '').slice(0, 200) })
        res.json({ ok: true })
      } catch (e) {
        await cleanup()
        next(e)
      }
    }), next)
  })

  router.delete('/admin/bgm/:slot', async (req, res) => {
    await requireAdmin(req)
    const slot = slotOf(req)
    await save(slot, null)
    await fs.unlink(path(slot)).catch(() => {})
    res.json({ ok: true })
  })
}
