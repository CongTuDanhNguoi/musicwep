import { BACH_CAU, LANTERN, POODLE, THU_DONG, runs } from './Pixel'

// Cổng Bạch Câu Hiên dưới trăng. Chuyển động chỉ dùng transform/opacity (xem styles.css).
// ajar: hé cửa khi đã nhận ra khách; open: mở hẳn khi vào nhà; talking: thư đồng đang nói.
type Props = { ajar: boolean; open: boolean; talking: boolean }

function Sprite({ rows, x, y, s = 2 }: { rows: string[]; x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {runs(rows).map((r, i) => <rect key={i} x={r.x} y={r.y} width={r.w} height="1" fill={r.c} />)}
    </g>
  )
}

function Lamp({ x, y, delay }: { x: number; y: number; delay: number }) {
  return (
    <g className="sway" style={{ animationDelay: `${delay}s` }}>
      <rect x={x + 4} y={y - 8} width="2" height="8" fill="#c9bd9f" />
      <rect className="glow" x={x - 8} y={y - 7} width="26" height="28" fill="#ffb454" opacity="0.16" />
      <rect className="glow" x={x - 3} y={y - 2} width="16" height="18" fill="#ffb454" opacity="0.25" />
      <Sprite rows={LANTERN} x={x} y={y} />
    </g>
  )
}

const ARCH = 'M145 80h30v6h8v8h6v10h3v46h-64v-46h3V94h6v-8h8z'
const STARS = [[14, 14], [44, 40], [70, 12], [102, 30], [120, 8], [220, 18], [236, 52], [304, 12], [282, 62], [30, 74], [190, 6], [58, 58], [-30, 22], [356, 34]]
const FIREFLIES = [[66, 128], [84, 100], [116, 142], [214, 118], [240, 140], [262, 108], [40, 140], [296, 130]]
const PETALS = [[40, 0], [76, 3], [118, 6.8], [164, 1.9], [200, 5.4], [236, 1.1], [268, 7.4], [290, 3.6], [330, 4.8], [356, 0.7]]

