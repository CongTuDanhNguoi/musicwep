import { useState, type FormEvent } from 'react'
import { api, errorText } from './api'
import { Sheet, useUi } from './Dialogs'

export function ChangePassword({ username, onClose }: { username: string; onClose: () => void }) {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [again, setAgain] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { toast } = useUi()

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if ([...next].length < 8) return setError('Mật khẩu mới cần ít nhất 8 ký tự.')
    if (next !== again) return setError('Hai mật khẩu mới chưa giống nhau.')
    if (next === current) return setError('Mật khẩu mới phải khác mật khẩu hiện tại.')
    setBusy(true)
    setError('')
    try {
      await api.changePassword(current, next)
      toast('Đã đổi mật khẩu.')
      onClose()
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }

  return (
    <Sheet open onClose={onClose} title="Đổi mật khẩu">
      <form className="sheet-body" onSubmit={submit} noValidate>
        <h3 className="sheet-title">Đổi mật khẩu</h3>
        {/* ô ẩn để trình quản lý mật khẩu biết đang đổi cho tài khoản nào */}
        <input type="text" name="username" autoComplete="username" value={username} readOnly hidden />
        <label>
          Mật khẩu hiện tại
          <input type="password" value={current} onChange={(e) => setCurrent(e.target.value)} autoComplete="current-password" enterKeyHint="next" autoFocus />
        </label>
        <label>
          Mật khẩu mới <span className="muted">(ít nhất 8 ký tự)</span>
          <input type="password" value={next} onChange={(e) => setNext(e.target.value)} autoComplete="new-password" enterKeyHint="next" />
        </label>
        <label>
          Nhập lại mật khẩu mới
          <input type="password" value={again} onChange={(e) => setAgain(e.target.value)} autoComplete="new-password" enterKeyHint="done" />
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn primary" disabled={busy || !current || !next || !again}>{busy ? 'Đang đổi…' : 'Đổi mật khẩu'}</button>
      </form>
    </Sheet>
  )
}
