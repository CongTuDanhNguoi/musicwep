import hien from './art/bach-cau-hien.webp'
import ho from './art/ho-trang.webp'
import thuyen from './art/thuyen-ho.webp'

// Dải tranh đầu trang: mỗi trang lấy một khúc ngang (tỉ lệ 10:3) của tranh.

export type SceneKind = 'explore' | 'library' | 'history' | 'upload'

// Khám phá dùng tranh thuyền đèn trên hồ; các trang khác cắt khúc ngang từ tranh hồ trăng.
const ART: Record<SceneKind, [string, number, number, string]> = {
  explore: [thuyen, 2000, 413, '0 0 2000 413'],
  library: [hien, 1024, 1024, '0 130 1024 307'], // Bạch Câu ôm chú chó
  history: [ho, 1344, 756, '120 50 760 228'], // trăng và thác
  upload: [ho, 1344, 756, '580 20 700 210'], // đèn trời
}

export function PageScene({ kind, title }: { kind: SceneKind; title: string }) {
  const [src, width, height, view] = ART[kind]
  return (
    <div className={`scene page ${kind}`} aria-hidden="true">
      <svg viewBox={view} preserveAspectRatio="xMidYMid slice" width={width} height={height}>
        <image href={src} width={width} height={height} />
      </svg>
      <p className="page-title">{title}</p>
    </div>
  )
}
