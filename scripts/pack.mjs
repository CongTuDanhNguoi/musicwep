// Gom bản build thành thư mục release/public_html để upload lên hosting.
// Chạy sau `vite build` (xem script "pack" trong web/package.json). Chạy được trên Windows và Linux.
import { cpSync, existsSync, mkdirSync, rmSync, readdirSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'web', 'dist')
const api = join(root, 'api')
const out = join(root, 'release', 'public_html')

for (const [name, p] of [['web/dist (chưa build?)', dist], ['api', api]]) {
  if (!existsSync(p)) {
    console.error(`Thiếu thư mục ${name}: ${p}`)
    process.exit(1)
  }
}

rmSync(join(root, 'release'), { recursive: true, force: true })
mkdirSync(out, { recursive: true })
cpSync(dist, out, { recursive: true })

// Không đưa test, config thật hay file .env lên hosting.
const skip = new Set(['tests', 'config.php', '.env'])
cpSync(api, join(out, 'api'), { recursive: true, filter: (src) => !skip.has(src.split(/[\\/]/).pop()) })

// File SQL để import bằng phpMyAdmin, nằm ngoài public_html.
cpSync(join(root, 'db', 'migrations'), join(root, 'release', 'db'), { recursive: true })

for (const f of ['index.html', '.htaccess', 'api/.htaccess', 'api/public/index.php']) {
  if (!existsSync(join(out, f))) {
    console.error(`Bản đóng gói thiếu ${f}`)
    process.exit(1)
  }
}
console.log('Xong. Upload nội dung release/public_html vào public_html của hosting.')
console.log('Thư mục release/db chứa file SQL để import. Gốc:', readdirSync(out).join(', '))
