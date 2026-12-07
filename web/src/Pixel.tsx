// Pixel art vẽ bằng lưới ký tự: mỗi ký tự là một ô, "." là ô trong suốt.
// Mỗi hàng phải đủ chiều dài như nhau (có test trong pixel.test.ts).
export const PALETTE: Record<string, string> = {
  K: '#1a1a24', // tóc
  S: '#e9c9a3', // da
  B: '#2a2a35', // mắt
  R: '#b3392b', // môi, dải áo
  W: '#efe6d2', // áo trắng
  G: '#bfb29a', // bóng áo
  Y: '#e8a548', // trâm vàng
  L: '#a87446', // lông chó
  D: '#7a4a28', // tai chó
  N: '#2a2a35', // mắt, mũi chó
  M: '#efe3c8', // trăng
  O: '#d9c9a3', // vết trăng
  E: '#7a2218', // lồng đèn tối
  F: '#b3392b', // lồng đèn
  T: '#3f7a6d', // áo thư đồng
  P: '#e8929a', // má hồng
}

// Bạch Câu, linh vật của app: tóc đen dài, áo trắng, trâm vàng.
export const BACH_CAU = [
  '.......KKYYKK.......',
  '......KKKKKKKK......',
  '.....KKKKKKKKKK.....',
  '.....KKSSSSSSKK.....',
  '.....KKSSSSSSKK.....',
  '.....KKSBSSBSKK.....',
  '.....KKSSSSSSKK.....',
  '.....KKSSRRSSKK.....',
  '......KKSSSSKK......',
  '.....KKKKSSKKKK.....',
  '....KKGWWWWWWGKK....',
  '..KGWWWWWRRWWWWWGK..',
  '..GWWWWWWRRWWWWWWG..',
  '.GWWWWWWWRRWWWWWWWG.',
  '.GWWWWWWWRRWWWWWWWG.',
  '.GWWWWWWWRRWWWWWWWG.',
  '.GWWWWWWWWWWWWWWWWG.',
  '.GWWWWWWWWWWWWWWWWG.',
  '.GWWGWWWWWWWWWWGWWG.',
  '.GWWGWWWWWWWWWWGWWG.',
  '.GGGGGGGGGGGGGGGGGG.',
]

// Cậu thư đồng canh cổng: búi tóc buộc dải đỏ, má hồng, áo xanh.
export const THU_DONG = [
  '.......KKKK.........',
  '......KKKKKK........',
  '......RRRRRR........',
  '....KKKKKKKKKK......',
  '...KKKKKKKKKKKK.....',
  '..KKKKKKKKKKKKKK....',
  '..KKKSSSSSSSSKKK....',
  '..KKSSSSSSSSSSKK....',
  '..KSSSSSSSSSSSSK....',
  '..KSSBBSSSSBBSSK....',
  '..SSSBBSSSSBBSSS....',
  '...SPSSSSSSSSPS.....',
  '...SSSSSRRSSSSS.....',
  '....SSSSSSSSSS......',
  '......SSSSSS........',
  '....TTWWSSWWTT......',
  '...TTTTWWWWTTTT.....',
  '..TTTTTTWWTTTTTT....',
  '.TTTTTTTTTTTTTTTSS..',
  '.TTTTTTTTTTTTTTTSS..',
  '.SSTTTTTTTTTTTTT....',
  '.SS.RRRRRRRRRR......',
  '....TTTTTTRTTT......',
  '...TTTTTTTRTTTT.....',
  '...TTTTTTTTTTTT.....',
  '..TTTTTTTTTTTTTT....',
  '..GGGGGGGGGGGGGG....',
  '....WWW....WWW......',
  '....WWW....WWW......',
  '...KKKK....KKKK.....',
]

// Chú chó poodle nâu của Bạch Câu.
export const POODLE = [
  '...LLLLLL...',
  '..LLLLLLLL..',
  '.DLLLLLLLLD.',
  '.DLNLLLLNLD.',
  '.DLLLLLLLLD.',
  '.DDLLNNLLDD.',
  '..DLLLLLLD..',
  '...LLLLLL...',
]

export const MOON = [
  '..MMMM..',
  '.MMMMMM.',
  'MMMOMMMM',
  'MMMMMMMM',
  'MMMMMMOM',
  'MMMMMMMM',
  '.MMMMMM.',
  '..MMMM..',
]

export const LANTERN = [
  '..F..',
  '.EEE.',
  'FFFFF',
  'FFFFF',
  'FFFFF',
  '.EEE.',
  '..Y..',
]

type Rect = { x: number; y: number; w: number; c: string }

// Gộp các ô liền nhau cùng màu trên một hàng thành một hình chữ nhật, để SVG gọn.
export function runs(rows: string[]): Rect[] {
  const out: Rect[] = []
  rows.forEach((row, y) => {
    let x = 0
    while (x < row.length) {
      const ch = row[x]
      let w = 1
      while (x + w < row.length && row[x + w] === ch) w++
      if (ch !== '.' && PALETTE[ch]) out.push({ x, y, w, c: PALETTE[ch] })
      x += w
    }
  })
  return out
}

export function PixelSprite({ rows, scale = 4, className, label }: { rows: string[]; scale?: number; className?: string; label?: string }) {
  const w = rows[0].length
  return (
    <svg
      className={'pixel' + (className ? ' ' + className : '')}
      viewBox={`0 0 ${w} ${rows.length}`}
      width={w * scale}
      height={rows.length * scale}
      shapeRendering="crispEdges"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      {runs(rows).map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={1} fill={r.c} />
      ))}
    </svg>
  )
}