export function GateScene({ ajar, open, talking }: Props) {
  return (
    <div className="scene gate" data-ajar={ajar ? '' : undefined} data-open={open ? '' : undefined} data-talking={talking ? '' : undefined}>
      <svg viewBox="0 0 320 168" preserveAspectRatio="xMidYMax slice" shapeRendering="crispEdges" role="img" aria-label="Thư đồng và chú chó đứng trước cổng Bạch Câu Hiên dưới trăng">
        <defs><clipPath id="arch"><path d={ARCH} /></clipPath></defs>
        <rect x="-640" y="-60" width="1600" height="228" fill="#0e1428" />
        <rect x="-640" y="40" width="1600" height="128" fill="#17233f" />
        <rect x="-640" y="78" width="1600" height="90" fill="#243459" />
        {STARS.map(([x, y], i) => (
          <rect key={x} className="twinkle" style={{ animationDelay: `${(i % 7) * 0.45}s` }} x={x} y={y} width="2" height="2" fill="#fdf3d6" />
        ))}
        <path className="meteor" d="M60 6h10v1H60zM70 5h6v1h-6zM76 4h3v1h-3z" fill="#fdf3d6" />
        {/* trăng và quầng */}
        <path className="halo2" d="M242 4h40v6h10v10h6v28h-6v10h-10v6h-40v-6h-10V48h-6V20h6V10h10z" fill="#fdf3d6" opacity="0.09" />
        <path d="M252 14h20v4h6v6h4v20h-4v6h-6v4h-20v-4h-6v-6h-4V24h4v-6h6z" fill="#fdf3d6" />
        <path d="M254 24h8v6h-8zM266 40h6v5h-6zM250 40h4v4h-4z" fill="#e8d9ae" />
        <path className="drift" d="M200 42h30v-4h24v4h30v5h-84z" fill="#7d8fb8" opacity="0.6" />
        <path className="drift slow" d="M20 52h24v-4h20v4h30v4H20z" fill="#7d8fb8" opacity="0.4" />
        {[[22, 0], [34, -9]].map(([y, d]) => (
          <g key={y} className="crane" style={{ animationDelay: `${d}s` }} fill="#efe6d2">
            <path d={`M0 ${y}h4v1h9v-1h3v2h-3v1H4v-1H0z`} />
            <path className="wing up" d={`M5 ${y}v-3h2v-2h3v-2h2v7z`} />
            <path className="wing down" d={`M5 ${y + 3}v3h2v2h3v2h2v-7z`} />
          </g>
        ))}
        {[-320, 0, 320].map((x) => (
          <g key={x} transform={`translate(${x} 0)`}>
            <path d="M0 120V92h16v-10h12v-12h10v-8h10v8h12v14h20v12h30v-8h18v-10h14v10h26v14h30V96h18v-12h12v-14h12v-8h10v8h12v14h14v12h20v24z" fill="#2b3b66" />
            <path d="M0 150V110h18v-8h14v-10h12v10h14v8h24v14h40v-6h60v6h40v-14h20v-10h14v-12h14v12h16v10h20v8h14v32z" fill="#1f2d4d" />
          </g>
        ))}
        <path className="drift" d="M-40 98h90v3h-90zM110 94h60v2h-60zM230 100h110v3H230z" fill="#9fb0d4" opacity="0.2" />
        {[[52, 0], [96, -13], [222, -6], [288, -19]].map(([x, d]) => (
          <g key={x} className="skylamp" style={{ animationDelay: `${d}s` }}>
            <rect x={x - 2} y="86" width="10" height="11" fill="#ffb454" opacity="0.2" />
            <rect x={x} y="88" width="6" height="7" fill="#e8703c" />
            <rect x={x + 1} y="91" width="4" height="4" fill="#ffd47a" />
          </g>
        ))}
        {/* tường, mái cổng, biển hiệu */}
        <rect x="-640" y="108" width="1600" height="42" fill="#59607a" />
        {[-60, -20, 20, 60, 250, 290, 330, 370].map((x) => <rect key={x} x={x} y="120" width="14" height="14" fill="#2b3552" />)}
        <rect x="-640" y="102" width="1600" height="8" fill="#2f4a3a" />
        <rect x="-640" y="109" width="1600" height="1" fill="#e8a548" opacity="0.6" />
        <rect x="88" y="62" width="144" height="88" fill="#767c92" />
        {[94, 220].map((x) => <rect key={x} x={x} y="68" width="6" height="82" fill="#a33a2c" />)}
        <path d="M70 52h8v5h12v-7h18v-7h24v-6h56v6h24v7h18v7h12v-5h8v12h-10v5H80v-5H70z" fill="#2f5140" />
        {[92, 108, 124, 140, 156, 172, 188, 204, 220].map((x) => <rect key={x} x={x} y="50" width="2" height="12" fill="#47735a" />)}
        <rect x="80" y="66" width="160" height="3" fill="#e8a548" />
        <path d="M136 33h48v4h-48zM132 28h4v9h-4zM184 28h4v9h-4z" fill="#e8a548" />
        <rect x="128" y="50" width="64" height="16" fill="#e8a548" />
        <rect x="130" y="52" width="60" height="12" fill="#2a1d14" />
        <path d="M138 55h8v5h-8zM152 55h16v2h-16zM152 59h16v2h-16zM174 55h8v5h-8z" fill="#ffd47a" />
        <path d="M142 76h36v6h9v8h7v12h3v48h-74v-48h3V90h7v-8h9z" fill="#b3392b" />
        {/* sau cửa: sân sáng đèn, tiên sinh ngồi đợi */}
        <g clipPath="url(#arch)">
          <rect x="128" y="80" width="64" height="70" fill="#8a4a2c" />
          <rect x="128" y="96" width="64" height="40" fill="#e89a45" />
          <rect className="glow" x="140" y="92" width="40" height="50" fill="#ffd47a" />
          <path d="M132 100h10v-4h36v4h10v4h-56z" fill="#5a2c22" />
          <Sprite rows={BACH_CAU} x={140} y={108} />
          <g className="door left">
            <rect x="128" y="80" width="32" height="70" fill="#6e2a20" />
            <rect x="158" y="80" width="2" height="70" fill="#3d150f" />
            {[96, 108, 120, 132].map((y) => [138, 148].map((x) => <rect key={`${x}-${y}`} x={x} y={y} width="3" height="3" fill="#e8a548" />))}
          </g>
          <g className="door right">
            <rect x="160" y="80" width="32" height="70" fill="#6e2a20" />
            <rect x="160" y="80" width="2" height="70" fill="#3d150f" />
            {[96, 108, 120, 132].map((y) => [169, 179].map((x) => <rect key={`${x}-${y}`} x={x} y={y} width="3" height="3" fill="#e8a548" />))}
          </g>
        </g>
        <Lamp x={106} y={76} delay={0} />
        <Lamp x={204} y={76} delay={1.1} />
        {/* trúc và hoa */}
        <g className="sway bamboo">
          {[[18, 54], [34, 38], [50, 70]].map(([x, y]) => (
            <g key={x}>
              <rect x={x} y={y} width="4" height={150 - y} fill="#4f7a45" />
              {[y + 16, y + 38, y + 60].map((k) => <rect key={k} x={x - 1} y={k} width="6" height="2" fill="#8bb06a" />)}
              <path d={`M${x + 4} ${y + 4}h8v2h4v2h-8v-2h-4zM${x} ${y + 20}h-8v2h-4v2h8v-2h4z`} fill="#6d9a55" />
            </g>
          ))}
        </g>
        <g className="sway blossom">
          <path d="M324 66h-16v4h-14v6h-14v6h-10v4h12v-4h12v-6h14v-5h16zM294 76V58h-3v20zM280 90v14h3V88z" fill="#3a2a1d" />
          {[[262, 86], [274, 76], [288, 56], [296, 68], [306, 60], [312, 70], [278, 102], [300, 52], [268, 78]].map(([x, y]) => (
            <g key={x}><rect x={x} y={y} width="7" height="7" fill="#f09aa6" /><rect x={x + 1} y={y + 1} width="2" height="2" fill="#ffd7dc" /><rect x={x + 3} y={y + 3} width="2" height="2" fill="#ffe08a" /></g>
          ))}
        </g>
        {/* sân và đường đá */}
        <rect x="-640" y="150" width="1600" height="18" fill="#24362c" />
        <path d="M140 150h40v6h10v6h10v6h-80v-6h10v-6h10z" fill="#928a74" />
        {[8, 30, 70, 96, 226, 252, 296].map((x) => <path key={x} d={`M${x} 150v-4h2v2h2v-4h2v6z`} fill="#4f7a45" />)}
        {/* thư đồng: nhún, chớp mắt, mấp máy khi nói */}
        <g className="boy">
          <Sprite rows={THU_DONG} x={96} y={114} />
          <g className="blink" fill="#e9c9a3"><rect x="108" y="126" width="2" height="2" /><rect x="118" y="126" width="2" height="2" /></g>
          <rect className="mouth" x="111" y="130" width="4" height="3" fill="#3d150f" />
        </g>
        <g className="pup"><Sprite rows={POODLE} x={196} y={140} /></g>
        {FIREFLIES.map(([x, y], i) => <rect key={x} className="firefly" style={{ animationDelay: `${i * -0.9}s` }} x={x} y={y} width="2" height="2" fill="#ffe08a" />)}
        {PETALS.map(([x, d]) => <rect key={x} className="petal" style={{ animationDelay: `${d}s` }} x={x} y="60" width="3" height="3" fill="#f6b3bd" />)}
        <rect className="flash" x="-640" y="-60" width="1600" height="228" fill="#ffe7b0" />
      </svg>
    </div>
  )
}
