import { useCallback, useEffect, useRef, useState } from 'react'
import { useUi } from './Dialogs'
import { Icon } from './Icons'
import { api, errorText, fmtBytes, type AdminInvite, type AdminTrack, type AdminUser, type BgmSlot, type Stats } from './api'

type Section = 'users' | 'invites' | 'tracks' | 'bgm' | 'stats'

export function Admin({ onClose }: { onClose: () => void }) {
  const [sec, setSec] = useState<Section>('users')
  const labels: [Section, string][] = [['users', 'Thành viên'], ['invites', 'Mã mời'], ['tracks', 'Bài hát'], ['bgm', 'Nhạc nền'], ['stats', 'Thống kê']]
  return (
    <section className="paper">
      <div className="admin-head">
        <h2>Quản trị</h2>
        <button className="ic" onClick={onClose} aria-label="Thoát chế độ quản trị"><Icon.Close /></button>
      </div>
      <div className="seg" role="tablist">
        {labels.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={sec === k} className={sec === k ? 'on' : ''} onClick={() => setSec(k)}>{l}</button>
        ))}
      </div>
      {sec === 'users' && <Users />}
      {sec === 'invites' && <Invites />}
      {sec === 'tracks' && <Tracks />}
      {sec === 'bgm' && <BgmView />}
      {sec === 'stats' && <StatsView />}
    </section>
  )
}

