import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { api, errorText, uploadTrack, type BookDetail, type BookSummary, type Genre, type Track } from './api'
import { useUi } from './Dialogs'
import { Icon } from './Icons'
import { Empty, Skeleton } from './TrackList'

// Thư phòng: thể loại riêng, sách là danh sách chương có thứ tự, nghe tiếp đúng chỗ đã dừng.
export type PlayOpts = { book?: { id: number; speed: number }; resume?: { trackId: number; pos: number }; hold?: boolean }
type Props = { onPlay: (list: Track[], i: number, opts: PlayOpts) => void }
type Filter = 'all' | 'none' | number

const fmtSize = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)

// Bìa sách vẽ bằng khối: chữ đầu của tên sách trên nền gỗ. Không dùng hình người hay tranh có bản quyền.
function BookCover({ name }: { name: string }) {
  return <span className="book-cover" aria-hidden="true">{name.trim().charAt(0) || '書'}</span>
}

export function Study({ onPlay }: Props) {
  const { prompt, confirm, toast } = useUi()
  const [genres, setGenres] = useState<Genre[]>([])
  const [books, setBooks] = useState<BookSummary[]>([])
  const [loaded, setLoaded] = useState(false)
  const [filter, setFilter] = useState<Filter>('all')
  const [openId, setOpenId] = useState<number | null>(null)

  const load = useCallback(async () => {
    try {
      const [g, b] = await Promise.all([api.genres(), api.books()])
      setGenres(g)
      setBooks(b)
      setLoaded(true)
    } catch (e) {
      toast(errorText(e))
    }
  }, [toast])
  useEffect(() => { void load() }, [load])

  const shown = books.filter((b) => filter === 'all' || (filter === 'none' ? b.genre_id === null : b.genre_id === filter))
  const current = typeof filter === 'number' ? genres.find((g) => g.id === filter) ?? null : null

  const addGenre = async () => {
    const name = await prompt({ title: 'Thêm thể loại', input: { label: 'Tên thể loại', value: '' }, ok: 'Thêm' })
    if (!name?.trim()) return
    try {
      const r = await api.createGenre(name.trim())
      await load()
      setFilter(r.id)
    } catch (e) { toast(errorText(e)) }
  }

  const renameGenre = async () => {
    if (!current) return
    const name = await prompt({ title: 'Đổi tên thể loại', input: { label: 'Tên mới', value: current.name }, ok: 'Lưu' })
    if (!name?.trim()) return
    try { await api.renameGenre(current.id, name.trim()); await load() } catch (e) { toast(errorText(e)) }
  }

  const removeGenre = async () => {
    if (!current) return
    const ok = await confirm({ title: `Xóa thể loại "${current.name}"?`, body: 'Các sách trong thể loại sẽ chuyển sang "Chưa phân loại". Sách không bị xóa.', ok: 'Xóa', danger: true })
    if (!ok) return
    try { await api.deleteGenre(current.id); setFilter('all'); await load() } catch (e) { toast(errorText(e)) }
  }

  const addBook = async () => {
    const name = await prompt({ title: 'Tạo sách mới', input: { label: 'Tên sách', value: '' }, ok: 'Tạo' })
    if (!name?.trim()) return
    try {
      const r = await api.createBook(name.trim(), typeof filter === 'number' ? filter : null)
      await load()
      setOpenId(r.id)
    } catch (e) { toast(errorText(e)) }
  }

  if (openId !== null) {
    return <BookView id={openId} onBack={() => { setOpenId(null); void load() }} onPlay={onPlay} />
  }

  return (
    <section className="study" aria-label="Thư phòng">
      <div className="study-head">
        <h2 className="study-title">Thư phòng</h2>
        <div className="study-actions">
          <button className="btn" onClick={addGenre}>Thêm thể loại</button>
          <button className="btn primary" onClick={addBook}>Tạo sách</button>
        </div>
      </div>

      <div className="chips" role="group" aria-label="Lọc theo thể loại">
        <button aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>Tất cả <span>{books.length}</span></button>
        {genres.map((g) => (
          <button key={g.id} aria-pressed={filter === g.id} onClick={() => setFilter(g.id)}>{g.name} <span>{g.count}</span></button>
        ))}
        <button aria-pressed={filter === 'none'} onClick={() => setFilter('none')}>Chưa phân loại <span>{books.filter((b) => b.genre_id === null).length}</span></button>
      </div>

      {current && (
        <div className="study-genre-tools">
          <button className="link" onClick={renameGenre}>Đổi tên thể loại</button>
          <button className="link danger" onClick={removeGenre}>Xóa thể loại</button>
        </div>
      )}

      {!loaded ? <Skeleton /> : shown.length === 0 ? (
        <Empty
          title={books.length === 0 ? 'Thư phòng còn trống' : 'Thể loại này chưa có sách'}
          text="Tạo một sách, rồi thêm các chương theo thứ tự. Ví dụ: Tam Quốc gồm 120 chương."
          action="Tạo sách"
          onAction={addBook}
        />
      ) : (
        <ul className="shelf">
          {shown.map((b) => (
            <li key={b.id}>
              <button className="book" onClick={() => setOpenId(b.id)} aria-label={`Mở sách ${b.name}, ${b.count} chương`}>
                <BookCover name={b.name} />
                <span className="meta">
                  <span className="name clamp">{b.name}</span>
                  <span className="muted">{b.count} chương</span>
                </span>
                <Icon.Next />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

function BookView({ id, onBack, onPlay }: { id: number; onBack: () => void; onPlay: Props['onPlay'] }) {
  const { confirm, toast } = useUi()
  const [detail, setDetail] = useState<BookDetail | null>(null)
  const [title, setTitle] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [rights, setRights] = useState(false)
  const [busy, setBusy] = useState(false)
  const [pct, setPct] = useState(0)
  const fileInput = useRef<HTMLInputElement>(null)

  const load = useCallback(async () => {
    try { setDetail(await api.book(id)) } catch (e) { toast(errorText(e)) }
  }, [id, toast])
  useEffect(() => { void load() }, [load])

  if (!detail) return <Skeleton />

  // Chỉ các chương còn xem được mới vào hàng nghe.
  const playable = detail.items.flatMap((it) => (it.available && it.track ? [{ id: it.id, track: it.track }] : []))
  const speed = detail.progress?.speed ?? 1
  const resumeIdx = detail.progress ? playable.findIndex((it) => it.track.id === detail.progress?.track_id) : -1
  const listOf = () => playable.map((it) => it.track)
  const playFrom = (i: number, resume?: { trackId: number; pos: number }, hold = false) =>
    onPlay(listOf(), i, { book: { id, speed }, resume, hold })

  const addChapter = async (e: FormEvent) => {
    e.preventDefault()
    if (!file || !rights || busy) return
    const t = title.trim()
    if (!t) return toast('Nhập tên chương.')
    setBusy(true)
    setPct(0)
    try {
      const f = new FormData()
      f.set('title', t)
      f.set('visibility', 'private')
      f.set('kind', 'audio')
      f.set('rights', '1')
      f.set('audio', file)
      const up = await uploadTrack(f, setPct).promise
      // Giữ nguyên mọi chương hiện có (kể cả chương đã mất), chỉ thêm chương mới vào cuối.
      await api.setPlaylistTracks(id, [...detail.items.map((it) => it.id), up.id])
      setFile(null)
      setTitle('')
      setRights(false)
      if (fileInput.current) fileInput.current.value = ''
      toast(`Đã thêm chương: ${t}`)
      await load()
    } catch (err) {
      toast(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  const removeChapter = async (itemId: number) => {
    const ok = await confirm({ title: 'Bỏ chương này khỏi sách?', body: 'File vẫn còn trong thư viện của bạn.', ok: 'Bỏ', danger: true })
    if (!ok) return
    try {
      await api.setPlaylistTracks(id, detail.items.filter((it) => it.id !== itemId).map((it) => it.id))
      await load()
    } catch (e) { toast(errorText(e)) }
  }

  return (
    <section className="study book-view" aria-label={detail.name}>
      <button className="link back" onClick={onBack}>← Thư phòng</button>
      <div className="book-head">
        <BookCover name={detail.name} />
        <div>
          <h2 className="study-title">{detail.name}</h2>
          <p className="muted">{detail.items.length} chương</p>
        </div>
      </div>

      {resumeIdx >= 0 && detail.progress && (
        <button className="btn primary wide" onClick={() => playFrom(resumeIdx, { trackId: detail.progress!.track_id, pos: detail.progress!.position_sec }, true)}>
          Tiếp tục nghe: chương {resumeIdx + 1} · {Math.floor(detail.progress.position_sec / 60)}:{String(Math.floor(detail.progress.position_sec % 60)).padStart(2, '0')}
        </button>
      )}

      {detail.items.length === 0 ? (
        <Empty title="Sách chưa có chương" text="Thêm chương bên dưới, theo đúng thứ tự nghe." />
      ) : (
        <ol className="chapters">
          {detail.items.map((it, n) => (
            <li key={it.id} className="chapter" data-on={resumeIdx >= 0 && playable[resumeIdx]?.id === it.id ? '1' : undefined}>
              {it.available && it.track ? (
                <button className="chapter-play" onClick={() => playFrom(playable.findIndex((x) => x.id === it.id))}>
                  <span className="num">{n + 1}</span>
                  <span className="clamp">{it.track.title}</span>
                </button>
              ) : (
                <span className="chapter-play muted"><span className="num">{n + 1}</span> Không còn khả dụng</span>
              )}
              <button className="ic" onClick={() => removeChapter(it.id)} aria-label={`Bỏ chương ${n + 1}`}><Icon.Close /></button>
            </li>
          ))}
        </ol>
      )}

      <form className="chapter-add" onSubmit={addChapter}>
        <h3 className="sheet-title">Thêm chương</h3>
        <label>
          File âm thanh (mp3, m4a, m4b, tối đa 150 MB)
          <input
            ref={fileInput} type="file" accept=".mp3,.m4a,.m4b,audio/mpeg,audio/mp4"
            onChange={(e) => { const f = e.target.files?.[0] ?? null; setFile(f); if (f && !title) setTitle(f.name.replace(/\.(mp3|m4a|m4b)$/i, '')) }}
          />
        </label>
        {file && <p className="muted">{file.name} · {fmtSize(file.size)}</p>}
        <label>
          Tên chương
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
        </label>
        <label className="inline">
          <input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} /> Tôi có quyền đăng file này
        </label>
        <button className="btn primary" disabled={busy || !file || !rights || !title.trim()}>
          {busy ? `Đang tải lên ${Math.round(pct * 100)}%` : 'Thêm vào sách'}
        </button>
      </form>
    </section>
  )
}
