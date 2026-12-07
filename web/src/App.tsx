import { useCallback, useEffect, useRef, useState } from 'react'
import { api, avatarUrl, errorText, type Track, type User } from './api'
import { Admin } from './Admin'
import { AuthForm } from './AuthForm'
import { Avatar } from './Avatar'
import { Background } from './Background'
import { Logo } from './Brand'
import { Sheet, useUi } from './Dialogs'
import { History } from './History'
import { Icon } from './Icons'
import { Playlists } from './Playlists'
import { QueueCtx } from './QueueCtx'
import { Player } from './Player'
import { clearUpNext, emptyQueue, insertNext, jumpTo, moveManual, nextIndex, nextRepeat, prevIndex, removeAt, startQueue, takeUpNext, type QueueState, type Repeat } from './queue'
import { Empty, TrackList } from './TrackList'
import { UploadForm } from './UploadForm'

type Tab = 'explore' | 'library' | 'history' | 'upload' | 'admin'
type Sub = 'tracks' | 'playlists'

const TABS: [Tab, string][] = [['explore', 'Khám phá'], ['library', 'Thư viện'], ['history', 'Lịch sử'], ['upload', 'Đăng bài']]
const TITLES: Record<Tab, string> = { explore: 'Khám phá', library: 'Thư viện', history: 'Lịch sử', upload: 'Đăng bài', admin: 'Quản trị' }

export function App() {
  const [user, setUser] = useState<User | null>(null)
  const [ready, setReady] = useState(false)
  const [tracks, setTracks] = useState<Track[]>([])
  const [loaded, setLoaded] = useState(false)
  const [q, setQ] = useState('')
  const [tab, setTab] = useState<Tab>('explore')
  const [sub, setSub] = useState<Sub>('tracks')
  const [qs, setQs] = useState<QueueState<Track>>(emptyQueue)
  const { list: queue, index, upNext } = qs
  const [shuffle, setShuffle] = useState(false)
  const [repeat, setRepeat] = useState<Repeat>('off')
  const [account, setAccount] = useState(false)
  const [avatarV, setAvatarV] = useState(0)
  const { toast } = useUi()
  const seq = useRef(0)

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
    setAccount(false)
    setUser(null)
    setTracks([])
    setLoaded(false)
    setQs(emptyQueue())
    setTab('explore')
    setQ('')
  }

  const play = (list: Track[], i: number) => setQs(startQueue(list, i))

  const addNext = (t: Track, front: boolean) => {
    setQs(insertNext(qs, t, front))
    if (index >= 0) toast(front ? `Phát tiếp theo: ${t.title}` : 'Đã thêm vào hàng đợi.')
  }

  // Bài vừa bị xóa hoặc đổi sang riêng tư mà đang phát thì dừng và bỏ hàng đợi.
  const afterChange = async () => {
    try {
      const fresh = await api.tracks(q.trim())
      setTracks(fresh)
      const playing = queue[index]
      if (playing && !fresh.some((t) => t.id === playing.id)) {
        setQs(emptyQueue())
      }
    } catch (e) {
      toast(errorText(e))
    }
  }

  const goNext = () => {
    const taken = takeUpNext(qs)
    if (taken) return setQs(taken)
    const n = nextIndex(queue.length, index, shuffle, repeat)
    if (n !== null) setQs(jumpTo(qs, n))
  }
  const goPrev = () => {
    const n = prevIndex(index)
    if (n !== null) setQs(jumpTo(qs, n))
  }

  if (!ready) return <><Background /><div className="boot"><Logo big /></div></>
  if (!user) return <><Background /><AuthForm onDone={setUser} /></>

  const current = queue[index] ?? null
  const currentId = current?.id ?? null
  const explore = tracks.filter((t) => t.visibility === 'members')
  const mine = tracks.filter((t) => t.mine)
  const tabIndex = TABS.findIndex(([k]) => k === tab)
  const searching = q.trim() !== ''

  const searchBox = (
    <div className="search">
      <Icon.Search />
      <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm bài hát" aria-label="Tìm bài hát" enterKeyHint="search" />
      {q && <button className="clear" onClick={() => setQ('')} aria-label="Xóa tìm kiếm"><Icon.Close /></button>}
    </div>
  )
  const noResult = <Empty title={`Không thấy bài nào cho "${q.trim()}"`} text="Thử từ khóa khác." action="Xóa tìm kiếm" onAction={() => setQ('')} />

  return (
    <QueueCtx.Provider value={{ playNext: (t) => addNext(t, true), enqueue: (t) => addNext(t, false) }}>
      <Background />
      <div className="app">
        <header className="top enter">
          <Logo />
          <button className="avatar" onClick={() => setAccount(true)} aria-label={`Tài khoản của ${user.display_name}`} aria-haspopup="dialog">
            <Avatar key={avatarUrl(user.id, avatarV)} name={user.display_name} src={avatarUrl(user.id, avatarV)} className="avatar-img" />
          </button>
        </header>

        <main className="main" id="main" key={tab + sub} tabIndex={-1}>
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
              <div className="seg" role="group" aria-label="Thư viện">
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
          {tab === 'history' && <History currentId={currentId} onPlay={play} />}
          {tab === 'upload' && (
            <UploadForm
              onDone={async () => {
                await reload('')
                setQ('')
                setSub('tracks')
                setTab('library')
              }}
            />
          )}
          {tab === 'admin' && user.is_admin ? <Admin onClose={() => setTab('explore')} /> : null}
        </main>

        <Player
          track={current}
          queue={queue}
          index={index}
          repeat={repeat}
          shuffle={shuffle}
          canPrev={index > 0}
          canNext={upNext > 0 || nextIndex(queue.length, index, shuffle, repeat, () => 0) !== null}
          onPrev={goPrev}
          onNext={goNext}
          upNext={upNext}
          onJump={(i) => setQs(jumpTo(qs, i))}
          onRemove={(i) => setQs(removeAt(qs, i))}
          onMove={(i, d) => setQs(moveManual(qs, i, d))}
          onClearUp={() => setQs(clearUpNext(qs))}
          onShuffle={() => setShuffle(!shuffle)}
          onRepeat={() => setRepeat(nextRepeat(repeat))}
        />

        <nav className="tabs" aria-label="Điều hướng chính" style={{ ['--i' as string]: Math.max(0, tabIndex) }} data-none={tabIndex < 0 ? '' : undefined}>
          {TABS.map(([k, label]) => (
            <button key={k} className={tab === k ? 'on' : ''} aria-current={tab === k ? 'page' : undefined} onClick={() => setTab(k)}>
              {label}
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
          {user.is_admin ? <button className="item link" onClick={() => { setAccount(false); setTab('admin') }}>Quản trị</button> : null}
          <button className="item danger" onClick={logout}>Đăng xuất</button>
        </div>
      </Sheet>
    </QueueCtx.Provider>
  )
}