function useLoad<T>(fn: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState('')
  const load = useCallback(async () => {
    try {
      setData(await fn())
      setError('')
    } catch (e) {
      setError(errorText(e))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => { void load() }, [load])
  return { data, error, setError, load }
}

function Users() {
  const { confirm } = useUi()
  const { data, error, setError, load } = useLoad<AdminUser[]>(api.adminUsers)
  const [temp, setTemp] = useState('')
  const noticeRef = useRef<HTMLParagraphElement>(null)
  // Thông báo nằm đầu bảng; kéo về đó để admin thấy mật khẩu tạm ngay sau khi bấm.
  useEffect(() => { if (temp) noticeRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }) }, [temp])
  const act = async (fn: () => Promise<{ temp_password?: string }>) => {
    try {
      setError('')
      const r = await fn()
      setTemp(r.temp_password ? `Mật khẩu tạm: ${r.temp_password} (chỉ hiện một lần, hãy gửi cho người đó)` : '')
      await load()
    } catch (e) {
      setError(errorText(e))
    }
  }
  return (
    <>
      {error && <p className="error" role="alert">{error}</p>}
      {temp && <p ref={noticeRef} className="notice" role="status">{temp}</p>}
      <ul className="tracks">
        {data?.map((u) => (
          <li key={u.id} className="admin-row">
            <span className="meta">
              <span className="name">{u.display_name} <span className="muted">@{u.username}</span></span>
              <span className="muted">
                {u.track_count} bài · {u.is_admin ? 'admin · ' : ''}{u.is_active ? 'đang hoạt động' : 'đã khóa'}
                {u.last_login_at ? ` · vào lần cuối ${u.last_login_at.slice(0, 10)}` : ''}
              </span>
            </span>
            <span className="actions">
              <button className="link" onClick={() => act(() => api.adminPatchUser(u.id, { is_active: !u.is_active }))}>{u.is_active ? 'Khóa' : 'Mở'}</button>
              <button className="link" onClick={async () => { if (await confirm({ title: `Đặt lại mật khẩu của ${u.username}?`, ok: 'Đặt lại' })) void act(() => api.adminPatchUser(u.id, { reset_password: true })) }}>Đặt lại mật khẩu</button>
              <button className="link" onClick={() => act(() => api.adminPatchUser(u.id, { is_admin: !u.is_admin }))}>{u.is_admin ? 'Thu quyền admin' : 'Cấp admin'}</button>
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}

function Invites() {
  const { data, error, setError, load } = useLoad<AdminInvite[]>(api.adminInvites)
  const { toast } = useUi()
  const [uses, setUses] = useState(1)
  const [days, setDays] = useState(7)
  const [fresh, setFresh] = useState('')
  const [copied, setCopied] = useState(false)

  // Báo "Đã sao chép" trong 2 giây; nếu trình duyệt không cho ghi clipboard thì báo để chép tay.
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(fresh)
      flashCopied()
    } catch {
      // Trình duyệt chặn Clipboard API: dùng cách cũ qua ô ẩn.
      const ta = document.createElement('textarea')
      ta.value = fresh
      ta.setAttribute('readonly', '')
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(ta)
      if (ok) flashCopied()
      else toast('Không sao chép được. Hãy chọn mã và sao chép tay.')
    }
  }
  const flashCopied = () => {
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <>
      <form className="inline-form" onSubmit={async (e) => {
        e.preventDefault()
        try { setFresh((await api.adminCreateInvite(uses, days)).code); await load() } catch (err) { setError(errorText(err)) }
      }}>
        <label className="compact">Số lần dùng<input type="number" min={1} max={100} value={uses} onChange={(e) => setUses(Number(e.target.value))} /></label>
        <label className="compact">Hết hạn sau (ngày, 0 = không)<input type="number" min={0} max={365} value={days} onChange={(e) => setDays(Number(e.target.value))} /></label>
        <button className="btn primary">Tạo mã</button>
      </form>
      {fresh && (
        <p className="notice" role="status">
          Mã mới: <strong>{fresh}</strong>{' '}
          <button className="link" onClick={copy}>{copied ? 'Đã sao chép' : 'Sao chép'}</button>
        </p>
      )}
      {error && <p className="error" role="alert">{error}</p>}
      <ul className="tracks">
        {data?.map((i) => (
          <li key={i.id} className="admin-row">
            <span className="meta">
              <span className="name">{i.code}</span>
              <span className="muted">
                {i.used_count}/{i.max_uses} lượt{i.expires_at ? ` · hết hạn ${i.expires_at.slice(0, 10)}` : ''}{i.revoked ? ' · đã thu hồi' : ''}
              </span>
            </span>
            {!i.revoked && (
              <button className="link danger" onClick={async () => { try { await api.adminRevokeInvite(i.id); await load() } catch (e) { setError(errorText(e)) } }}>Thu hồi</button>
            )}
          </li>
        ))}
      </ul>
    </>
  )
}

function Tracks() {
  const { confirm } = useUi()
  const { data, error, setError, load } = useLoad<AdminTrack[]>(api.adminTracks)
  const act = async (fn: () => Promise<unknown>) => {
    try { await fn(); await load() } catch (e) { setError(errorText(e)) }
  }
  return (
    <>
      <p className="muted">Admin ẩn hoặc xóa được bài vi phạm, nhưng không nghe được bài riêng tư của người khác.</p>
      {error && <p className="error" role="alert">{error}</p>}
      <ul className="tracks">
        {data?.map((t) => (
          <li key={t.id} className="admin-row">
            <span className="meta">
              <span className="name">{t.title}</span>
              <span className="muted">{t.owner_name} · {t.visibility === 'private' ? 'riêng tư' : 'công khai'} · {fmtBytes(t.bytes)}{t.hidden ? ' · đang ẩn' : ''}</span>
            </span>
            <span className="actions">
              <button className="link" onClick={() => act(() => api.adminHideTrack(t.id, !t.hidden))}>{t.hidden ? 'Bỏ ẩn' : 'Ẩn'}</button>
              <button className="link danger" onClick={async () => { if (await confirm({ title: `Xóa "${t.title}"?`, body: 'Không khôi phục được.', ok: 'Xóa', danger: true })) void act(() => api.adminDeleteTrack(t.id)) }}>Xóa</button>
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}

const BGM_PARTS: [BgmSlot, string][] = [['gate', 'Màn mở đầu'], ['home', 'Sau khi đăng nhập'], ['study', 'Thư phòng']]

function BgmView() {
  const { data, error: loadError, load } = useLoad<Record<BgmSlot, string>>(api.bgmNames)
  const [busy, setBusy] = useState<BgmSlot | null>(null)
  const [over, setOver] = useState<BgmSlot | null>(null)
  const [error, setError] = useState('')
  if (loadError) return <p className="error" role="alert">{loadError}</p>
  if (!data) return null
  const change = async (slot: BgmSlot, fn: () => Promise<unknown>) => {
    setBusy(slot)
    setError('')
    try {
      await fn()
      await load()
      window.dispatchEvent(new Event('ncp:bgm'))
    } catch (e) { setError(errorText(e)) }
    setBusy(null)
  }
  const take = (slot: BgmSlot, file: File | undefined) => {
    if (!file || busy) return
    if (!file.name.toLowerCase().endsWith('.mp3')) return setError('File này không phải mp3.')
    void change(slot, () => api.setBgm(slot, file))
  }
  return (
    <div className="bgm-set">
      <p className="muted">Thả file mp3 vào từng phần; nhạc sẽ lặp lại mãi. Bài của màn mở đầu thì người chưa đăng nhập cũng nghe được.</p>
      {error && <p className="error" role="alert">{error}</p>}
      {BGM_PARTS.map(([slot, label]) => (
        <div key={slot}>
          <strong>{label}</strong>
          <label
            className={over === slot ? 'drop over' : 'drop'}
            onDragOver={(e) => { e.preventDefault(); setOver(slot) }}
            onDragLeave={() => setOver(null)}
            onDrop={(e) => { e.preventDefault(); setOver(null); take(slot, e.dataTransfer.files[0]) }}
          >
            <span aria-live="polite">{busy === slot ? 'Đang tải lên…' : data[slot] ? `✓ ${data[slot]}` : 'Kéo thả hoặc chọn file mp3'}</span>
            <input type="file" accept=".mp3,audio/mpeg" disabled={!!busy} aria-label={`Nhạc nền: ${label}`} onChange={(e) => { take(slot, e.target.files?.[0]); e.target.value = '' }} />
          </label>
          {data[slot] && <button className="link danger" disabled={!!busy} onClick={() => void change(slot, () => api.removeBgm(slot))}>Gỡ nhạc</button>}
        </div>
      ))}
    </div>
  )
}

function StatsView() {
  const { data, error } = useLoad<Stats>(api.adminStats)
  if (error) return <p className="error" role="alert">{error}</p>
  if (!data) return null
  return (
    <dl className="stats">
      <div><dt>Thành viên</dt><dd>{data.users}</dd></div>
      <div><dt>Bài hát</dt><dd>{data.tracks}</dd></div>
      <div><dt>Dung lượng đã dùng</dt><dd>{fmtBytes(data.bytes_used)}</dd></div>
      <div><dt>Ngưỡng cảnh báo</dt><dd>{fmtBytes(data.warn_bytes)}</dd></div>
      {data.over_warning && <p className="error" role="alert">Đã vượt ngưỡng cảnh báo dung lượng.</p>}
    </dl>
  )
}
