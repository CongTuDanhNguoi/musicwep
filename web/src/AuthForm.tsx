import { useState, type FormEvent } from 'react'
import { api, errorText, type User } from './api'
import { Logo } from './Brand'
import { BACH_CAU, POODLE, PixelSprite } from './Pixel'

export function AuthForm({ onDone }: { onDone: (u: User) => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [username, setUsername] = useState('')
  const [display, setDisplay] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [invite, setInvite] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (mode === 'register' && password !== confirm) return setError('Hai mật khẩu chưa giống nhau.')
    setBusy(true)
    setError('')
    try {
      const u =
        mode === 'login'
          ? await api.login(username, password)
          : await api.register({ username, display_name: display, password, invite: invite.trim().toUpperCase() })
      onDone(u)
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth enter">
      <div className="auth-head" style={{ ['--i' as string]: 0 }}>
        <div className="mascot-row">
          <PixelSprite rows={BACH_CAU} scale={5} className="mascot" label="Bạch Câu, linh vật của app" />
          <PixelSprite rows={POODLE} scale={4} className="mascot pup" />
        </div>
        <h1><Logo big /></h1>
        <p className="tagline" style={{ ['--i' as string]: 1 }}>Nghe nhạc dưới ánh trăng</p>
      </div>
      <form className="paper" onSubmit={submit} style={{ ['--i' as string]: 2 }}>
        <h2>{mode === 'login' ? 'Đăng nhập' : 'Đăng ký'}</h2>
        <label>
          Tên đăng nhập
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoCapitalize="none" autoComplete="username" enterKeyHint="next" required />
        </label>
        {mode === 'register' && (
          <label>
            Tên hiển thị
            <input value={display} onChange={(e) => setDisplay(e.target.value)} maxLength={40} autoComplete="name" enterKeyHint="next" />
          </label>
        )}
        <label>
          Mật khẩu {mode === 'register' && <span className="muted">(ít nhất 8 ký tự)</span>}
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required />
        </label>
        {mode === 'register' && (
          <label>
            Nhập lại mật khẩu
            <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="new-password" required />
          </label>
        )}
        {mode === 'register' && (
          <label>
            Mã mời <span className="muted">(do người quản lý gửi cho bạn)</span>
            <input value={invite} onChange={(e) => setInvite(e.target.value)} autoCapitalize="characters" required />
          </label>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn primary" disabled={busy}>{mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}</button>
        <button type="button" className="link" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); setConfirm('') }}>
          {mode === 'login' ? 'Có mã mời? Đăng ký' : 'Đã có tài khoản? Đăng nhập'}
        </button>
      </form>
    </main>
  )
}
