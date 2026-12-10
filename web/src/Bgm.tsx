import { useEffect, useRef, useState } from 'react'
import { api, bgmUrl, type BgmSlot } from './api'
import { useBgmOff } from './bgmPref'

// Nhạc nền của từng phần, lặp vô hạn. Nhường chỗ cho trình phát: có bài hay sách phát lên thì im,
// và im cho tới khi sang phần khác, để tạm dừng hay hẹn giờ tắt không bị nhạc nền chen vào.
// Người dùng tắt nhạc nền thì không tải file và không tạo thẻ audio.
export function Bgm({ slot }: { slot: BgmSlot }) {
  const ref = useRef<HTMLAudioElement>(null)
  const [map, setMap] = useState<Record<BgmSlot, number> | null>(null)
  const [off] = useBgmOff()
  const id = map?.[slot] ?? 0

  useEffect(() => {
    if (off) return
    const load = () => { api.bgm().then(setMap).catch(() => {}) }
    load()
    window.addEventListener('ncp:bgm', load) // trang quản trị vừa đổi bài
    return () => window.removeEventListener('ncp:bgm', load)
  }, [slot, off])

  useEffect(() => {
    const me = ref.current
    if (!me || !id || off) return
    me.volume = 0.35
    let yielded = [...document.querySelectorAll('audio')].some((a) => a !== me && !a.paused)
    // Đã phát thì bỏ qua: mỗi lần chạm hay gõ phím không gọi play() lại.
    const start = () => { if (!yielded && !document.hidden && me.paused) me.play().catch(() => {}) }
    const other = (e: Event) => { if (e.target !== me) { yielded = true; me.pause() } }
    const seen = () => (document.hidden ? me.pause() : start())
    document.addEventListener('play', other, true)
    document.addEventListener('visibilitychange', seen)
    // Trình duyệt chặn tự phát khi chưa chạm gì: bắt đầu ở lần chạm đầu tiên.
    document.addEventListener('pointerup', start)
    document.addEventListener('keydown', start)
    start()
    return () => {
      document.removeEventListener('play', other, true)
      document.removeEventListener('visibilitychange', seen)
      document.removeEventListener('pointerup', start)
      document.removeEventListener('keydown', start)
      me.pause()
    }
  }, [id, slot, off])

  return id && !off ? <audio ref={ref} data-bgm src={bgmUrl(slot, id)} loop preload="auto" /> : null
}
