import { BACH_CAU, LANTERN, POODLE, THU_DONG, runs } from './Pixel'

// Cảnh trước cổng: cư xá dưới trăng (phía sau) và cậu thư đồng cầm đèn (ở gần).
// Chuyển động chỉ dùng transform/opacity (xem styles.css).
// ajar: hé cửa khi đã nhận ra khách; open: mở hẳn khi vào nhà; talking: thư đồng đang nói.
function Sprite({ rows, x, y, s = 1 }: { rows: string[]; x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {runs(rows).map((r, i) => <rect key={i} x={r.x} y={r.y} width={r.w} height="1" fill={r.c} />)}
    </g>
  )
}

// Mái ngói cong: x giữa, y đỉnh, w nửa bề rộng.
function Roof({ x, y, w }: { x: number; y: number; w: number }) {
  return (
    <g>
      <path d={`M${x - w} ${y + 6}h4v3h6v-4h8v-3h8v-2h${2 * w - 52}v2h8v3h8v4h6v-3h4v7h-5v3H${x - w + 5}v-3h-5z`} fill="#2f5140" />
      <rect x={x - w + 5} y={y + 14} width={2 * w - 10} height="2" fill="#e8a548" />
      <path d={`M${x - w * 0.4} ${y - 2}h${w * 0.8}v2h-${w * 0.8}zM${x - w * 0.4 - 2} ${y - 4}h2v6h-2zM${x + w * 0.4} ${y - 4}h2v6h-2z`} fill="#e8a548" />
    </g>
  )
}

function Window({ x, y, delay = 0 }: { x: number; y: number; delay?: number }) {
  return (
    <g>
      <rect x={x} y={y} width="10" height="12" fill="#2a1d14" />
      <rect className="glow" style={{ animationDelay: `${delay}s` }} x={x + 1} y={y + 1} width="8" height="10" fill="#ffd47a" />
      <path d={`M${x + 4} ${y}h2v12h-2zM${x} ${y + 5}h10v1H${x}z`} fill="#5a3a28" />
    </g>
  )
}

function Lamp({ x, y, delay }: { x: number; y: number; delay: number }) {
  return (
    <g className="sway" style={{ animationDelay: `${delay}s` }}>
      <rect x={x + 2} y={y - 5} width="1" height="5" fill="#c9bd9f" />
      <rect className="glow" x={x - 4} y={y - 3} width="13" height="13" fill="#ffb454" opacity="0.25" />
      <Sprite rows={LANTERN} x={x} y={y} />
    </g>
  )
}

const ARCH = 'M93 160h14v3h5v4h3v6h2v23H83v-23h2v-6h3v-4h5z'
const STARS = [[12, 20], [34, 54], [58, 14], [80, 40], [104, 22], [128, 8], [186, 20], [170, 88], [20, 92], [96, 70], [-40, 30], [-90, 70], [230, 44], [280, 16], [330, 66], [-150, 24], [68, -30], [160, -52], [30, -70], [-60, -40], [250, -20]]
const FIREFLIES = [[24, 188], [48, 170], [66, 204], [132, 196], [158, 178], [180, 200], [-30, 192], [226, 184]]
const PETALS = [[20, 0], [52, 3], [88, 6.8], [120, 1.9], [146, 5.4], [168, 1.1], [192, 7.4], [210, 3.6]]
const WIDE = [-800, -600, -400, -200, 0, 200, 400, 600, 800]

