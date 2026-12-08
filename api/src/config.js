import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))

// Hostinger đặt mỗi lần triển khai vào hbuilds/versions/<mã>/nodejs, nên storage cạnh code bị bỏ lại ở bản cũ.
// Thấy mẫu đó thì lưu ở domains/<site>/storage (không đổi giữa các lần triển khai) và gom dữ liệu từ các bản cũ.
// Chỉ gom đúng một lần (đánh dấu bằng file .da-gom), nếu không thì file đã xóa sẽ sống lại ở lần khởi động sau.
function hostingStorage() {
  const m = /^(.*)[\\/]hbuilds[\\/]versions[\\/]([^\\/]+)[\\/]/.exec(here)
  if (!m) return null
  const dir = resolve(m[1], 'storage')
  try {
    mkdirSync(dir, { recursive: true })
    const done = resolve(dir, '.da-gom')
    if (existsSync(done)) return dir
    const versions = resolve(m[1], 'hbuilds', 'versions')
    for (const v of readdirSync(versions)) {
      const old = resolve(versions, v, 'nodejs', 'storage')
      if (v !== m[2] && existsSync(old)) cpSync(old, dir, { recursive: true, force: false })
    }
    writeFileSync(done, new Date().toISOString())
  } catch (e) {
    console.error('Không gom được dữ liệu từ bản cũ:', e.message)
  }
  return dir
}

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
    storageDir: process.env.STORAGE_DIR || hostingStorage() || resolve(here, '../../storage'),
    // Mặc định là thư mục gốc của app (nơi có index.html khi đã đóng gói).
    staticDir: process.env.STATIC_DIR || resolve(here, '../..'),
    diskWarnBytes: Number(process.env.DISK_WARN_MB || 2000) * 1024 * 1024,
  }
}
