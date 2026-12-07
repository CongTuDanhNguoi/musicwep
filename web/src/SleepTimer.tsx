import { useEffect, useRef, useState } from 'react'
import { Sheet } from './Dialogs'

// Hẹn giờ tắt nhạc: tắt sau N phút (mốc thời gian), hoặc khi hết bài đang phát.
export function useSleepTimer(pause: () => void, toast: (m: string) => void) {
  const [sleepAt, setSleepAt] = useState<number | null>(null)
  const [sleepEnd, setSleepEnd] = useState<number | null>(null) // id bài mà hẹn giờ sẽ dừng ở cuối
  const [now, setNow] = useState(Date.now())
  const ref = useRef({ at: null as number | null, pause, toast })
  ref.current = { at: sleepAt, pause, toast }

  const stop = () => {
    ref.current.pause()
    setSleepAt(null)
    setSleepEnd(null)
    ref.current.toast('Đã tắt nhạc theo hẹn giờ.')
  }
  const check = () => {
    const at = ref.current.at
    if (at !== null && Date.now() >= at) stop()
  }
  useEffect(() => {
    if (sleepAt === null) return
    const id = setInterval(() => { setNow(Date.now()); check() }, 1000)
    return () => clearInterval(id)
  }, [sleepAt])

  return {
    sleepAt,
    sleepEnd,
    sleepLeft: sleepAt === null ? 0 : Math.max(0, Math.ceil((sleepAt - now) / 1000)),
    check,
    // Đổi bài: hẹn giờ "hết bài" chỉ giữ nếu vẫn là bài đó.
    keepEndFor: (id: number) => setSleepEnd((cur) => (cur === id ? id : null)),
    // Khi bài kết thúc: nếu đang hẹn "hết bài" cho bài này thì dừng và trả về true (không phát bài kế).
    endsHere: (id: number | undefined): boolean => {
      if (sleepEnd === null || sleepEnd !== id) return false
      stop()
      return true
    },
    setTimer: (minutes: number) => {
      setNow(Date.now())
      setSleepEnd(null)
      setSleepAt(Date.now() + minutes * 60000)
    },
    setTimerEnd: (id: number) => {
      setSleepAt(null)
      setSleepEnd(id)
    },
    clear: () => {
      setSleepAt(null)
      setSleepEnd(null)
    },
  }
}

export type SleepTimer = ReturnType<typeof useSleepTimer>

type Props = {
  open: boolean
  onClose: () => void
  timer: SleepTimer
  currentId: number | null
  toast: (m: string) => void
}

export function SleepSheet({ open, onClose, timer, currentId, toast }: Props) {
  const [customMin, setCustomMin] = useState('')
  const pick = (minutes: number) => {
    timer.setTimer(minutes)
    onClose()
    toast(`Sẽ tắt nhạc sau ${minutes} phút.`)
  }
  return (
    <Sheet open={open} onClose={onClose} title="Hẹn giờ tắt nhạc">
      <div className="sheet-body">
        <h3 className="sheet-title">Hẹn giờ tắt nhạc</h3>
        <p className="muted">Nhạc sẽ tự dừng, không phát bài tiếp theo.</p>
        <div className="sleep-grid">
          {[15, 30, 45, 60].map((m) => (
            <button key={m} className="btn" onClick={() => pick(m)}>{m} phút</button>
          ))}
        </div>
        <form className="sleep-custom" onSubmit={(e) => {
          e.preventDefault()
          const n = Math.round(Number(customMin))
          if (!Number.isFinite(n) || n < 1 || n > 720) toast('Nhập số phút từ 1 đến 720.')
          else pick(n)
        }}>
          <label>
            Nhập số phút
            <input type="number" inputMode="numeric" min={1} max={720} step={1} value={customMin} onChange={(e) => setCustomMin(e.target.value)} placeholder="ví dụ 20" />
          </label>
          <button className="btn primary">Hẹn giờ</button>
        </form>
        <button className="item" onClick={() => {
          if (currentId === null) return
          timer.setTimerEnd(currentId)
          onClose()
          toast('Sẽ tắt nhạc khi hết bài này.')
        }}>Khi hết bài này</button>
        {(timer.sleepAt !== null || timer.sleepEnd !== null) && (
          <button className="item danger" onClick={() => { timer.clear(); onClose(); toast('Đã tắt hẹn giờ.') }}>Tắt hẹn giờ</button>
        )}
      </div>
    </Sheet>
  )
}
