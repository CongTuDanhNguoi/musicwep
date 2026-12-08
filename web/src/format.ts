// Định dạng mm:ss cho thời lượng và vị trí phát.
export const fmt = (s: number) => (Number.isFinite(s) && s >= 0 ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:00')

// Trình duyệt nhúng trong Facebook, Messenger, Instagram, Zalo tự dừng âm thanh khi tắt màn hình; trang web không chặn được.
export const inAppBrowser = (ua: string) => /FBAN|FBAV|FB_IAB|Messenger|Instagram|Zalo/i.test(ua)
