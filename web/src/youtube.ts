// Lấy mã video (11 ký tự) từ các dạng link YouTube thường gặp; không phải link YouTube thì trả null.
export function youtubeId(link: string): string | null {
  let u: URL
  try { u = new URL(/^https?:\/\//i.test(link.trim()) ? link.trim() : 'https://' + link.trim()) } catch { return null }
  const host = u.hostname.replace(/^(www|m|music)\./, '')
  const id = host === 'youtu.be' ? u.pathname.split('/')[1]
    : host !== 'youtube.com' ? null
    : u.pathname === '/watch' ? u.searchParams.get('v')
    : /^\/(shorts|embed|live)\//.test(u.pathname) ? u.pathname.split('/')[2]
    : null
  return id && /^[\w-]{11}$/.test(id) ? id : null
}
