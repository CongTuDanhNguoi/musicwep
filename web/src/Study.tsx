import { useCallback, useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react'
import { api, bookCoverUrl, errorText, uploadTrack, youtubeCover, type BookDetail, type BookSummary, type Genre, type Mark, type Track } from './api'
import { attachChapter, dropChapter } from './chapters'
import { Sheet, useUi } from './Dialogs'
import { fmt } from './format'
import { Icon } from './Icons'
import { StudyScene } from './StudyScene'
import { Empty, Skeleton } from './TrackList'
import { youtubeId } from './youtube'

// Thư phòng: sách là danh sách chương có thứ tự, nghe tiếp đúng chỗ đã dừng.
// Sách công khai thì mọi thành viên nghe được, giống bài nhạc công khai.
export type PlayOpts = { book?: { id: number; speed: number; cover?: number }; resume?: { trackId: number; pos: number }; hold?: boolean }
type Props = { onPlay: (list: Track[], i: number, opts: PlayOpts) => void }
type Filter = 'all' | 'none' | number
type Visibility = 'private' | 'members'

const AUDIO_EXT = /\.(mp3|m4a|m4b)$/i
const COVERS = ['#7a2e24', '#2f4a3a', '#2c3d5c', '#6b4a24', '#4b2f4f', '#1f5150']
const coverColor = (name: string) => COVERS[[...name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % COVERS.length]

// Bìa sách đóng chỉ kiểu cổ: màu theo tên, nhãn giấy ghi tên sách. Có hình bìa thì hình thay nhãn.
function BookCover({ name, size, image, onSquare }: { name: string; size?: 'small' | 'big'; image?: string; onSquare?: (square: boolean) => void }) {
  return (
    <span className={`book-cover ${size ?? ''}`} style={{ '--c': coverColor(name) } as CSSProperties} aria-hidden="true">
      {image ? <img src={image} alt="" onLoad={(e) => onSquare?.(e.currentTarget.naturalWidth === e.currentTarget.naturalHeight)} /> : <span className="book-slip">{size === 'small' ? name.trim().charAt(0) : name}</span>}
    </span>
  )
}

// Gọi chung cho mọi nơi có nút "Nghe tiếp": phát cả sách từ chỗ đã dừng, hoặc từ đầu.
export function startBook(b: BookDetail, onPlay: Props['onPlay'], from?: number, pos?: number) {
  const list = b.items.flatMap((it) => (it.available && it.track ? [it.track] : []))
  if (list.length === 0) return false
  const speed = b.progress?.speed ?? 1
  const at = list.findIndex((t) => t.id === b.progress?.track_id)
  const i = from ?? Math.max(0, at)
  const resume = pos !== undefined ? { trackId: list[i].id, pos }
    : b.progress && i === at ? { trackId: b.progress.track_id, pos: b.progress.position_sec } : undefined
  onPlay(list, i, { book: { id: b.id, speed, cover: b.cover_v }, resume })
  return true
}

// Danh sách sách gọn cho Thư viện (sách của tôi) và Lịch sử (sách đã nghe, mới nhất trước).
export function BookList({ mode, onOpen, onPlay }: { mode: 'mine' | 'heard'; onOpen: (id: number) => void; onPlay: Props['onPlay'] }) {
  const { toast } = useUi()
  const [books, setBooks] = useState<BookSummary[] | null>(null)

  useEffect(() => {
    const get = mode === 'mine' ? api.books() : Promise.all([api.books(), api.sharedBooks()]).then(([a, b]) => heardFirst([...a, ...b]))
    get.then(setBooks).catch((e) => { setBooks([]); toast(errorText(e)) })
  }, [mode, toast])

  const tap = async (id: number) => {
    if (mode === 'mine') return onOpen(id)
    try {
      if (!startBook(await api.book(id), onPlay)) toast('Sách này chưa có chương nghe được.')
    } catch (e) { toast(errorText(e)) }
  }

  const title = mode === 'mine' ? 'Sách của tôi' : 'Sách đã nghe'
  return (
    <section className="paper view">
      <h2>{title}</h2>
      {!books ? <Skeleton rows={3} /> : books.length === 0 ? (
        <Empty title={mode === 'mine' ? 'Bạn chưa có sách' : 'Chưa nghe sách nào'} text="Vào Thư phòng bằng ngôi nhà ở góc trên." />
      ) : (
        <ul className="tracks">
          {books.map((b) => (
            <li key={b.id}>
              <button className="row" onClick={() => void tap(b.id)}>
                <BookCover name={b.name} size="small" image={b.cover_v ? bookCoverUrl(b.id, b.cover_v) : undefined} />
                <span className="meta">
                  <span className="name"><span className="clamp">{b.name}</span></span>
                  <span className="muted">
                    {mode === 'heard' && b.progress ? `Chương ${b.progress.chapter} / ${b.count}` : `${b.count} chương`}
                    {mode === 'mine' && b.visibility === 'members' ? ' · công khai' : ''}
                    {b.owner_name && mode === 'heard' ? ` · ${b.owner_name}` : ''}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

const heardFirst = (books: BookSummary[]) =>
  books.filter((b) => b.progress).sort((a, b) => b.progress!.heard_at.localeCompare(a.progress!.heard_at))

export function Study({ onPlay, initialId = null }: Props & { initialId?: number | null }) {
  const { prompt, confirm, toast } = useUi()
  const [genres, setGenres] = useState<Genre[]>([])
  const [books, setBooks] = useState<BookSummary[]>([])
  const [shared, setShared] = useState<BookSummary[]>([])
  const [loaded, setLoaded] = useState(false)
  const [tab, setTab] = useState<'mine' | 'public'>('mine')
  const [filter, setFilter] = useState<Filter>('all')
  const [openId, setOpenId] = useState<number | null>(initialId)
  const [creating, setCreating] = useState(false)

  const load = useCallback(async () => {
    try {
      const [g, b, s] = await Promise.all([api.genres(), api.books(), api.sharedBooks()])
      setGenres(g)
      setBooks(b)
      setShared(s)
    } catch (e) {
      toast(errorText(e))
    } finally {
      setLoaded(true)
    }
  }, [toast])
  useEffect(() => { void load() }, [load])

  if (openId !== null) {
    return <BookView id={openId} genres={genres} onBack={() => { setOpenId(null); void load() }} onPlay={onPlay} />
  }

  const mine = books.filter((b) => filter === 'all' || (filter === 'none' ? b.genre_id === null : b.genre_id === filter))
  const open = [...books.filter((b) => b.visibility === 'members'), ...shared]
  const shown = tab === 'mine' ? mine : open
  const current = typeof filter === 'number' ? genres.find((g) => g.id === filter) ?? null : null
  // Sách nghe gần nhất, để một chạm là nghe tiếp.
  const last = heardFirst([...books, ...shared])[0]

  const resumeLast = async () => {
    if (!last) return
    try {
      if (!startBook(await api.book(last.id), onPlay)) toast('Sách này chưa có chương nghe được.')
    } catch (e) { toast(errorText(e)) }
  }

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
    const ok = await confirm({ title: `Xóa thể loại "${current.name}"?`, body: 'Sách không bị xóa, chỉ chuyển sang "Chưa phân loại".', ok: 'Xóa', danger: true })
    if (!ok) return
    try { await api.deleteGenre(current.id); setFilter('all'); await load() } catch (e) { toast(errorText(e)) }
  }

  return (
    <section className="study" aria-label="Thư phòng">
      <StudyScene />

      {last?.progress && (
        <button className="resume-card" onClick={resumeLast}>
          <BookCover name={last.name} size="small" image={last.cover_v ? bookCoverUrl(last.id, last.cover_v) : undefined} />
          <span className="meta">
            <span className="resume-label">Nghe tiếp</span>
            <span className="name clamp">{last.name}</span>
            <span className="muted">Chương {last.progress.chapter} / {last.count}</span>
          </span>
          <span className="resume-go"><Icon.Play /></span>
        </button>
      )}

      <div className="paper view">
        <div className="seg" role="group" aria-label="Giá sách">
          <button aria-pressed={tab === 'mine'} className={tab === 'mine' ? 'on' : ''} onClick={() => setTab('mine')}>Sách của tôi ({books.length})</button>
          <button aria-pressed={tab === 'public'} className={tab === 'public' ? 'on' : ''} onClick={() => setTab('public')}>Công khai ({open.length})</button>
        </div>

        {tab === 'mine' && (
          <>
            <div className="chips" role="group" aria-label="Lọc theo thể loại">
              <button aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>Tất cả</button>
              {genres.map((g) => (
                <button key={g.id} aria-pressed={filter === g.id} onClick={() => setFilter(g.id)}>{g.name} · {g.count}</button>
              ))}
              {genres.length > 0 && <button aria-pressed={filter === 'none'} onClick={() => setFilter('none')}>Chưa phân loại</button>}
              <button className="chip-add" onClick={addGenre}>+ Thể loại</button>
            </div>
            {current && (
              <div className="study-tools">
                <button className="link" onClick={renameGenre}>Đổi tên thể loại</button>
                <button className="link danger" onClick={removeGenre}>Xóa thể loại</button>
              </div>
            )}
          </>
        )}

        {!loaded ? <Skeleton /> : shown.length === 0 && tab === 'public' ? (
          <Empty title="Chưa có sách công khai" text="Tạo một sách và chọn Công khai để mọi người cùng nghe." action="Đăng sách" onAction={() => setCreating(true)} />
        ) : (
          <ul className="shelf">
            {shown.map((b) => (
              <li key={b.id}>
                <button className="book" onClick={() => setOpenId(b.id)} aria-label={`Mở sách ${b.name}, ${b.count} chương`}>
                  <BookCover name={b.name} image={b.cover_v ? bookCoverUrl(b.id, b.cover_v) : undefined} />
                  {b.progress && b.count > 0 && <span className="book-bar" aria-hidden="true"><span style={{ transform: `scaleX(${Math.min(1, b.progress.chapter / b.count)})` }} /></span>}
                  <span className="book-name clamp">{b.name}</span>
                  <span className="muted clamp">
                    {tab === 'public' ? `${b.owner_name ?? 'Của tôi'} · ` : ''}{b.count} chương{tab === 'mine' && b.visibility === 'members' ? ' · công khai' : ''}
                  </span>
                </button>
              </li>
            ))}
            <li>
              <button className="book add" onClick={() => setCreating(true)}>
                <span className="book-cover blank" aria-hidden="true"><Icon.Plus /></span>
                <span className="book-name">{tab === 'public' ? 'Đăng sách' : 'Sách mới'}</span>
              </button>
            </li>
          </ul>
        )}
      </div>

      {creating && (
        <NewBook
          genres={genres}
          genreId={typeof filter === 'number' ? filter : null}
          visibility={tab === 'public' ? 'members' : 'private'}
          onClose={() => setCreating(false)}
          onDone={(id) => { setCreating(false); setOpenId(id) }}
        />
      )}
    </section>
  )
}

function VisibilityPick({ value, onChange }: { value: Visibility; onChange: (v: Visibility) => void }) {
  return (
    <fieldset>
      <legend>Ai nghe được?</legend>
      <label className="inline"><input type="radio" name="book-vis" checked={value === 'private'} onChange={() => onChange('private')} /> Riêng tư: chỉ mình tôi</label>
      <label className="inline"><input type="radio" name="book-vis" checked={value === 'members'} onChange={() => onChange('members')} /> Công khai: mọi thành viên</label>
    </fieldset>
  )
}

// Ô dán link YouTube: link đúng thì lấy ảnh bìa của video rồi giao cho onCover (null khi link đổi).
function YoutubeCover(p: { label: string; onCover: (file: File | null) => void; onBusy?: (busy: boolean) => void }) {
  const [link, setLink] = useState('')
  const [error, setError] = useState('')
  const wanted = useRef<string | null>(null) // mã video đang chờ ảnh, để ảnh về trễ không đè link mới

  const pick = async (value: string) => {
    setLink(value)
    setError('')
    const id = youtubeId(value)
    if (id === wanted.current) return
    wanted.current = id
    p.onCover(null)
    p.onBusy?.(!!id)
    if (!id) return
    try {
      const file = await youtubeCover(id)
      if (wanted.current === id) p.onCover(file)
    } catch (e) {
      if (wanted.current !== id) return
      wanted.current = null
      setError(errorText(e))
    }
    if (wanted.current === id || wanted.current === null) p.onBusy?.(false)
  }

  return (
    <>
      <label>
        {p.label}
        <input type="url" inputMode="url" value={link} onChange={(e) => void pick(e.target.value)} onBlur={() => { if (link.trim() && !youtubeId(link)) setError('Link YouTube chưa đúng.') }} placeholder="https://youtu.be/..." />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
    </>
  )
}

function NewBook(p: { genres: Genre[]; genreId: number | null; visibility: Visibility; onClose: () => void; onDone: (id: number) => void }) {
  const { toast } = useUi()
  const [name, setName] = useState('')
  const [genreId, setGenreId] = useState(p.genreId)
  const [visibility, setVisibility] = useState(p.visibility)
  const [busy, setBusy] = useState(false)
  const [cover, setCover] = useState<File | null>(null)
  const [preview, setPreview] = useState('')
  const [fetching, setFetching] = useState(false)

  // FileReader (data:) thay vì blob: vì CSP của server chỉ cho phép data: với ảnh.
  useEffect(() => {
    if (!cover) return setPreview('')
    const r = new FileReader()
    r.onload = () => setPreview(String(r.result))
    r.readAsDataURL(cover)
    return () => r.abort()
  }, [cover])

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim() || busy || fetching) return
    setBusy(true)
    try {
      const { id } = await api.createBook({ name: name.trim(), genre_id: genreId, visibility })
      // Sách đã tạo xong: hình lỗi thì chỉ báo, không bắt tạo lại.
      if (cover) await api.setBookCover(id, cover).catch((err) => toast(errorText(err)))
      p.onDone(id)
    } catch (err) {
      toast(errorText(err))
      setBusy(false)
    }
  }

  return (
    <Sheet open onClose={p.onClose} title="Sách mới">
      <form className="sheet-body" onSubmit={submit}>
        <h3 className="sheet-title">Sách mới</h3>
        <label>Tên sách<input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder="ví dụ: Tam Quốc" autoFocus /></label>
        {p.genres.length > 0 && (
          <label>
            Thể loại
            <select value={genreId ?? ''} onChange={(e) => setGenreId(e.target.value ? Number(e.target.value) : null)}>
              <option value="">Chưa phân loại</option>
              {p.genres.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          </label>
        )}
        <VisibilityPick value={visibility} onChange={setVisibility} />
        <YoutubeCover label="Dán link YouTube để lấy ảnh bìa của video (không bắt buộc)" onCover={setCover} onBusy={setFetching} />
        {preview && <img className="cover-prev" src={preview} width={96} height={96} alt="Xem trước hình bìa" />}
        <button className="btn primary" disabled={busy || fetching || !name.trim()}>Tạo sách và thêm chương</button>
      </form>
    </Sheet>
  )
}

function BookView({ id, genres, onBack, onPlay }: { id: number; genres: Genre[]; onBack: () => void; onPlay: Props['onPlay'] }) {
  const { confirm, prompt, toast } = useUi()
  const [detail, setDetail] = useState<BookDetail | null>(null)
  const [square, setSquare] = useState(false) // bìa lưu từ trước còn vuông, đã bị cắt
  const [failed, setFailed] = useState(false)

  const load = useCallback(async () => {
    try { setDetail(await api.book(id)) } catch (e) { setFailed(true); toast(errorText(e)) }
  }, [id, toast])
  useEffect(() => { void load() }, [load])

  const [marks, setMarks] = useState<Mark[]>([])
  const [marksFailed, setMarksFailed] = useState(false)
  // Lỗi tải thì giữ danh sách cũ và báo, không coi như chưa có đoạn nào.
  const loadMarks = useCallback(() => {
    api.marks(id).then((m) => { setMarks(m); setMarksFailed(false) }).catch(() => setMarksFailed(true))
  }, [id])
  useEffect(() => {
    loadMarks()
    window.addEventListener('ncp:marks', loadMarks) // vừa bấm Đánh dấu trong trình phát
    return () => window.removeEventListener('ncp:marks', loadMarks)
  }, [loadMarks])

  const back = <button className="link back" onClick={onBack}>← Giá sách</button>
  if (!detail) return <section className="paper view study">{back}{failed ? <p>Không mở được sách này.</p> : <Skeleton />}</section>

  const mine = detail.mine
  const resumeAt = detail.items.findIndex((it) => it.id === detail.progress?.track_id)
  // Tiến độ cả sách theo thời lượng: các chương trước chương đang nghe cộng phút đã nghe. Chương chưa rõ thời lượng tính là 0.
  const totalSec = detail.items.reduce((s, it) => s + (it.duration_sec ?? 0), 0)
  const doneSec = Math.min(totalSec, detail.items.slice(0, Math.max(0, resumeAt)).reduce((s, it) => s + (it.duration_sec ?? 0), 0) + (resumeAt >= 0 ? detail.progress!.position_sec : 0))
  const unknownLen = detail.items.some((it) => it.available && it.duration_sec === null)
  const playable = detail.items.filter((it) => it.available && it.track)
  const run = async (fn: () => Promise<unknown>, ok?: string) => {
    try {
      await fn()
      if (ok) toast(ok)
      await load()
    } catch (e) { toast(errorText(e)) }
  }
  // Mở lại danh sách mới nhất trước khi phát, để vị trí nghe dở không bị cũ.
  // fromStart: "Từ đầu" thì bỏ qua vị trí nghe dở, kể cả khi chương đầu là chương đang dở.
  const play = async (itemId?: number, fromStart = false) => {
    try {
      const fresh = await api.book(id)
      const list = fresh.items.filter((it) => it.available && it.track)
      startBook(fresh, onPlay, itemId === undefined ? undefined : Math.max(0, list.findIndex((it) => it.id === itemId)), fromStart ? 0 : undefined)
      // Tô ngay chương vừa chọn, không đợi lần lưu vị trí đầu tiên.
      const picked = itemId !== undefined && itemId !== fresh.progress?.track_id
      setDetail(picked ? { ...fresh, progress: { track_id: itemId, position_sec: 0, speed: fresh.progress?.speed ?? 1, updated_at: '' } } : fresh)
    } catch (e) { toast(errorText(e)) }
  }

  const rename = async () => {
    const name = await prompt({ title: 'Đổi tên sách', input: { label: 'Tên sách', value: detail.name }, ok: 'Lưu' })
    if (name?.trim()) await run(() => api.renamePlaylist(id, name.trim()))
  }
  const toggleVisibility = async () => {
    const next: Visibility = detail.visibility === 'members' ? 'private' : 'members'
    const ok = await confirm({
      title: next === 'members' ? 'Công khai sách này?' : 'Chuyển sách về riêng tư?',
      body: next === 'members' ? 'Mọi thành viên sẽ thấy sách và nghe được các chương.' : 'Chỉ bạn còn thấy sách và các chương.',
      ok: next === 'members' ? 'Công khai' : 'Riêng tư',
    })
    if (ok) await run(() => api.setBookVisibility(id, next), next === 'members' ? 'Sách đã công khai.' : 'Sách đã về riêng tư.')
  }
  const removeBook = async () => {
    const ok = await confirm({ title: `Xóa sách "${detail.name}"?`, body: 'Xóa cả file các chương. Không khôi phục được.', ok: 'Xóa sách', danger: true })
    if (!ok) return
    try { await api.deleteBook(id); toast('Đã xóa sách.'); onBack() } catch (e) { toast(errorText(e)) }
  }
  // Theo thứ tự chương rồi theo phút; đoạn của chương đã gỡ khỏi sách thì không hiện.
  const slot = new Map(detail.items.map((it, i) => [it.id, i]))
  const marked = marks
    .map((m) => ({ ...m, n: slot.get(m.track_id) ?? -1 }))
    .filter((m) => m.n >= 0)
    .sort((a, b) => a.n - b.n || a.position_sec - b.position_sec)
  const playMark = async (m: Mark) => {
    try {
      const fresh = await api.book(id)
      const i = fresh.items.filter((it) => it.available && it.track).findIndex((it) => it.id === m.track_id)
      if (i < 0) return toast('Chương này không còn nghe được.')
      startBook(fresh, onPlay, i, m.position_sec)
    } catch (e) { toast(errorText(e)) }
  }
  const editMark = async (m: Mark) => {
    const note = await prompt({ title: 'Ghi chú cho đoạn này', input: { label: 'Ghi chú', value: m.note }, ok: 'Lưu' })
    if (note !== null) { await api.noteMark(id, m.id, note).then(loadMarks).catch((e) => toast(errorText(e))) }
  }
  const removeMark = async (m: Mark) => {
    const ok = await confirm({ title: 'Xóa đoạn đã đánh dấu?', body: `Phút ${fmt(m.position_sec)}. Chương vẫn còn nguyên.`, ok: 'Xóa', danger: true })
    if (ok) await api.removeMark(id, m.id).then(loadMarks).catch((e) => toast(errorText(e)))
  }
  const renameChapter = async (trackId: number, title: string) => {
    const next = await prompt({ title: 'Đổi tên chương', input: { label: 'Tên chương', value: title }, ok: 'Lưu' })
    if (next?.trim()) await run(() => api.patch(trackId, { title: next.trim() }))
  }
  const removeChapter = async (itemId: number, available: boolean) => {
    const ok = await confirm({ title: 'Xóa chương này?', body: 'Xóa cả file âm thanh. Không khôi phục được.', ok: 'Xóa chương', danger: true })
    if (!ok) return
    await run(async () => {
      await dropChapter(api, id, itemId)
      if (available) await api.remove(itemId)
    }, 'Đã xóa chương.')
  }

  return (
    <section className="paper view study book-view" aria-label={detail.name}>
      {back}
      <div className="book-head">
        <BookCover name={detail.name} size="big" image={detail.cover_v ? bookCoverUrl(detail.id, detail.cover_v) : undefined} onSquare={setSquare} />
        <div className="meta">
          <h2>{detail.name}</h2>
          <p className="muted">{mine ? 'Sách của tôi' : `Người đăng: ${detail.owner_name}`} · {detail.items.length} chương</p>
          {resumeAt >= 0 && (
            <>
              <span className="book-bar" aria-hidden="true"><span style={{ transform: `scaleX(${(resumeAt + 1) / detail.items.length})` }} /></span>
              <p className="muted">Đang ở chương {resumeAt + 1}, phút {fmt(detail.progress!.position_sec)}</p>
            </>
          )}
          {totalSec > 0 && (
            <>
              <span className="book-bar" role="progressbar" aria-label="Tiến độ cả sách" aria-valuemin={0} aria-valuemax={totalSec} aria-valuenow={doneSec}>
                <span style={{ transform: `scaleX(${doneSec / totalSec})` }} />
              </span>
              <p className="muted">Đã nghe {fmt(doneSec)} / {fmt(totalSec)}{unknownLen ? ' (còn chương chưa rõ thời lượng)' : ''}</p>
            </>
          )}
        </div>
      </div>

      {playable.length > 0 && (
        <div className="btn-row">
          <button className="btn primary grow" onClick={() => play()}><Icon.Play /> {resumeAt >= 0 ? 'Nghe tiếp' : 'Nghe từ đầu'}</button>
          {resumeAt >= 0 && <button className="btn" onClick={() => play(playable[0].id, true)}>Từ đầu</button>}
        </div>
      )}

      {mine && (
        <div className="study-tools">
          <button className="switch" role="switch" aria-checked={detail.visibility === 'members'} onClick={toggleVisibility}>
            <span aria-hidden="true" /> Công khai
          </button>
          <button className="link" onClick={rename}>Đổi tên</button>
          {genres.length > 0 && (
            <select aria-label="Thể loại của sách" value={detail.genre_id ?? ''} onChange={(e) => void run(() => api.moveBook(id, e.target.value ? Number(e.target.value) : null), 'Đã chuyển thể loại.')}>
              <option value="">Chưa phân loại</option>
              {genres.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
            </select>
          )}
          <button className="link danger" onClick={removeBook}>Xóa sách</button>
        </div>
      )}
      {/* bìa đã chọn lúc tạo sách thì không hỏi lại; chỉ còn cho sách chưa có bìa hoặc bìa cũ bị cắt vuông */}
      {mine && (!detail.cover_v || square) && (
        <div className="book-link">
          <YoutubeCover key={id} label="Dán link YouTube để lấy ảnh bìa của video" onCover={(file) => { if (file) void run(() => api.setBookCover(id, file), 'Đã đổi bìa sách.') }} />
        </div>
      )}

      {detail.items.length > 0 && (
        <ol className="chapters">
          {detail.items.map((it, n) => (
            <li key={it.id} className="chapter" data-on={n === resumeAt ? '1' : undefined}>
              <button className="chapter-play" disabled={!it.available} onClick={() => play(it.id)}>
                <span className="num">{n + 1}</span>
                <span className="clamp">{it.track?.title ?? 'Không còn khả dụng'}</span>
                {n < resumeAt && <span className="stamp" role="img" aria-label="Đã nghe">đã nghe</span>}
              </button>
              {mine && it.track && <button className="link" onClick={() => renameChapter(it.id, it.track!.title)} aria-label={`Đổi tên chương ${n + 1}`}>Sửa</button>}
              {mine && <button className="ic" onClick={() => removeChapter(it.id, it.available)} aria-label={`Xóa chương ${n + 1}`}><Icon.Close /></button>}
            </li>
          ))}
        </ol>
      )}

      {marksFailed && (
        <p className="muted">Chưa tải được đoạn đã đánh dấu. <button className="link" onClick={loadMarks}>Thử lại</button></p>
      )}
      {marked.length > 0 && (
        <>
          <h3 className="marks-title">Đoạn đã đánh dấu</h3>
          <ul className="chapters">
            {marked.map((m) => (
              <li key={m.id} className="chapter">
                <button className="chapter-play" onClick={() => void playMark(m)}>
                  <span className="num">{m.n + 1}</span>
                  <span className="clamp">{m.note || detail.items[m.n].track?.title}</span>
                  <span className="muted mark-time">{fmt(m.position_sec)}</span>
                </button>
                <button className="link" onClick={() => void editMark(m)} aria-label={`Ghi chú đoạn ${fmt(m.position_sec)} chương ${m.n + 1}`}>Ghi chú</button>
                <button className="ic" onClick={() => void removeMark(m)} aria-label={`Xóa đoạn ${fmt(m.position_sec)} chương ${m.n + 1}`}><Icon.Close /></button>
              </li>
            ))}
          </ul>
        </>
      )}

      {mine ? (
        <ChapterUpload book={detail} onAdded={load} />
      ) : detail.items.length === 0 && <Empty title="Sách chưa có chương" text="Người đăng chưa thêm chương nào." />}
    </section>
  )
}

// Chọn nhiều file một lần: xếp theo số trong tên file, tải lần lượt, xong chương nào lưu chương đó.
function ChapterUpload({ book, onAdded }: { book: BookDetail; onAdded: () => Promise<void> }) {
  const { toast } = useUi()
  const [files, setFiles] = useState<File[]>([])
  const [rights, setRights] = useState(false)
  const [state, setState] = useState<{ n: number; total: number; pct: number } | null>(null)
  const input = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const send = useRef<HTMLButtonElement>(null)
  // Danh sách và nút tải nằm dưới ô thả, dễ khuất sau thanh phát: cuộn tới cho thấy.
  useEffect(() => { if (files.length) send.current?.scrollIntoView({ block: 'center' }) }, [files])

  const pick = (list: File[]) => {
    const ok = list.filter((f) => AUDIO_EXT.test(f.name))
    const skipped = list.length - ok.length
    const note = skipped ? ` Bỏ qua ${skipped} file: chỉ nhận mp3, m4a, m4b.` : ''
    if (list.length) toast(ok.length ? `Đã nhận ${ok.length} file.${note}` : note.trim())
    setFiles(ok.sort((a, b) => a.name.localeCompare(b.name, 'vi', { numeric: true })))
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (!files.length || !rights || state) return
    let done = 0
    let unsynced = 0
    try {
      for (const file of files) {
        setState({ n: done + 1, total: files.length, pct: 0 })
        // Đọc lại sách mỗi chương: trong lúc tải có thể đã đổi công khai/riêng tư.
        const before = await api.book(book.id)
        const f = new FormData()
        f.set('title', file.name.replace(AUDIO_EXT, '').slice(0, 120).trim() || `Chương ${before.items.length + 1}`)
        f.set('visibility', before.visibility)
        f.set('kind', 'audio')
        f.set('rights', '1')
        f.set('audio', file)
        const up = await uploadTrack(f, (pct) => setState({ n: done + 1, total: files.length, pct })).promise
        if (!(await attachChapter(api, book.id, up.id, before.visibility))) unsynced++
        done++
      }
      toast(unsynced ? `Đã thêm ${done} chương, nhưng ${unsynced} chương chưa đổi được công khai/riêng tư. Hãy bật rồi tắt lại nút Công khai.` : `Đã thêm ${done} chương.`)
      setFiles([])
      setRights(false)
    } catch (err) {
      toast(`${errorText(err)} Đã thêm ${done}/${files.length} chương.`)
      setFiles(files.slice(done)) // còn lại để bấm tải tiếp
    } finally {
      setState(null)
      if (input.current) input.current.value = ''
      await onAdded()
    }
  }

  return (
    <form className="chapter-add" onSubmit={submit}>
      <label
        className={over ? 'drop over' : 'drop'}
        onDragOver={(e) => { e.preventDefault(); setOver(true) }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); if (!state) pick([...e.dataTransfer.files]) }}
      >
        <Icon.Plus />
        <span aria-live="polite">{files.length ? `✓ Đã chọn ${files.length} file, chưa tải lên` : 'Thêm chương: kéo thả hoặc chọn file'}</span>
        <span className="muted">{files.length ? 'Tick ô bên dưới rồi bấm Tải. Thả file khác để chọn lại.' : 'mp3, m4a, m4b. Tên file thành tên chương, xếp theo số.'}</span>
        <input ref={input} type="file" multiple accept=".mp3,.m4a,.m4b,audio/mpeg,audio/mp4" disabled={!!state} onChange={(e) => pick([...(e.target.files ?? [])])} />
      </label>
      {files.length > 0 && (
        <>
          <ol className="pending">{files.map((f) => <li key={f.name} className="clamp">{f.name.replace(AUDIO_EXT, '')}</li>)}</ol>
          <label className="inline"><input type="checkbox" checked={rights} onChange={(e) => setRights(e.target.checked)} /> Tôi có quyền đăng các file này</label>
          <button ref={send} className="btn primary" disabled={!rights || !!state}>
            {state ? `Đang tải ${state.n}/${state.total} · ${Math.round(state.pct * 100)}%` : `Tải ${files.length} chương`}
          </button>
          {state && <p className="muted">Giữ trang này mở đến khi tải xong.</p>}
        </>
      )}
    </form>
  )
}
