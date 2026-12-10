import { inAppBrowser } from './format'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { api, avatarUrl, errorText, type Track, type User } from './api'
// Hai phần ít dùng: tải khi cần, không nằm trong gói tải lần đầu.
const Admin = lazy(() => import('./Admin').then((m) => ({ default: m.Admin })))
const ChangePassword = lazy(() => import('./ChangePassword').then((m) => ({ default: m.ChangePassword })))
import { Bgm } from './Bgm'
import { setBgmOff, useBgmOff } from './bgmPref'
import { AuthForm } from './AuthForm'
import { Avatar } from './Avatar'
import { Background } from './Background'
import { Logo } from './Brand'
import { Sheet, useUi } from './Dialogs'
import { History } from './History'
import { Icon } from './Icons'
import { Playlists } from './Playlists'
import { BookList, Study, type PlayOpts } from './Study'
import { HouseMark } from './StudyScene'
import { PageScene } from './Scenes'
import { QueueCtx } from './QueueCtx'
import { Player } from './Player'
import { clearUpNext, emptyQueue, goBack, insertMany, insertNext, jumpTo, effectiveRepeat, nextIndex, nextRepeat, promote, prune, removeAt, reorderManual, startQueue, takeUpNext, type QueueState, type Repeat } from './queue'
import { Empty, TrackList } from './TrackList'
import { UploadForm } from './UploadForm'

type Tab = 'explore' | 'library' | 'history' | 'upload' | 'study' | 'admin' // study mở bằng ngôi nhà góc trên, không nằm ở thanh dưới
type Sub = 'tracks' | 'playlists'
type Kind = 'music' | 'books'

const TABS: [Tab, string][] = [['explore', 'Khám phá'], ['library', 'Thư viện'], ['history', 'Lịch sử'], ['upload', 'Đăng bài']]
const TAB_ICON: Record<string, () => ReactNode> = { explore: () => <Icon.Explore />, library: () => <Icon.Library />, history: () => <Icon.History />, upload: () => <Icon.Upload /> }
const TITLES: Record<Tab, string> = { explore: 'Khám phá', library: 'Thư viện', history: 'Lịch sử', upload: 'Đăng bài', study: 'Thư phòng', admin: 'Quản trị' }

