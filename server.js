// Điểm vào của ứng dụng: phục vụ giao diện (index.html, assets/) và API (/api/...) trên cùng một cổng.
// Không dùng await ở cấp cao nhất: hosting đọc file này bằng require(), nên phải bọc trong hàm.
import { createApp } from './api/src/app.js'
import { loadConfig } from './api/src/config.js'
import { initDb } from './api/src/db.js'

async function main() {
  const cfg = loadConfig()
  initDb(cfg.db)
  const app = await createApp(cfg)
  const server = app.listen(cfg.port, '0.0.0.0', () => {
    console.log(`Bạch Câu Hiên đang chạy ở cổng ${cfg.port}`)
  })
  // Mặc định Node cắt mọi yêu cầu sau 5 phút: file lớn trên mạng chậm sẽ không bao giờ tải xong.
  server.requestTimeout = 0
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
