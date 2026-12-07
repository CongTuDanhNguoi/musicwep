import { useEffect, useState, type FormEvent } from 'react'
import { api, errorText, type User } from './api'
import { Logo } from './Brand'
import { GateScene } from './GateScene'

// Link Facebook của chủ nhà, hiện cho khách chưa có thư mời.
const FB_LINK = ''

type Step = 'ask' | 'login' | 'letter' | 'stranger' | 'register'

const LINES: Record<Step, string> = {
  ask: 'Vị bằng hữu, ngươi là ai?',
  login: 'Thì ra là người quen. Mời xưng ám hiệu.',
  letter: 'Tiên sinh bình thường sợ người lạ, ngươi có thư của huynh ấy không?',
  stranger: 'Hay là ngươi viết thư cho huynh ấy đi.',
  register: 'Đúng là thư của huynh ấy. Mời ghi danh.',
}

// Lời thư đồng hiện dần; chạm vào là hiện hết. Phần chưa hiện vẫn giữ chỗ để khung không nhảy.
function Say({ text, onTalk }: { text: string; onTalk: (talking: boolean) => void }) {
  const still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
  const [n, setN] = useState(still ? text.length : 0)
  useEffect(() => onTalk(n < text.length), [n, text, onTalk])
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
  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [display, setDisplay] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [invite, setInvite] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [talking, setTalking] = useState(false)
  const [open, setOpen] = useState(false) // đã vào được: mở cổng rồi mới chuyển trang

  const enter = async (u: User) => {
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
    go('login')
  })
  const showLetter = (e: FormEvent) => run(e, async () => {
    await api.checkInvite(invite.trim().toUpperCase())
    go('register')
  })
  const login = (e: FormEvent) => run(e, async () => enter(await api.login(username, password)))
  const register = (e: FormEvent) => {
    if (password !== confirm) {
      e.preventDefault()
      return setError('Hai mật khẩu chưa giống nhau.')
    }
    return run(e, async () => enter(await api.register({ username, display_name: display, password, invite: invite.trim().toUpperCase() })))
  }

  const alert = error && <p className="error" role="alert">{error}</p>
  const back = <button type="button" className="link" onClick={() => go(step === 'register' || step === 'stranger' ? 'letter' : 'ask')}>Quay lại</button>

  return (
    <main className="auth enter">
      <h1 style={{ ['--i' as string]: 0 }}><Logo big /></h1>
      <div style={{ ['--i' as string]: 1 }}><GateScene ajar={step === 'login' || step === 'register'} open={open} talking={talking} /></div>
      <div className="paper talk" style={{ ['--i' as string]: 2 }}>
        <span className="speaker">Thư đồng</span>
        <Say key={open ? 'say-open' : `say-${step}`} text={open ? 'Mời vào, tiên sinh đang đợi.' : LINES[step]} onTalk={setTalking} />
        <div className="answers" key={step} {...(open ? { inert: '' } : {})}>

        {step === 'ask' && (
          <>
            <form onSubmit={knock}>
              <label>
                Ta là…
                <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="tên hiển thị của ngươi" autoComplete="nickname" enterKeyHint="go" required />
              </label>
              {alert}
              <button className="btn primary" disabled={busy || !name.trim()}>Xưng danh</button>
            </form>
            <button type="button" className="btn" onClick={() => go('letter')}>Ta lần đầu mới tới..</button>
          </>
        )}

        {step === 'letter' && (
          <>
            <form onSubmit={showLetter}>
              <label>
                Thư mời <span className="muted">(mã mời)</span>
                <input value={invite} onChange={(e) => setInvite(e.target.value)} autoCapitalize="characters" autoComplete="off" enterKeyHint="go" required />
              </label>
              {alert}
              <button className="btn primary" disabled={busy || !invite.trim()}>Trình thư</button>
            </form>
            <button type="button" className="btn" onClick={() => go('stranger')}>Ta không biết hắn là ai</button>
            {back}
          </>
        )}

        {step === 'stranger' && (
          <>
            {FB_LINK && <a className="btn primary" href={FB_LINK} target="_blank" rel="noopener noreferrer">Viết thư qua Facebook</a>}
            {back}
          </>
        )}

        {step === 'login' && (
          <form onSubmit={login}>
            <label>
              Tên đăng nhập
              <input value={username} onChange={(e) => setUsername(e.target.value)} autoCapitalize="none" autoComplete="username" required />
            </label>
            <label>
              Mật khẩu
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" autoFocus required />
            </label>
            {alert}
            <button className="btn primary" disabled={busy}>Đăng nhập</button>
            {back}
          </form>
        )}

        {step === 'register' && (
          <form onSubmit={register}>
            <label>
              Tên đăng nhập
              <input value={username} onChange={(e) => setUsername(e.target.value)} autoCapitalize="none" autoComplete="username" enterKeyHint="next" required />
            </label>
            <label>
              Tên hiển thị
              <input value={display} onChange={(e) => setDisplay(e.target.value)} maxLength={40} autoComplete="name" enterKeyHint="next" />
            </label>
            <label>
              Mật khẩu <span className="muted">(ít nhất 8 ký tự)</span>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required />
            </label>
            <label>
              Nhập lại mật khẩu
              <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" required />
            </label>
            {alert}
            <button className="btn primary" disabled={busy}>Tạo tài khoản</button>
            {back}
          </form>
        )}
        </div>
      </div>
    </main>
  )
}
