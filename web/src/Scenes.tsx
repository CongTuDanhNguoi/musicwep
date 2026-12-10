import hien from './art/bach-cau-hien.webp'
import ho from './art/ho-trang.webp'
import thuyen from './art/thuyen-dem-ho.webp'

// Dải tranh đầu trang: mỗi trang lấy một khúc ngang (tỉ lệ 10:3) của tranh.

export type SceneKind = 'explore' | 'library' | 'history' | 'upload'

// Khám phá dùng tranh thuyền đèn trên hồ; các trang khác cắt khúc ngang từ tranh hồ trăng.
const ART: Record<SceneKind, [string, number, number, string]> = {
  explore: [thuyen, 2000, 412, '0 0 2000 412'],
  library: [hien, 1024, 1024, '0 130 1024 307'], // Bạch Câu ôm chú chó
  history: [ho, 1344, 756, '120 50 760 228'], // trăng và thác
  upload: [ho, 1344, 756, '580 20 700 210'], // đèn trời
}

// Đèn lồng bay lên trên mọi banner: [vị trí %, trễ, thời gian bay (giây)].
const LANTERNS: [number, number, number][] = [[12, 0, 13], [30, 3.5, 15], [48, 1.8, 12], [63, 6, 14], [79, 2.7, 16], [92, 8.5, 13]]

export function Lanterns() {
  return (
    <span className="lanterns" aria-hidden="true">
      {LANTERNS.map((l, i) => <i key={i} style={{ left: `${l[0]}%`, animationDelay: `${l[1]}s`, animationDuration: `${l[2]}s` }} />)}
    </span>
  )
}

export function PageScene({ kind, title }: { kind: SceneKind; title: string }) {
  const [src, width, height, view] = ART[kind]
  return (
    <div className={`scene page ${kind}`} aria-hidden="true">
      <svg viewBox={view} preserveAspectRatio="xMidYMid slice" width={width} height={height}>
        <image href={src} width={width} height={height} />
      </svg>
      <Lanterns />
      <p className="page-title">{title}</p>
    </div>
  )
}
