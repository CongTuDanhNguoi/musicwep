import type { ReactNode } from 'react'

const base = (d: ReactNode, size = 22) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    {d}
  </svg>
)

export const Icon = {
  Play: () => base(<path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none" />),
  Pause: () => base(<><rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor" stroke="none" /><rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor" stroke="none" /></>),
  Next: () => base(<><path d="M6 5v14l10-7z" fill="currentColor" stroke="none" /><path d="M19 5v14" /></>),
  Prev: () => base(<><path d="M18 5v14L8 12z" fill="currentColor" stroke="none" /><path d="M5 5v14" /></>),
  Shuffle: () => base(<><path d="M16 3h5v5" /><path d="M4 20 21 3" /><path d="M21 16v5h-5" /><path d="m15 15 6 6" /><path d="M4 4l5 5" /></>),
  Repeat: () => base(<><path d="m17 2 4 4-4 4" /><path d="M3 11v-1a4 4 0 0 1 4-4h14" /><path d="m7 22-4-4 4-4" /><path d="M21 13v1a4 4 0 0 1-4 4H3" /></>),
  RepeatOne: () => base(<><path d="m17 2 4 4-4 4" /><path d="M3 11v-1a4 4 0 0 1 4-4h14" /><path d="m7 22-4-4 4-4" /><path d="M21 13v1a4 4 0 0 1-4 4H3" /><path d="M11 10h1v4" /></>),
  Down: () => base(<path d="m6 9 6 6 6-6" />, 26),
  More: () => base(<><circle cx="12" cy="5" r="1.6" fill="currentColor" /><circle cx="12" cy="12" r="1.6" fill="currentColor" /><circle cx="12" cy="19" r="1.6" fill="currentColor" /></>),
  Search: () => base(<><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></>, 20),
  Close: () => base(<path d="M6 6l12 12M18 6 6 18" />, 18),
  Check: () => base(<path d="m5 12.5 4.5 4.5L19 7.5" />, 18),
  Plus: () => base(<path d="M12 5v14M5 12h14" />, 20),
  Queue: () => base(<><path d="M3 6h13M3 12h13M3 18h7" /><path d="m15 15 6 3.5-6 3.5z" fill="currentColor" /></>),
  Grip: () => base(<><circle cx="9" cy="6" r="1.5" fill="currentColor" stroke="none" /><circle cx="15" cy="6" r="1.5" fill="currentColor" stroke="none" /><circle cx="9" cy="12" r="1.5" fill="currentColor" stroke="none" /><circle cx="15" cy="12" r="1.5" fill="currentColor" stroke="none" /><circle cx="9" cy="18" r="1.5" fill="currentColor" stroke="none" /><circle cx="15" cy="18" r="1.5" fill="currentColor" stroke="none" /></>, 20),
  Top: () => base(<path d="M6 4h12M12 20V8m-5 5 5-5 5 5" />, 20),
  Lock: () => base(<><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>, 13),
  // Biểu tượng cho thanh điều hướng: nét đều, góc bo nhẹ để hợp với chữ VT323.
  Explore: () => base(<><circle cx="12" cy="12" r="9" /><path d="m15.5 8.5-2 5-5 2 2-5z" fill="currentColor" /></>, 22),
  Library: () => base(<><path d="M4 4h4v16H4z" /><path d="M10 4h4v16h-4z" /><path d="m16 5 3.5-1 3 15-3.5 1z" /></>, 22),
  History: () => base(<><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></>, 22),
  Upload: () => base(<><path d="M12 15V4" /><path d="m7 9 5-5 5 5" /><path d="M4 15v4h16v-4" /></>, 22),
}
