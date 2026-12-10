import { useEffect, useState, type FormEvent } from 'react'
import { api, errorText, type User } from './api'
import { inAppBrowser } from './format'
import gate from './art/cong-vao-hd.webp'
import maidKin from './art/thi-nu-mieng-kin.png'
import maidMo from './art/thi-nu-mieng-mo.png'

// Link Facebook của chủ nhà, hiện cho khách chưa có thư mời.
const FB_LINK = 'https://www.facebook.com/nguyen.vo.thanh.bao'
// Nhớ tên đã vào lần trước trên máy này, để người quen khỏi gõ lại.
const LAST_NAME = 'ncp-name'

type Step = 'ask' | 'login' | 'letter' | 'stranger' | 'register' | 'browser'

const LINES: Record<Step, string> = {
  ask: 'Vị bằng hữu, ngươi là ai?',
  login: 'Thì ra là người quen. Mời xưng ám hiệu.',
  letter: 'Tiên sinh bình thường sợ người lạ, ngươi có thư của huynh ấy không?',
  stranger: 'Hay là ngươi viết thư cho huynh ấy đi.',
  register: 'Đúng là thư của huynh ấy. Mời ghi danh.',
  browser: 'Khoan đã. Trong Facebook hay Zalo, tắt màn hình là nhạc im. Bấm ⋯ ở góc, chọn Mở bằng trình duyệt rồi hãy vào.',
}

// Lời thị nữ hiện dần; chạm vào là hiện hết. Phần chưa hiện vẫn giữ chỗ để khung không nhảy.
function Say({ text }: { text: string }) {
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const [n, setN] = useState(still ? text.length : 0)
  useEffect(() => setN(still ? text.length : 0), [text, still])
  useEffect(() => {
    if (n >= text.length) return
    const t = setTimeout(() => setN(n + 1), 28)
    return () => clearTimeout(t)
  }, [n, text])
  return (
    <p className="say" onClick={() => setN(text.length)} aria-live="polite" aria-label={text}>
      <span aria-hidden="true">{text.slice(0, n)}<span className="unsaid">{text.slice(n)}</span></span>
    </p>
  )
}

