// Tạo tài khoản admin đầu tiên. Chạy tay ở máy có quyền vào database:
//   node scripts/tao-admin.js ten_dang_nhap "Tên hiển thị" mat_khau_it_nhat_8_ky_tu
// Cần các biến môi trường DB_HOST, DB_NAME, DB_USER, DB_PASS (như khi chạy app).
import bcrypt from 'bcryptjs'
import { loadConfig } from '../api/src/config.js'
import { initDb, query, closeDb } from '../api/src/db.js'
import { validUsername } from '../api/src/validate.js'

const [username, display, password] = process.argv.slice(2)
if (!validUsername(username ?? '') || [...(password ?? '')].length < 8) {
  console.error('Dùng: node scripts/tao-admin.js ten_dang_nhap "Tên hiển thị" mat_khau (từ 8 ký tự)')
  process.exit(1)
}

const cfg = loadConfig()
initDb(cfg.db)
await query('INSERT INTO users (username, display_name, password_hash, is_admin) VALUES (?, ?, ?, 1)', [
  username,
  display || username,
  await bcrypt.hash(password, 10),
])
console.log(`Đã tạo admin ${username}`)
await closeDb()
