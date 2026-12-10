import ho from './art/ho-trang.webp'
import { Lanterns } from './Scenes'

// Nút ở góc trên bên phải: lối vào Thư phòng (khung cắt thuỷ đình trong tranh).
export function HouseMark() {
  return (
    <svg viewBox="100 255 220 200" width="36" height="32" aria-hidden="true">
      <image href={ho} width="1344" height="756" />
    </svg>
  )
}

export function StudyScene() {
  return (
    <div className="scene study-art">
      <Lanterns />
      <svg viewBox="520 150 640 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <image href={ho} width="1344" height="756" />
      </svg>
      <div className="scene-title">
        <h2>Thư phòng</h2>
        <p>Đốt hương, mở sách, nghe người kể chuyện</p>
      </div>
    </div>
  )
}
