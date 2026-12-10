// Service worker tối thiểu, chỉ để trình duyệt nhận app là cài được.
// Không lưu bộ nhớ đệm: nhạc, ảnh, API luôn đi thẳng lên máy chủ, nên không bao giờ bị cũ hay lỗi tua.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))
self.addEventListener('fetch', (e) => {
  if (e.request.mode === 'navigate') e.respondWith(fetch(e.request))
})
