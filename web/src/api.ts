export type User = { id: number; username: string; display_name: string; is_admin: number }

export type Track = {
  id: number
  title: string
  visibility: 'private' | 'members'
  has_cover: boolean
  created_at: string
  owner_name: string
  mine: boolean
}

export type PlaylistSummary = { id: number; name: string; count: number }
export type PlaylistItem = { id: number; available: boolean; track: Track | null }
export type PlaylistDetail = { id: number; name: string; items: PlaylistItem[] }
export type HistoryItem = { history_id: number; played_at: string; track: Track }
export type AdminUser = {
  id: number; username: string; display_name: string; is_admin: boolean; is_active: boolean
  created_at: string; last_login_at: string | null; track_count: number
}
export type AdminInvite = { id: number; code: string; max_uses: number; used_count: number; expires_at: string | null; revoked: boolean }
export type AdminTrack = { id: number; title: string; visibility: string; owner_name: string; bytes: number; hidden: boolean; created_at: string }
export type Stats = { users: number; tracks: number; bytes_used: number; warn_bytes: number; over_warning: boolean }

// Thư phòng (sách nói)
export type Genre = { id: number; name: string; count: number }
export type BookSummary = { id: number; name: string; genre_id: number | null; visibility: 'private' | 'members'; count: number; cover_v?: number; owner_name?: string; progress: { chapter: number; heard_at: string } | null }
export type BookProgress = { track_id: number; position_sec: number; speed: number; updated_at: string }
export type BookItem = { id: number; available: boolean; duration_sec: number | null; track: Track | null }
export type BookDetail = {
  id: number; name: string; genre_id: number | null; visibility: 'private' | 'members'
  owner_name: string; mine: boolean; cover_v?: number; items: BookItem[]; progress: BookProgress | null
}

export class ApiFail extends Error {
  constructor(public code: string, public status: number) {
    super(code)
  }
}

const MESSAGES: Record<string, string> = {
  unauthorized: 'Bạn cần đăng nhập.',
  bad_credentials: 'Sai tên hoặc mật khẩu.',
  too_many_attempts: 'Sai quá nhiều lần. Thử lại sau 15 phút.',
  bad_username: 'Tên đăng nhập gồm 3 đến 20 ký tự: chữ thường không dấu, số, dấu gạch dưới.',
  wrong_password: 'Mật khẩu hiện tại chưa đúng.',
  same_password: 'Mật khẩu mới phải khác mật khẩu hiện tại.',
  weak_password: 'Mật khẩu cần ít nhất 8 ký tự.',
  unknown_name: 'Ta chưa từng nghe tên này trong Hiên.',
  invite_invalid: 'Cái này... Thiệp mời này hình như không đúng, hay là hết hạn rồi...',
  username_taken: 'Tên đăng nhập này đã có người dùng.',
  bad_title: 'Tiêu đề cần từ 1 đến 120 ký tự.',
  rights_required: 'Hãy tích ô xác nhận bạn có quyền đăng bài này.',
  audio_missing: 'Chưa chọn file mp3.',
  audio_empty: 'File mp3 trống.',
  audio_type: 'File này không phải mp3.',
  cover_too_large: 'Hình bìa quá lớn (cạnh dài nhất tối đa 4000 px).',
  cover_type: 'Hình bìa phải là jpg, png hoặc webp.',
  cover_empty: 'File hình trống.',
  youtube_not_found: 'Không lấy được ảnh từ video này. Hãy kiểm tra link hoặc chọn hình khác.',
  bad_name: 'Tên cần từ 1 đến 80 ký tự.',
  duplicate: 'Tên này đã có. Hãy chọn tên khác.',
  forbidden: 'Bạn không có quyền làm việc này.',
  cannot_change_self: 'Không đổi được quyền của chính mình.',
  cancelled: 'Đã hủy tải lên.',
  not_found: 'Không tìm thấy.',
  upload_failed: 'Tải lên không được. Ảnh bìa và ảnh đại diện tối đa 15 MB.',
  server_error: 'Máy chủ gặp lỗi. Thử lại sau.',
}

export const errorText = (e: unknown): string =>
  e instanceof ApiFail ? (MESSAGES[e.code] ?? 'Có lỗi xảy ra.') : 'Không kết nối được máy chủ.'

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch('/api' + path, {
    credentials: 'same-origin',
    ...init,
    headers: { 'X-Requested-With': 'fetch', ...(init.headers ?? {}) },
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw new ApiFail((data as { error?: string }).error ?? 'server_error', res.status)
  return data as T
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
})

