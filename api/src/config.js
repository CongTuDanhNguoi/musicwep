import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))

// Mọi cấu hình lấy từ biến môi trường (đặt trong hPanel, không commit lên git).
function need(name) {
  const v = process.env[name]
  if (!v) throw new Error(`Thiếu biến môi trường ${name}`)
  return v
}

export function loadConfig() {
  return {
    port: Number(process.env.PORT || 3000),
    db: {
      host: process.env.DB_HOST || 'localhost',
      database: need('DB_NAME'),
      user: need('DB_USER'),
      password: process.env.DB_PASS || '',
    },
    secret: need('SESSION_SECRET'),
    // Phải nằm NGOÀI thư mục web, ví dụ /home/uXXXX/storage
    storageDir: process.env.STORAGE_DIR || resolve(here, '../../storage'),
    // Mặc định là thư mục gốc của app (nơi có index.html khi đã đóng gói).
    staticDir: process.env.STATIC_DIR || resolve(here, '../..'),
    diskWarnBytes: Number(process.env.DISK_WARN_MB || 2000) * 1024 * 1024,
  }
}
