import { useEffect, useState } from 'react'

// Tùy chọn tắt nhạc nền, lưu trên máy này. Đổi ở đâu thì mọi nơi cùng nghe thấy qua sự kiện.
const KEY = 'ncp.bgm.off'
const EVT = 'ncp:bgm-pref'

export function bgmOff(): boolean {
  try { return localStorage.getItem(KEY) === '1' } catch { return false }
}

export function setBgmOff(off: boolean) {
  try {
    if (off) localStorage.setItem(KEY, '1')
    else localStorage.removeItem(KEY)
  } catch { /* trình duyệt chặn lưu: chỉ có hiệu lực tới khi tải lại */ }
  window.dispatchEvent(new Event(EVT))
}

export function useBgmOff(): [boolean, (off: boolean) => void] {
  const [off, setOff] = useState(bgmOff)
  useEffect(() => {
    const h = () => setOff(bgmOff())
    window.addEventListener(EVT, h)
    return () => window.removeEventListener(EVT, h)
  }, [])
  return [off, setBgmOff]
}
