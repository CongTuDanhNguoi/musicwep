import hien from './art/bach-cau-hien.webp'
import ho from './art/ho-trang.webp'

// Dải tranh đầu trang: mỗi trang lấy một khúc ngang (tỉ lệ 10:3) của tranh.

export type SceneKind = 'explore' | 'library' | 'history' | 'upload'

// [ảnh, rộng, cao, khung cắt]
const ART: Record<SceneKind, [string, number, number, string]> = {
  explore: [ho, 1344, 756, '0 90 1344 403'], // trăng, lầu và hành lang cầu
  library: [hien, 1024, 1024, '0 130 1024 307'], // Bạch Câu ôm chú chó
  history: [ho, 1344, 756, '120 50 760 228'], // trăng và thác
  upload: [ho, 1344, 756, '580 20 700 210'], // đèn trời
}

export function PageScene({ kind, title }: { kind: SceneKind; title: string }) {
  const [src, width, height, view] = ART[kind]
  return (
    <div className="scene page" aria-hidden="true">
      <svg viewBox={view} preserveAspectRatio="xMidYMid slice">
        <image href={src} width={width} height={height} />
      </svg>
      <p className="page-title">{title}</p>
    </div>
  )
}