export function GateScene({ ajar, open }: { ajar: boolean; open: boolean }) {
  return (
    <div className="scene gate" data-ajar={ajar ? '' : undefined} data-open={open ? '' : undefined}>
      <svg viewBox="0 0 200 266" preserveAspectRatio="xMidYMax meet" shapeRendering="crispEdges" role="img" aria-label="Cư xá Bạch Câu Hiên dưới trăng">
        <defs><clipPath id="arch"><path d={ARCH} /></clipPath></defs>
        <rect x="-900" y="-600" width="2000" height="820" fill="#0e1428" />
        <rect x="-900" y="60" width="2000" height="160" fill="#152041" />
        <rect x="-900" y="104" width="2000" height="116" fill="#22335c" />
        {STARS.map(([x, y], i) => <rect key={`${x},${y}`} className="twinkle" style={{ animationDelay: `${(i % 7) * 0.45}s` }} x={x} y={y} width="1.5" height="1.5" fill="#fdf3d6" />)}
        <path className="meteor" d="M16 26h8v1h-8zM24 25h5v1h-5zM29 24h3v1h-3z" fill="#fdf3d6" />
        <path className="halo2" d="M138 26h28v4h8v8h4v22h-4v8h-8v4h-28v-4h-8v-8h-4V38h4v-8h8z" fill="#fdf3d6" opacity="0.09" />
        <path d="M144 34h16v3h5v5h3v16h-3v5h-5v3h-16v-3h-5v-5h-3V42h3v-5h5z" fill="#fdf3d6" />
        <path d="M146 42h6v5h-6zM156 55h5v4h-5zM142 55h3v3h-3z" fill="#e8d9ae" />
        <path className="drift" d="M112 60h22v-3h18v3h22v4h-62z" fill="#7d8fb8" opacity="0.6" />
        <path className="drift slow" d="M6 74h18v-3h16v3h22v3H6z" fill="#7d8fb8" opacity="0.4" />
        {[[44, 0], [58, -9]].map(([y, d]) => (
          <g key={y} className="crane" style={{ animationDelay: `${d}s` }} fill="#efe6d2">
            <path d={`M0 ${y}h3v1h7v-1h3v2h-3v1H3v-1H0z`} />
            <path className="wing up" d={`M4 ${y}v-2h1v-2h2v-2h2v6z`} />
            <path className="wing down" d={`M4 ${y + 3}v2h1v2h2v2h2v-6z`} />
          </g>
        ))}
        {/* núi */}
        {WIDE.map((x) => (
          <g key={x} transform={`translate(${x} 0)`}>
            <path d="M0 160V122h12v-10h10v-12h8v-6h8v6h10v14h14v12h20v-8h14v-10h12v10h16v14h20v-18h14v-14h10v-10h8v10h10v14h14v8h10v38z" fill="#2c3d6b" />
            <path d="M0 196V146h16v-8h14v-8h10v8h16v12h28v-6h40v6h24v-14h16v-8h12v8h14v10h10v50z" fill="#1e2c4e" />
          </g>
        ))}
        <path className="drift" d="M-30 128h70v2h-70zM70 124h46v2H70zM150 132h90v2h-90z" fill="#9fb0d4" opacity="0.22" />
        {[[30, 0], [62, -13], [134, -6], [182, -19]].map(([x, d]) => (
          <g key={x} className="skylamp" style={{ animationDelay: `${d}s` }}>
            <rect x={x - 1} y="118" width="7" height="8" fill="#ffb454" opacity="0.2" />
            <rect x={x} y="119" width="5" height="6" fill="#e8703c" />
            <rect x={x + 1} y="122" width="3" height="3" fill="#ffd47a" />
          </g>
        ))}
        {/* cư xá: chính đường hai tầng ở giữa, hai dãy nhà bên */}
        <rect x="76" y="106" width="48" height="22" fill="#6b4630" />
        {[78, 96, 104, 120].map((x) => <rect key={x} x={x} y="106" width="2" height="22" fill="#a33a2c" />)}
        <Window x={84} y={112} /><Window x={106} y={112} delay={0.8} />
        <Roof x={100} y={92} w={36} />
        <rect x="64" y="140" width="72" height="34" fill="#5a3a28" />
        {[66, 82, 116, 132].map((x) => <rect key={x} x={x} y="140" width="3" height="34" fill="#a33a2c" />)}
        <Window x={70} y={146} delay={0.4} /><Window x={95} y={146} delay={1.2} /><Window x={120} y={146} delay={1.8} />
        <Roof x={100} y={124} w={48} />
        {[8, 148].map((x, i) => (
          <g key={x}>
            <rect x={x + 2} y="150" width="40" height="30" fill="#4f3326" />
            <Window x={x + 8} y={158} delay={i} /><Window x={x + 26} y={158} delay={i + 0.6} />
            <Roof x={x + 22} y={136} w={32} />
          </g>
        ))}
        {[-92, -50, 206, 248].map((x, i) => (
          <g key={x}>
            <rect x={x + 2} y="158" width="30" height="24" fill="#3f2a24" />
            <Window x={x + 12} y={163} delay={i * 0.5} />
            <Roof x={x + 17} y={146} w={28} />
          </g>
        ))}
        {/* tường bao và cổng nguyệt môn */}
        <rect x="-900" y="176" width="2000" height="20" fill="#59607a" />
        <rect x="-900" y="173" width="2000" height="4" fill="#2f4a3a" />
        <rect x="-900" y="177" width="2000" height="1" fill="#e8a548" opacity="0.6" />
        {[-70, -40, -10, 20, 50, 144, 174, 204, 234, 264].map((x) => <rect key={x} x={x} y="182" width="8" height="8" fill="#2b3552" />)}
        <rect x="72" y="160" width="56" height="36" fill="#767c92" />
        <Roof x={100} y={144} w={36} />
        <rect x="90" y="157" width="20" height="6" fill="#2a1d14" />
        <path d="M93 159h4v2h-4zM99 159h3v2h-3zM104 159h3v2h-3z" fill="#ffd47a" />
        <path d="M92 158h16v3h5v4h4v6h2v25H81v-25h2v-6h4v-4h5z" fill="#b3392b" opacity="0.9" />
        <g clipPath="url(#arch)">
          <rect x="83" y="160" width="34" height="36" fill="#8a4a2c" />
          <rect x="83" y="168" width="34" height="24" fill="#e89a45" />
          <rect className="glow" x="89" y="164" width="22" height="30" fill="#ffd47a" />
          <Sprite rows={BACH_CAU} x={90} y={175} />
          <g className="door left">
            <rect x="83" y="160" width="17" height="36" fill="#6e2a20" />
            <rect x="99" y="160" width="1" height="36" fill="#3d150f" />
            {[170, 176, 182, 188].map((y) => <path key={y} d={`M89 ${y}h2v2h-2zM94 ${y}h2v2h-2z`} fill="#e8a548" />)}
          </g>
          <g className="door right">
            <rect x="100" y="160" width="17" height="36" fill="#6e2a20" />
            <rect x="100" y="160" width="1" height="36" fill="#3d150f" />
            {[170, 176, 182, 188].map((y) => <path key={y} d={`M104 ${y}h2v2h-2zM109 ${y}h2v2h-2z`} fill="#e8a548" />)}
          </g>
        </g>
        <Lamp x={74} y={166} delay={0} />
        <Lamp x={121} y={166} delay={1.1} />
        {/* trúc và hoa */}
        <g className="sway bamboo">
          {[[4, 104], [14, 88], [24, 122]].map(([x, y]) => (
            <g key={x}>
              <rect x={x} y={y} width="3" height={198 - y} fill="#4f7a45" />
              {[y + 18, y + 40, y + 62].map((k) => <rect key={k} x={x - 1} y={k} width="5" height="1.5" fill="#8bb06a" />)}
              <path d={`M${x + 3} ${y + 4}h6v2h3v2h-6v-2h-3zM${x} ${y + 24}h-6v2h-3v2h6v-2h3z`} fill="#6d9a55" />
            </g>
          ))}
        </g>
        <g className="sway blossom">
          <path d="M206 96h-12v3h-10v5h-10v4h-8v3h9v-3h9v-4h10v-4h12zM184 104V90h-2v16zM172 112v10h2v-12z" fill="#3a2a1d" />
          {[[160, 110], [170, 102], [180, 88], [186, 98], [194, 92], [198, 102], [171, 121], [190, 84], [165, 100]].map(([x, y]) => (
            <g key={x}><rect x={x} y={y} width="5" height="5" fill="#f09aa6" /><rect x={x + 1} y={y + 1} width="1.5" height="1.5" fill="#ffd7dc" /><rect x={x + 2} y={y + 2} width="1.5" height="1.5" fill="#ffe08a" /></g>
          ))}
        </g>
        {/* sân, đường đá, ao */}
        <rect x="-900" y="196" width="2000" height="70" fill="#24362c" />
        <path d="M88 196h24v10h4v14h4v18h4v28H76v-28h4v-18h4v-14h4z" fill="#3b4a3c" />
        {[[92, 199, 16], [89, 207, 11], [102, 207, 9], [93, 217, 17], [86, 229, 14], [103, 229, 12], [91, 242, 20], [83, 255, 15], [102, 255, 16]].map(([x, y, w]) => <rect key={`${x},${y}`} x={x} y={y} width={w} height={y > 225 ? 7 : 5} fill="#8a846f" />)}
        {[[10, 200], [30, 214], [54, 200], [140, 203], [168, 220], [190, 200], [-24, 210], [224, 206], [18, 244], [180, 250], [152, 236]].map(([x, y]) => <path key={x} d={`M${x} ${y}v-3h1.5v1.5h1.5v-3h1.5v4.5z`} fill="#4f7a45" />)}
        <g className="pup"><Sprite rows={POODLE} x={126} y={192} /></g>
        {FIREFLIES.map(([x, y], i) => <rect key={x} className="firefly" style={{ animationDelay: `${i * -0.9}s` }} x={x} y={y} width="1.5" height="1.5" fill="#ffe08a" />)}
        {PETALS.map(([x, d]) => <rect key={x} className="petal" style={{ animationDelay: `${d}s` }} x={x} y="100" width="2" height="2" fill="#f6b3bd" />)}
        <rect className="flash" x="-900" y="-600" width="2000" height="820" fill="#ffe7b0" />
      </svg>
    </div>
  )
}

