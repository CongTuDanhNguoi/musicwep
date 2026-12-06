// Điểm vào của ứng dụng: phục vụ giao diện (index.html, assets/) và API (/api/...) trên cùng một cổng.
import { createApp } from './api/src/app.js'
import { loadConfig } from './api/src/config.js'
import { initDb } from './api/src/db.js'

const cfg = loadConfig()
initDb(cfg.db)
const app = await createApp(cfg)
app.listen(cfg.port, '0.0.0.0', () => {
  console.log(`Bạch Câu Hiên đang chạy ở cổng ${cfg.port}`)
})