export const api = {
  me: () => call<User>('/me'),
  login: (username: string, password: string) => call<User>('/auth/login', json('POST', { username, password })),
  knock: (name: string) => call<{ ok: true }>('/auth/knock', json('POST', { name })),
  checkInvite: (invite: string) => call<{ ok: true }>('/auth/invite', json('POST', { invite })),
  register: (b: { username: string; display_name: string; password: string; invite: string }) =>
    call<User>('/auth/register', json('POST', b)),
  logout: () => call<{ ok: true }>('/auth/logout', { method: 'POST' }),
  tracks: (q = '') => call<Track[]>('/tracks' + (q ? '?q=' + encodeURIComponent(q) : '')),
  patch: (id: number, b: Partial<Pick<Track, 'title' | 'visibility'>>) =>
    call<{ ok: true }>('/tracks/' + id, json('PATCH', b)),
  remove: (id: number) => call<{ ok: true }>('/tracks/' + id, { method: 'DELETE' }),
  updateCover: (id: number, file: File) => {
    const f = new FormData()
    f.set('cover', file)
    return call<{ ok: true }>('/tracks/' + id + '/cover', { method: 'POST', body: f })
  },
  playlists: () => call<PlaylistSummary[]>('/playlists'),
  playlist: (id: number) => call<PlaylistDetail>('/playlists/' + id),
  createPlaylist: (name: string) => call<{ id: number }>('/playlists', json('POST', { name })),
  renamePlaylist: (id: number, name: string) => call<{ ok: true }>('/playlists/' + id, json('PATCH', { name })),
  deletePlaylist: (id: number) => call<{ ok: true }>('/playlists/' + id, { method: 'DELETE' }),
  setPlaylistTracks: (id: number, ids: number[]) => call<{ ok: true }>(`/playlists/${id}/tracks`, json('PUT', { track_ids: ids })),
  history: () => call<HistoryItem[]>('/history'),
  addHistory: (trackId: number) => call<{ ok: true }>('/history', json('POST', { track_id: trackId })),
  deleteHistory: (id: number) => call<{ ok: true }>('/history/' + id, { method: 'DELETE' }),
  clearHistory: () => call<{ ok: true }>('/history', { method: 'DELETE' }),
  adminUsers: () => call<AdminUser[]>('/admin/users'),
  adminPatchUser: (id: number, b: { is_active?: boolean; is_admin?: boolean; reset_password?: boolean }) =>
    call<{ ok: true; temp_password?: string }>('/admin/users/' + id, json('PATCH', b)),
  adminInvites: () => call<AdminInvite[]>('/admin/invites'),
  adminCreateInvite: (max_uses: number, days: number) => call<{ code: string }>('/admin/invites', json('POST', { max_uses, days })),
  adminRevokeInvite: (id: number) => call<{ ok: true }>('/admin/invites/' + id, { method: 'DELETE' }),
  adminTracks: () => call<AdminTrack[]>('/admin/tracks'),
  bgm: () => call<Record<BgmSlot, number>>('/bgm'),
  bgmNames: () => call<Record<BgmSlot, string>>('/admin/bgm'),
  setBgm: (slot: BgmSlot, file: File) => {
    const f = new FormData()
    f.append('name', file.name)
    f.append('audio', file)
    return call<{ ok: true }>(`/admin/bgm/${slot}`, { method: 'POST', body: f })
  },
  removeBgm: (slot: BgmSlot) => call<{ ok: true }>(`/admin/bgm/${slot}`, { method: 'DELETE' }),
  adminHideTrack: (id: number, hidden: boolean) => call<{ ok: true }>('/admin/tracks/' + id, json('PATCH', { hidden })),
  adminDeleteTrack: (id: number) => call<{ ok: true }>('/admin/tracks/' + id, { method: 'DELETE' }),
  adminStats: () => call<Stats>('/admin/stats'),
  uploadAvatar: (file: File) => {
    const f = new FormData()
    f.set('avatar', file)
    return call<{ ok: true }>('/me/avatar', { method: 'POST', body: f })
  },
  genres: () => call<Genre[]>('/genres'),
  createGenre: (name: string) => call<{ id: number }>('/genres', json('POST', { name })),
  renameGenre: (id: number, name: string) => call<{ ok: true }>('/genres/' + id, json('PATCH', { name })),
  deleteGenre: (id: number) => call<{ ok: true }>('/genres/' + id, { method: 'DELETE' }),
  changePassword: (current: string, next: string) => call<{ ok: true }>('/auth/password', json('PUT', { current, next })),
  books: () => call<BookSummary[]>('/books'),
  createBook: (b: { name: string; genre_id: number | null; visibility: 'private' | 'members' }) => call<{ id: number }>('/books', json('POST', b)),
  moveBook: (id: number, genre_id: number | null) => call<{ ok: true }>('/books/' + id, json('PATCH', { genre_id })),
  deleteBook: (id: number) => call<{ ok: true }>('/books/' + id, { method: 'DELETE' }),
  setBookCover: (id: number, file: File) => {
    const f = new FormData()
    f.append('cover', file)
    return call<{ ok: true }>('/books/' + id + '/cover', { method: 'POST', body: f })
  },
  book: (id: number) => call<BookDetail>('/books/' + id),
  sharedBooks: () => call<BookSummary[]>('/books/shared'),
  setBookVisibility: (id: number, visibility: 'private' | 'members') => call<{ ok: true }>('/books/' + id, json('PATCH', { visibility })),
  marks: (book: number) => call<Mark[]>(`/books/${book}/marks`),
  addMark: (book: number, b: { track_id: number; position_sec: number }) => call<Mark>(`/books/${book}/marks`, json('POST', b)),
  noteMark: (book: number, mark: number, note: string) => call<{ ok: true }>(`/books/${book}/marks/${mark}`, json('PATCH', { note })),
  removeMark: (book: number, mark: number) => call<{ ok: true }>(`/books/${book}/marks/${mark}`, { method: 'DELETE' }),
  saveBookProgress: (id: number, b: { track_id: number; position_sec: number; speed: number }) =>
    call<{ ok: true; updated_at: string }>(`/books/${id}/progress`, json('PUT', b)),
}

