import { useState } from 'react'

// Ảnh đại diện; nếu chưa có hoặc lỗi thì hiện chữ cái đầu của tên. Đặt key theo src để đổi ảnh thì thử lại.
export function Avatar({ name, src, className = '' }: { name: string; src: string; className?: string }) {
  const [failed, setFailed] = useState(false)
  if (failed) {
    return <span className={`${className} avatar-fallback`} aria-hidden="true">{name.trim().charAt(0).toUpperCase() || '?'}</span>
  }
  return <img className={className} src={src} alt={`Ảnh đại diện của ${name}`} onError={() => setFailed(true)} />
}
