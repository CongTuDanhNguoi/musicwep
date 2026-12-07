import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react'
import { ApiFail, errorText, fmtBytes, uploadTrack, youtubeCover } from './api'
import { useUi } from './Dialogs'
import { youtubeId } from './youtube'

export function UploadForm({ onDone }: { onDone: () => Promise<void> }) {
  const [title, setTitle] = useState('')
  const [audio, setAudio] = useState<File | null>(null)
  const [audioErr, setAudioErr] = useState('')
  const [cover, setCover] = useState<File | null>(null)
  const [coverErr, setCoverErr] = useState('')
  const [preview, setPreview] = useState('')
  const [link, setLink] = useState('')
  const wanted = useRef<string | null>(null) // mã video đang chờ ảnh, để ảnh về trễ không đè lựa chọn mới
  const [visibility, setVisibility] = useState<'private' | 'members'>('private')
  const [rights, setRights] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const abort = useRef<(() => void) | null>(null)
  const { toast } = useUi()

  // FileReader (data:) thay vì blob: vì CSP của server chỉ cho phép data: với ảnh.
  useEffect(() => {
    if (!cover) return setPreview('')
    const r = new FileReader()
    r.onload = () => setPreview(String(r.result))
    r.readAsDataURL(cover)
    return () => r.abort()
  }, [cover])

  // Đang tải lên thì cảnh báo khi người dùng đóng tab.
  useEffect(() => {
    if (!busy) return
    const h = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', h)
    return () => window.removeEventListener('beforeunload', h)
  }, [busy])

  // Kiểm ngay khi chọn file, không đợi tải xong mới báo lỗi.
  const pickAudio = (f: File | null) => {
    setAudio(null)
    setAudioErr('')
    if (!f) return
    if (!f.name.toLowerCase().endsWith('.mp3')) return setAudioErr('File này không phải mp3.')
    setAudio(f)
    if (!title.trim()) setTitle(f.name.replace(/\.mp3$/i, '').replace(/[_]+/g, ' ').trim().slice(0, 120))
  }
  // Chọn hình bằng tay (hoặc bỏ hình) thì link cũ không còn tác dụng.
  const pickCover = (f: File | null) => {
    wanted.current = null
    setLink('')
    setCover(null)
    setCoverErr('')
    if (!f) return
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) return setCoverErr('Hình bìa phải là jpg, png hoặc webp.')
    setCover(f)
  }

  // Dán link là tự lấy ảnh, không cần bấm thêm gì.
  const pickLink = async (value: string) => {
    setLink(value)
    setCoverErr('')
    const id = youtubeId(value)
    if (id === wanted.current) return
    wanted.current = id
    if (!id) return
    setCover(null)
    try {
      const file = await youtubeCover(id)
      if (wanted.current === id) setCover(file)
    } catch (e) {
      if (wanted.current !== id) return
      wanted.current = null
      setCoverErr(errorText(e))
    }
  }

  // Kéo thả file vào ô: nhận file đầu tiên, dùng lại đúng hàm kiểm của ô chọn file.
  const [over, setOver] = useState<'audio' | 'cover' | ''>('')
  const dropOn = (kind: 'audio' | 'cover') => ({
    onDragOver: (e: DragEvent) => { e.preventDefault(); setOver(kind) },
    onDragLeave: () => setOver(''),
    onDrop: (e: DragEvent) => {
      e.preventDefault()
      setOver('')
      const f = e.dataTransfer.files[0] ?? null
      if (kind === 'audio') pickAudio(f)
      else pickCover(f)
    },
  })

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!audio) return setAudioErr('Chưa chọn file mp3.')
    const f = new FormData()
    f.set('title', title)
    f.set('visibility', visibility)
    f.set('rights', rights ? '1' : '0')
    f.set('audio', audio)
    if (cover) f.set('cover', cover)
    setBusy(true)
    setError('')
    setProgress(0)
    const up = uploadTrack(f, setProgress)
    abort.current = up.abort
    try {
      await up.promise
      toast(`Đã đăng "${title.trim()}".`)
      await onDone()
    } catch (err) {
      if (!(err instanceof ApiFail && err.code === 'cancelled')) setError(errorText(err))
      setBusy(false)
    } finally {
      abort.current = null
    }
  }

  return (
    <form className="paper view" onSubmit={submit} noValidate>
      <h2>Đăng bài</h2>

      <div className="field">
        <span className="label">File mp3</span>
        <label className={`drop${over === 'audio' ? ' over' : ''}`} {...dropOn('audio')}>
          <input type="file" accept=".mp3,audio/mpeg" onChange={(e) => pickAudio(e.target.files?.[0] ?? null)} aria-describedby={audioErr ? 'audio-err' : undefined} aria-invalid={!!audioErr} />
          {audio ? <span><strong>{audio.name}</strong> <span className="muted">{fmtBytes(audio.size)}</span></span> : <span>Kéo thả hoặc chạm để chọn file mp3</span>}
        </label>
        {audioErr && <p id="audio-err" className="error" role="alert">{audioErr}</p>}
      </div>

      <label>
        Tiêu đề
        <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} required />
      </label>

      <div className="field">
        <span className="label">Hình bìa (không bắt buộc, jpg/png/webp, kéo thả hoặc chọn)</span>
        <div className={`cover-pick${over === 'cover' ? ' over' : ''}`} {...dropOn('cover')}>
          {preview && <img className="cover-prev" src={preview} width={96} height={96} alt="Xem trước hình bìa" />}
          <label className="btn">
            {cover ? 'Đổi hình' : 'Chọn hình'}
            <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => pickCover(e.target.files?.[0] ?? null)} />
          </label>
          {cover && <button type="button" className="link" onClick={() => pickCover(null)}>Bỏ hình</button>}
        </div>
        <label className="compact">
          Hoặc dán link YouTube để lấy ảnh bìa của video
          <input type="url" inputMode="url" value={link} onChange={(e) => void pickLink(e.target.value)} onBlur={() => { if (link.trim() && !youtubeId(link)) setCoverErr('Link YouTube chưa đúng.') }} placeholder="https://youtu.be/..." />
        </label>
        {coverErr && <p className="error" role="alert">{coverErr}</p>}
      </div>

      <fieldset>
        <legend>Ai nghe được bài này?</legend>
        <label className="inline">
          <input type="radio" name="visibility" checked={visibility === 'private'} onChange={() => setVisibility('private')} /> Riêng tư: chỉ mình tôi
        </label>
        <label className="inline">
          <input type="radio" name="visibility" checked={visibility === 'members'} onChange={() => setVisibility('members')} /> Công khai: mọi thành viên đã đăng nhập
        </label>
      </fieldset>

      <label className="inline">
        <input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} required /> Tôi có quyền đăng bài này
      </label>

      {error && <p className="error" role="alert">{error}</p>}
      {busy && (
        <div className="progress">
          <progress value={progress} max={1} aria-label="Tiến độ tải lên" />
          <span className="muted">{Math.round(progress * 100)}%</span>
          <button type="button" className="link" onClick={() => abort.current?.()}>Hủy</button>
        </div>
      )}
      <button className="btn primary" disabled={busy || !audio || !rights || !title.trim()}>{busy ? 'Đang tải lên…' : 'Đăng'}</button>
    </form>
  )
}
