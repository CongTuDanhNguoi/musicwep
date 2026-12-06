// Tạo mã mời (trang admin đã có nút này, script để dự phòng). Chạy:
//   node scripts/tao-ma-moi.js [so_lan_dung] [so_ngay_het_han]
import { randomBytes } from 'node:crypto'
import { loadConfig } from '../api/src/config.js'
import { initDb, query, closeDb } from '../api/src/db.js'

const uses = Math.max(1, Number(process.argv[2] ?? 1) | 0)
const days = Number(process.argv[3] ?? 7) | 0
const code = randomBytes(5).toString('hex').slice(0, 10).toUpperCase()

const cfg = loadConfig()
initDb(cfg.db)
await query('INSERT INTO invite_codes (code, max_uses, expires_at) VALUES (?, ?, ?)', [
  code,
  uses,
  days > 0 ? new Date(Date.now() + days * 86400000) : null,
])
console.log(code)
await closeDb()
