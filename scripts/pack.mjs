// Đóng gói đúng cấu trúc để đưa lên nhánh deploy:
//   index.html, assets/ (giao diện đã build), server.js, package.json, package-lock.json, api/src/
// Chạy sau `npm run build` trong web/. Thư mục release/db chứa SQL để import tay, không đưa lên deploy.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'web', 'dist')
const out = join(root, 'release')

if (!existsSync(join(dist, 'index.html'))) {
  console.error('Chưa có web/dist/index.html. Chạy "npm run build" trong thư mục web trước.')
  process.exit(1)
}

rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })

// Giao diện: toàn bộ nội dung web/dist nằm ngay gốc.
cpSync(dist, out, { recursive: true })

// Máy chủ: chỉ mã chạy được, không có test.
for (const f of ['server.js', 'package.json', 'package-lock.json']) {
  cpSync(join(root, f), join(out, f))
}
cpSync(join(root, 'api', 'src'), join(out, 'api', 'src'), {
  recursive: true,
  filter: (src) => !src.split(/[\/]/).includes('test'),
})

// SQL để import bằng phpMyAdmin hoặc công cụ MySQL của hosting. Không nằm trong gói deploy.
cpSync(join(root, 'db', 'migrations'), join(out, 'db'), { recursive: true })

for (const f of ['index.html', 'server.js', 'package.json', 'api/src/app.js', 'api/src/config.js']) {
  if (!existsSync(join(out, f))) {
    console.error(`Gói thiếu ${f}`)
    process.exit(1)
  }
}
console.log('Xong. Gốc gói deploy:', readdirSync(out).join(', '))