export function App() {
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(false)
  const [tracks, setTracks] = useState<Track[]>([])
  const [loaded, setLoaded] = useState(false)
  const [q, setQ] = useState('')
  const [tab, setTab] = useState<Tab>('explore')
  const [sub, setSub] = useState<Sub>('tracks')
  const [libKind, setLibKind] = useState<Kind>('music')
  const [hisKind, setHisKind] = useState<Kind>('music')
  const [bookToOpen, setBookToOpen] = useState<number | null>(null)
  const [qs, setQs] = useState<QueueState<Track>>(emptyQueue)
  const { list: queue, index, upNext } = qs
  const [shuffle, setShuffle] = useState(false)
  const [repeat, setRepeat] = useState<Repeat>('off')
  const [hold, setHold] = useState(false) // hàng đợi vừa khôi phục sau khi tải lại: chưa tự phát
  // Sách đang nghe và id các chương của nó: bài nhạc chen vào hàng đợi vẫn phát như nhạc.
  const [book, setBook] = useState<{ id: number; speed: number; cover?: number; ids: number[] } | null>(null)
  const [resume, setResume] = useState<{ trackId: number; pos: number } | null>(null) // vị trí cần tua tới khi mở sách
  const [hydrated, setHydrated] = useState(false)
  const [account, setAccount] = useState(false)
  const [changingPassword, setChangingPassword] = useState(false)
  const [settings, setSettings] = useState(false)
  const [bgmOff] = useBgmOff()
  // Cài app: Chrome, Edge, Android gửi beforeinstallprompt để bật nút; iPhone không có sự kiện này nên chỉ hiện hướng dẫn.
  type InstallEvt = Event & { prompt: () => Promise<void> }
  const [installEvt, setInstallEvt] = useState<InstallEvt | null>(null)
  useEffect(() => {
    const onPrompt = (e: Event) => { e.preventDefault(); setInstallEvt(e as InstallEvt) }
    const onInstalled = () => setInstallEvt(null)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])
  const iosHint = /iPhone|iPad|iPod/.test(navigator.userAgent) && !window.matchMedia('(display-mode: standalone)').matches
  const [avatarV, setAvatarV] = useState(0)
  const { toast } = useUi()
  const seq = useRef(0)
  const beforeStudy = useRef<Tab>('explore') // trang để quay về khi đóng Thư phòng

  useEffect(() => {
    api.me().then(setUser).catch(() => setUser(null)).finally(() => setReady(true))
  }, [])

  // Chỉ nhận kết quả của lần gọi mới nhất, để gõ nhanh không bị kết quả cũ ghi đè.
  const reload = useCallback(async (query = q) => {
    const n = ++seq.current
    try {
      const r = await api.tracks(query.trim())
      if (n === seq.current) {
        setTracks(r)
        setLoaded(true)
      }
    } catch (e) {
      toast(errorText(e))
    }
  }, [q, toast])

  useEffect(() => {
    if (!user) return
    const t = setTimeout(() => void reload(q), q ? 250 : 0)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, q])

  useEffect(() => {
    document.title = (user ? TITLES[tab] + ' · ' : '') + 'Bạch Câu Hiên'
  }, [tab, user])

  const logout = async () => {
    await api.logout().catch(() => {})
    if (user) localStorage.removeItem(`ncp.queue.${user.id}`)
    setAccount(false)
    setUser(null)
    setTracks([])
    setLoaded(false)
    setQs(emptyQueue())
    setBook(null)
    setHydrated(false)
    setTab('explore')
    setQ('')
  }

  const play = (list: Track[], i: number, shuffleOn?: boolean, opts?: PlayOpts) => {
    setHold(!!opts?.hold)
    if (shuffleOn !== undefined) setShuffle(shuffleOn)
    setBook(opts?.book ? { ...opts.book, ids: list.map((t) => t.id) } : null)
    setResume(opts?.resume ?? null)
    setQs(startQueue(list, i))
  }

  const playingId = queue[index]?.id
  const bookIds = useMemo(() => new Set(book?.ids), [book])
  const activeBook = book && playingId !== undefined && bookIds.has(playingId) ? book : null
  const effRepeat = effectiveRepeat(repeat, !!activeBook)
  // Lưu vị trí sách: lỗi mạng thì báo một lần cho mỗi đợt lỗi, lần lưu sau sẽ ghi đè.
  const progressWarned = useRef(false)
  const saveProgress = (trackId: number, pos: number) => {
    if (!activeBook) return
    api.saveBookProgress(activeBook.id, { track_id: trackId, position_sec: pos, speed: activeBook.speed })
      .then(() => { progressWarned.current = false })
      .catch(() => {
        if (progressWarned.current) return
        progressWarned.current = true
        toast('Chưa lưu được vị trí nghe. Sẽ thử lại ở lần lưu tiếp theo.')
      })
  }
  const setSpeed = (s: number) => setBook((b) => (b ? { ...b, speed: s } : b))

  // Bỏ khỏi hàng đợi mọi bài không còn xem được (đã xóa, đã chuyển riêng tư); bài đang phát mất thì dừng hẳn.
  const refreshAvailable = async (known?: Track[], chapters: number[] = book?.ids ?? []) => {
    try {
      // Danh sách nhạc không chứa chương sách, nên phải giữ riêng các chương đang nghe.
      const ids = new Set([...(known ?? (await api.tracks(''))).map((t) => t.id), ...chapters])
      setQs((s) => {
        const cur = s.list[s.index]
        if (cur && !ids.has(cur.id)) return emptyQueue()
        return prune(s, (t) => ids.has(t.id))
      })
    } catch { /* mất mạng: giữ nguyên, bài hỏng sẽ tự bị bỏ qua khi phát */ }
  }

  // Khôi phục hàng đợi đã lưu cho tài khoản này (một lần sau khi đăng nhập); không tự phát.
  useEffect(() => {
    if (!user || hydrated) return
    try {
      const d = JSON.parse(localStorage.getItem(`ncp.queue.${user.id}`) ?? 'null')
      if (d && Array.isArray(d.list) && d.list[d.index]) {
        const saved = d.book && Array.isArray(d.book.ids) ? d.book : null
        const restore = () => {
          setQs({ list: d.list, index: d.index, upNext: Number(d.upNext) || 0, trail: Array.isArray(d.trail) ? d.trail : [] })
          void refreshAvailable(undefined, saved?.ids ?? [])
        }
        setShuffle(!!d.shuffle)
        setRepeat(d.repeat === 'all' || d.repeat === 'one' ? d.repeat : 'off')
        setHold(true)
        if (!saved) restore()
        else {
          // Đang nghe sách: lấy lại vị trí trên máy chủ trước khi nạp chương, để nghe tiếp đúng chỗ.
          setBook(saved)
          api.book(saved.id)
            .then((b) => {
              setBook((cur) => (cur?.id === b.id ? { ...cur, cover: b.cover_v } : cur))
              if (b.progress) setResume({ trackId: b.progress.track_id, pos: b.progress.position_sec })
            })
            .catch(() => {})
            .finally(restore)
        }
      }
    } catch { /* dữ liệu hỏng: bỏ qua */ }
    setHydrated(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user])

  useEffect(() => {
    if (!user || !hydrated) return
    const key = `ncp.queue.${user.id}`
    try {
      if (qs.list.length === 0) localStorage.removeItem(key)
      else localStorage.setItem(key, JSON.stringify({ ...qs, shuffle, repeat, book }))
    } catch { /* hết chỗ lưu: bỏ qua */ }
  }, [qs, shuffle, repeat, book, user, hydrated])

  // Mọi thao tác sửa hàng đợi đều cho phép hoàn tác trong vài giây.
  const edit = (next: QueueState<Track>, msg: string) => {
    const before = qs
    if (!before.list[before.index]) setHold(false)
    setQs(next)
    toast(msg, { label: 'Hoàn tác', run: () => setQs(before) })
  }
  const addNext = (t: Track, front: boolean) =>
    edit(insertNext(qs, t, front), front ? `Phát tiếp theo: ${t.title}` : `Đã thêm vào hàng đợi: ${t.title}`)
  const addMany = (ts: Track[], front: boolean) =>
    edit(insertMany(qs, ts, front), front ? `Phát tiếp theo: ${ts.length} bài` : `Đã thêm ${ts.length} bài vào hàng đợi`)

  // Bài vừa bị xóa hoặc đổi sang riêng tư thì dọn khỏi hàng đợi; đang phát thì dừng.
  const afterChange = async () => {
    try {
      const fresh = await api.tracks(q.trim())
      setTracks(fresh)
      await refreshAvailable(q.trim() === '' ? fresh : undefined)
    } catch (e) {
      toast(errorText(e))
    }
  }

  const goNext = () => {
    setHold(false)
    const taken = takeUpNext(qs)
    if (taken) return setQs(taken)
    const n = nextIndex(queue.length, index, shuffle, effRepeat)
    if (n !== null) setQs(jumpTo(qs, n))
  }
  const goPrev = () => {
    const b = goBack(qs)
    if (b) {
      setHold(false)
      setQs(b)
    }
  }

  if (!ready) return <><Background /><div className="boot"><Logo big /></div></>
  if (!user) return (
    <>
      <Background />
      <AuthForm onDone={setUser} />
      <Bgm slot="gate" />
    </>
  )

  const current = queue[index] ?? null
  const currentId = current?.id ?? null
  const explore = tracks.filter((t) => t.visibility === 'members')
  const mine = tracks.filter((t) => t.mine)
  const tabIndex = TABS.findIndex(([k]) => k === tab)
  const searching = q.trim() !== ''
  const playBook = (list: Track[], i: number, opts: PlayOpts) => play(list, i, undefined, opts)
  const openStudy = (id: number | null) => {
    if (tab !== 'study') beforeStudy.current = tab
    setBookToOpen(id)
    setTab('study')
  }

  const searchBox = (
    <div className="search">
      <Icon.Search />
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm bài hát" aria-label="Tìm bài hát" enterKeyHint="search" />
      {q && <button className="clear" onClick={() => setQ('')} aria-label="Xóa tìm kiếm"><Icon.Close /></button>}
    </div>
  )
  const noResult = <Empty title={`Không thấy bài nào cho "${q.trim()}"`} text="Thử từ khóa khác." action="Xóa tìm kiếm" onAction={() => setQ('')} />

  return (
    <QueueCtx.Provider value={{ playNext: (t) => addNext(t, true), enqueue: (t) => addNext(t, false), playNextAll: (ts) => addMany(ts, true), enqueueAll: (ts) => addMany(ts, false) }}>
      <Background />
      <div className="app">
        <header className="top enter">
          <Logo />
          <button className="home-btn" data-on={tab === 'study' ? '1' : undefined} onClick={() => (tab === 'study' ? setTab(beforeStudy.current) : openStudy(null))} aria-label={tab === 'study' ? 'Đóng Thư phòng' : 'Mở Thư phòng'} title={tab === 'study' ? 'Đóng Thư phòng' : 'Thư phòng'}>
            <HouseMark />
          </button>
          <button className="avatar" onClick={() => setAccount(true)} aria-label={`Tài khoản của ${user.display_name}`} aria-haspopup="dialog">
            <Avatar key={avatarUrl(user.id, avatarV)} name={user.display_name} src={avatarUrl(user.id, avatarV)} className="avatar-img" />
          </button>
        </header>

        {current && inAppBrowser(navigator.userAgent) && (
          <p className="paper inapp" role="note">Trình duyệt trong Facebook, Messenger hay Zalo sẽ ngừng nhạc khi tắt màn hình. Bấm ⋯ rồi chọn "Mở bằng trình duyệt" (Chrome hoặc Safari) để nghe trong nền.</p>
        )}

        <main className="main" id="main" key={tab + sub + libKind + hisKind} tabIndex={-1}>
          {tab !== 'study' && tab !== 'admin' && <PageScene kind={tab} title={tab === 'history' ? 'Lịch sử nghe' : TITLES[tab]} />}
          {tab === 'explore' && (
            <>
              {searchBox}
              <TrackList
                title="Khám phá"
                tracks={explore}
                loaded={loaded}
                empty={searching ? noResult : <Empty title="Chưa có bài công khai" text="Hãy là người đăng bài đầu tiên." action="Đăng bài" onAction={() => setTab('upload')} />}
                currentId={currentId}
                onPlay={(i) => play(explore, i)}
                onChanged={afterChange}
              />
            </>
          )}
          {tab === 'library' && (
            <>
              <KindSeg label="Thư viện" value={libKind} onChange={setLibKind} />
              {libKind === 'books' ? (
                <BookList mode="mine" onOpen={openStudy} onPlay={playBook} />
              ) : (
              <>
              <div className="seg minor" role="group" aria-label="Nhạc trong thư viện">
                <button aria-pressed={sub === 'tracks'} className={sub === 'tracks' ? 'on' : ''} onClick={() => setSub('tracks')}>Bài của tôi</button>
                <button aria-pressed={sub === 'playlists'} className={sub === 'playlists' ? 'on' : ''} onClick={() => setSub('playlists')}>Playlist</button>
              </div>
              {sub === 'tracks' ? (
                <>
                  {searchBox}
                  <TrackList
                    title="Bài của tôi"
                    tracks={mine}
                    loaded={loaded}
                    empty={searching ? noResult : <Empty title="Bạn chưa đăng bài nào" text="Bài mới đăng mặc định ở chế độ riêng tư." action="Đăng bài đầu tiên" onAction={() => setTab('upload')} />}
                    currentId={currentId}
                    onPlay={(i) => play(mine, i)}
                    onChanged={afterChange}
                  />
                </>
              ) : (
                <Playlists currentId={currentId} onPlay={play} />
              )}
              </>
              )}
            </>
          )}
          {tab === 'study' && <Study initialId={bookToOpen} onPlay={playBook} />}
          {tab === 'history' && (
            <>
              <KindSeg label="Lịch sử" value={hisKind} onChange={setHisKind} />
              {hisKind === 'music' ? <History currentId={currentId} onPlay={play} /> : <BookList mode="heard" onOpen={openStudy} onPlay={playBook} />}
            </>
          )}
          {tab === 'upload' && (
            <UploadForm
              onDone={async () => {
                await reload('')
                setQ('')
                setSub('tracks')
                setLibKind('music')
                setTab('library')
              }}
            />
          )}
          {tab === 'admin' && user.is_admin ? <Suspense fallback={null}><Admin onClose={() => setTab('explore')} /></Suspense> : null}
        </main>

        <Player
          track={current}
          queue={queue}
          index={index}
          repeat={effRepeat}
          shuffle={shuffle}
          canPrev={qs.trail.length > 0 || index > 0}
          canNext={upNext > 0 || nextIndex(queue.length, index, shuffle, effRepeat, () => 0) !== null}
          onPrev={goPrev}
          onNext={goNext}
          upNext={upNext}
          onJump={(i) => { setHold(false); setQs(jumpTo(qs, i)) }}
          onRemove={(i) => edit(removeAt(qs, i), `Đã bỏ "${qs.list[i]?.title ?? ''}" khỏi hàng đợi.`)}
          onReorder={(from, to) => setQs(reorderManual(qs, from, to))}
          onPromote={(i) => edit(promote(qs, i), `Phát tiếp theo: ${qs.list[i]?.title ?? ''}`)}
          onClearUp={() => edit(clearUpNext(qs), 'Đã xóa các bài tự chèn.')}
          hold={hold}
          onPlayed={() => setHold(false)}
          onShuffle={() => setShuffle(!shuffle)}
          onRepeat={() => setRepeat(nextRepeat(effRepeat))}
          book={activeBook}
          resume={resume}
          onProgress={saveProgress}
          onSpeed={setSpeed}
        />

        <nav className="tabs" aria-label="Điều hướng chính" style={{ ['--i' as string]: Math.max(0, tabIndex) }} data-none={tabIndex < 0 ? '' : undefined}>
          {TABS.map(([k, label]) => (
            <button key={k} className={tab === k ? 'on' : ''} aria-current={tab === k ? 'page' : undefined} onClick={() => setTab(k)}>
              <span className="tab-ic" aria-hidden="true">{TAB_ICON[k]?.()}</span>
              <span className="tab-label">{label}</span>
            </button>
          ))}
        </nav>
      </div>

      <Sheet open={account} onClose={() => setAccount(false)} title="Tài khoản">
        <div className="sheet-body">
          <div className="account-head">
            <Avatar key={avatarUrl(user.id, avatarV)} name={user.display_name} src={avatarUrl(user.id, avatarV)} className="account-avatar" />
            <div className="account-who">
              <h3 className="sheet-title">{user.display_name}</h3>
              <p className="muted">@{user.username}{user.is_admin ? ' · Quản trị viên' : ''}</p>
            </div>
          </div>
          <label className="item link">
            Đổi ảnh đại diện
            <input type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={async (e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (!f) return
              if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) return toast('Ảnh đại diện phải là jpg, png hoặc webp.')
              try {
                await api.uploadAvatar(f)
                setAvatarV(Date.now())
                toast('Đã đổi ảnh đại diện.')
              } catch (err) {
                toast(errorText(err))
              }
            }} />
          </label>
          <button className="item link" onClick={() => { setAccount(false); setChangingPassword(true) }}>Đổi mật khẩu</button>
          {user.is_admin ? <button className="item link" onClick={() => { setAccount(false); setTab('admin') }}>Quản trị</button> : null}
          {installEvt && (
            <button className="item link" onClick={async () => { await installEvt.prompt().catch(() => {}); setInstallEvt(null) }}>Tải ứng dụng về máy</button>
          )}
          {!installEvt && iosHint && <p className="muted">Trên iPhone: bấm nút Chia sẻ, rồi chọn "Thêm vào Màn hình chính".</p>}
          <button className="item link" onClick={() => { setAccount(false); setSettings(true) }}>Cài đặt</button>
          <button className="item danger" onClick={logout}>Đăng xuất</button>
        </div>
      </Sheet>
      <Sheet open={settings} onClose={() => setSettings(false)} title="Cài đặt">
        <div className="sheet-body">
          <h3 className="sheet-title">Cài đặt</h3>
          <button className="item" role="switch" aria-checked={!bgmOff} onClick={() => setBgmOff(!bgmOff)}>
            Nhạc nền
            <span className="muted">{bgmOff ? 'Đang tắt' : 'Đang bật'}</span>
          </button>
        </div>
      </Sheet>
      {changingPassword && <Suspense fallback={null}><ChangePassword username={user.username} onClose={() => setChangingPassword(false)} /></Suspense>}
      <Bgm slot={tab === 'study' ? 'study' : 'home'} />
    </QueueCtx.Provider>
  )
}

// Thư viện và Lịch sử đều chia hai mục: nhạc và sách của Thư phòng.
function KindSeg({ label, value, onChange }: { label: string; value: 'music' | 'books'; onChange: (v: 'music' | 'books') => void }) {
  return (
    <div className="seg" role="group" aria-label={label}>
      <button aria-pressed={value === 'music'} className={value === 'music' ? 'on' : ''} onClick={() => onChange('music')}>Nhạc</button>
      <button aria-pressed={value === 'books'} className={value === 'books' ? 'on' : ''} onClick={() => onChange('books')}>Thư phòng</button>
    </div>
  )
}