export function AuthForm({ onDone }: { onDone: (u: User) => void }) {
  const [step, setStep] = useState<Step>('ask')
  const [name, setName] = useState(() => localStorage.getItem(LAST_NAME) ?? '')
  const [username, setUsername] = useState('')
  const [display, setDisplay] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [invite, setInvite] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [open, setOpen] = useState(false) // đã vào được: mở cổng rồi mới chuyển trang

  const enter = async (u: User) => {
    localStorage.setItem(LAST_NAME, username.trim())
    setOpen(true)
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) await new Promise((r) => setTimeout(r, 1300))
    onDone(u)
  }

  const go = (next: Step) => {
    setError('')
    setPassword('')
    setConfirm('')
    setStep(next)
  }

  // Nhắc đổi trình duyệt trước khi gõ mật khẩu: đăng nhập trong Facebook rồi sang Chrome thì phải gõ lại từ đầu.
  const [then, setThen] = useState<'login' | 'register'>('login')
  const welcome = (next: 'login' | 'register') => {
    if (!inAppBrowser(navigator.userAgent)) return go(next)
    setThen(next)
    go('browser')
  }

  const run = async (e: FormEvent, task: () => Promise<void>) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      await task()
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  const knock = (e: FormEvent) => run(e, async () => {
    await api.knock(name.trim())
    setUsername(name.trim())
    welcome('login')
  })
  const showLetter = (e: FormEvent) => run(e, async () => {
    await api.checkInvite(invite.trim().toUpperCase())
    welcome('register')
  })
  const login = (e: FormEvent) => run(e, async () => enter(await api.login(username, password)))
  const register = (e: FormEvent) => {
    if (password !== confirm) {
      e.preventDefault()
      return setError('Hai mật khẩu chưa giống nhau.')
    }
    return run(e, async () => enter(await api.register({ username, display_name: display, password, invite: invite.trim().toUpperCase() })))
  }

  // Báo lỗi cũng là lời thị nữ nói, nằm trong bong bóng.
  const line = open ? 'Mời vào, tiên sinh đang đợi.' : error || LINES[step]
  const back = <button type="button" className="back-link" onClick={() => go(step === 'register' || step === 'stranger' || (step === 'browser' && then === 'register') ? 'letter' : 'ask')}>Quay lại</button>

  return (
    <main className="auth" data-open={open ? '' : undefined}>
      {/* Tranh có sẵn logo, bong bóng, ô nhập vẽ chết; phần thật đặt đè đúng vị trí đó (toạ độ trong styles.css). */}
      <div className="gate-art">
        <span className="mist" aria-hidden="true" />
        <span className="petals" aria-hidden="true"><i style={{ left: "58%", animationDelay: "0s", animationDuration: "11s" }} /><i style={{ left: "66%", animationDelay: "2.5s", animationDuration: "13s" }} /><i style={{ left: "74%", animationDelay: "5s", animationDuration: "10s" }} /><i style={{ left: "82%", animationDelay: "1.2s", animationDuration: "14s" }} /><i style={{ left: "88%", animationDelay: "7s", animationDuration: "12s" }} /><i style={{ left: "94%", animationDelay: "3.8s", animationDuration: "11s" }} /><i style={{ left: "62%", animationDelay: "9s", animationDuration: "15s" }} /><i style={{ left: "78%", animationDelay: "6s", animationDuration: "13s" }} /><i style={{ left: "70%", animationDelay: "10.5s", animationDuration: "12s" }} /></span>
        <img src={gate} width="1344" height="756" alt="Thị nữ áo xanh cầm đèn lồng đứng trước cổng Bạch Câu Hiên" />
        {/* Hai lớp thị nữ cùng khung: miệng khép và miệng mở. Lớp miệng mở chỉ hiện khi có câu thoại mới. */}
        <img className="maid-layer" src={maidKin} alt="" aria-hidden="true" />
        <img key={line} className="maid-layer maid-open" src={maidMo} alt="" aria-hidden="true" />
        {/* Mắt chớp vẽ chồng lên mặt trong tranh. */}
        <span className="face" aria-hidden="true">
          <i className="lid l" />
          <i className="lid r" />
        </span>
        <h1 className="gate-logo">Bạch Câu Hiên</h1>
        <div className="bubble" data-bad={!open && error ? '' : undefined} key={line}>
          <span className="speaker">Thị nữ</span>
          <Say text={line} />
        </div>

      <div className="dock" key={step} {...(open ? { inert: '' } : {})}>
        {step === 'ask' && (
          <>
            <form className="ask-row" onSubmit={knock}>
              <input value={name} onChange={(e) => { setName(e.target.value); setError('') }} maxLength={40} placeholder="Ta là… (tên hiển thị)" aria-label="Tên hiển thị" autoComplete="nickname" enterKeyHint="go" required />
              <button className="btn primary" disabled={busy || !name.trim()}>Xưng danh</button>
            </form>
            <button type="button" className="choice" onClick={() => { setUsername(''); go('letter') }}>Ta lần đầu mới tới..</button>
          </>
        )}

        {step === 'letter' && (
          <>
            <form className="ask-row" onSubmit={showLetter}>
              <input value={invite} onChange={(e) => { setInvite(e.target.value); setError('') }} placeholder="Mã mời" aria-label="Mã mời" autoCapitalize="characters" autoComplete="off" enterKeyHint="go" required />
              <button className="btn primary" disabled={busy || !invite.trim()}>Trình thư</button>
            </form>
            <button type="button" className="choice" onClick={() => go('stranger')}>Ta không biết hắn là ai</button>
            {back}
          </>
        )}

        {step === 'stranger' && (
          <>
            {FB_LINK && <a className="choice" href={FB_LINK} target="_blank" rel="noopener noreferrer">Viết thư qua Facebook</a>}
            {back}
          </>
        )}

        {step === 'browser' && (
          <>
            <button type="button" className="choice" onClick={() => go(then)}>Ta cứ vào ở đây</button>
            {back}
          </>
        )}

        {step === 'login' && (
          <form onSubmit={login}>
            {/* Đã xưng tên rồi, chỉ còn hỏi mật khẩu; ô ẩn để trình quản lý mật khẩu biết tài khoản nào. */}
            <input value={username} autoComplete="username" readOnly hidden />
            <input type="password" value={password} onChange={(e) => { setPassword(e.target.value); setError('') }} placeholder="Mật khẩu" aria-label={`Mật khẩu của ${username}`} autoComplete="current-password" autoFocus required />
            <button className="btn primary" disabled={busy}>Đăng nhập</button>
            {back}
          </form>
        )}

        {step === 'register' && (
          <form onSubmit={register}>
            <input value={username} onChange={(e) => { setUsername(e.target.value); setError('') }} placeholder="Tên đăng nhập" aria-label="Tên đăng nhập" autoCapitalize="none" autoComplete="username" enterKeyHint="next" autoFocus required />
            <input value={display} onChange={(e) => setDisplay(e.target.value)} maxLength={40} placeholder="Tên hiển thị" aria-label="Tên hiển thị" autoComplete="name" enterKeyHint="next" />
            <input type="password" value={password} onChange={(e) => { setPassword(e.target.value); setError('') }} placeholder="Mật khẩu (ít nhất 8 ký tự)" aria-label="Mật khẩu, ít nhất 8 ký tự" autoComplete="new-password" required />
            <input type="password" value={confirm} onChange={(e) => { setConfirm(e.target.value); setError('') }} placeholder="Nhập lại mật khẩu" aria-label="Nhập lại mật khẩu" autoComplete="new-password" required />
            <button className="btn primary" disabled={busy}>Tạo tài khoản</button>
            {back}
          </form>
        )}
      </div>
      </div>
    </main>
  )
}