// Cậu thư đồng ở gần: chớp mắt, mấp máy khi nói, đèn lồng đung đưa trên tay.
export function Boy({ talking }: { talking: boolean }) {
  return (
    <svg className="boy" data-talking={talking ? '' : undefined} viewBox="0 -1 32 31" shapeRendering="crispEdges" role="img" aria-label="Cậu thư đồng cầm đèn lồng">
      <rect className="halo" x="20" y="9" width="12" height="14" fill="#ffb454" />
      <rect className="halo inner" x="22" y="11" width="8" height="10" fill="#ffd47a" />
      <g className="body">
        <Sprite rows={THU_DONG} x={0} y={0} />
        <g className="blink" fill="#e9c9a3"><rect x="5" y="9" width="2" height="2" /><rect x="11" y="9" width="2" height="2" /></g>
        <rect className="mouth" x="8" y="12" width="2" height="2" fill="#3d150f" />
        {/* cán đèn */}
        <path d="M17 18h2v-1h2v-1h2v-1h2v-1h2v1h-2v1h-2v1h-2v1h-2v1h-2z" fill="#8d6a45" />
        <g className="held">
          <rect x="26" y="13" width="0.5" height="2" fill="#c9bd9f" />
          <Sprite rows={LANTERN} x={23.5} y={15} />
          <rect className="flame" x="25" y="17" width="2" height="3" fill="#ffd47a" />
        </g>
      </g>
    </svg>
  )
}