// Ảnh bìa video YouTube, máy chủ tải hộ vì CSP không cho trang gọi thẳng ra ngoài.
export async function youtubeCover(id: string): Promise<File> {
  const r = await fetch('/api/youtube-cover/' + id, { headers: { 'X-Requested-With': 'fetch' } })
  if (!r.ok) throw new ApiFail((await r.json().catch(() => ({}))).error ?? 'server_error', r.status)
  return new File([await r.blob()], `youtube-${id}.jpg`, { type: 'image/jpeg' })
}

export const streamUrl = (id: number) => `/api/tracks/${id}/stream`
export const coverUrl = (id: number) => `/api/tracks/${id}/cover`
export type Mark = { id: number; track_id: number; position_sec: number; note: string }
export type BgmSlot = 'gate' | 'home' | 'study'
export const bgmUrl = (slot: BgmSlot, v: number) => `/api/bgm/${slot}?v=${v}`
export const bookCoverUrl = (id: number, v: number) => `/api/books/${id}/cover?v=${v}`
// v đổi mỗi lần người dùng đổi ảnh, để trình duyệt không dùng ảnh cũ.
export const avatarUrl = (id: number, v: number) => `/api/users/${id}/avatar?v=${v}`

export const fmtBytes = (n: number) => (n >= 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB')

// Upload cần báo tiến độ nên dùng XMLHttpRequest (fetch chưa có sự kiện tiến độ gửi lên).
export function uploadTrack(form: FormData, onProgress: (ratio: number) => void): { promise: Promise<{ id: number }>; abort: () => void } {
  const xhr = new XMLHttpRequest()
  const promise = new Promise<{ id: number }>((resolve, reject) => {
    xhr.open('POST', '/api/tracks/upload')
    xhr.setRequestHeader('X-Requested-With', 'fetch')
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) onProgress(e.loaded / e.total) }
    xhr.onload = () => {
      let data: { id?: number; error?: string } = {}
      try { data = JSON.parse(xhr.responseText) } catch { /* giữ rỗng */ }
      if (xhr.status >= 200 && xhr.status < 300 && typeof data.id === 'number') resolve({ id: data.id })
      else reject(new ApiFail(data.error ?? 'server_error', xhr.status))
    }
    xhr.onerror = () => reject(new TypeError('network'))
    xhr.onabort = () => reject(new ApiFail('cancelled', 0))
    xhr.send(form)
  })
  return { promise, abort: () => xhr.abort() }
}
