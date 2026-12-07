import { BACH_CAU, LANTERN, POODLE, runs } from './Pixel'

// Dải tranh đầu mỗi trang. Chuyển động chỉ dùng transform/opacity (xem styles.css);
// nốt nhạc chỉ bay khi đang phát (:root[data-playing]).
export type SceneKind = 'explore' | 'library' | 'history' | 'upload'

function Sprite({ rows, x, y, s = 1 }: { rows: string[]; x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {runs(rows).map((r, i) => <rect key={i} x={r.x} y={r.y} width={r.w} height="1" fill={r.c} />)}
    </g>
  )
}

const WIDE = [-640, -320, 0, 320, 640]

// Thuyền trên hồ trăng.
function Lake() {
  return (
    <>
      <rect x="-640" y="66" width="1600" height="30" fill="#1d3550" />
      {[[40, 74], [96, 84], [150, 72], [214, 88], [262, 76], [300, 86]].map(([x, y], i) => (
        <rect key={x} className="ripple" style={{ animationDelay: `${i * -0.8}s` }} x={x} y={y} width="16" height="1" fill="#8fb0d0" />
      ))}
      <g className="bobbing">
        <path d="M128 70h64v4h-6v4h-52v-4h-6z" fill="#6b4630" />
        <rect x="140" y="58" width="30" height="12" fill="#5a3a28" />
        <path d="M134 56h4v-4h8v-3h18v3h8v4h4v2h-42z" fill="#2f4a3a" />
        <rect className="glow" x="148" y="61" width="12" height="9" fill="#ffd47a" />
        <rect x="180" y="52" width="1" height="18" fill="#c9bd9f" />
        <Sprite rows={LANTERN} x={181} y={54} />
      </g>
    </>
  )
}

// Hiên nhà của Bạch Câu và chú chó.
function Porch() {
  return (
    <>
      <rect x="-640" y="78" width="1600" height="18" fill="#33231a" />
      <rect x="-640" y="78" width="1600" height="2" fill="#8d6a45" />
      {[96, 220].map((x) => <rect key={x} x={x} y="0" width="5" height="78" fill="#7a2e24" />)}
      <g className="bobbing"><Sprite rows={BACH_CAU} x={136} y={37} s={2} /></g>
      <g className="bobbing" style={{ animationDelay: '-0.7s' }}><Sprite rows={POODLE} x={180} y={62} s={2} /></g>
      <rect x="112" y="68" width="18" height="3" fill="#8d6a45" /><rect x="115" y="71" width="3" height="7" fill="#5a3a28" /><rect x="124" y="71" width="3" height="7" fill="#5a3a28" />
      <rect x="118" y="63" width="6" height="5" fill="#efe3c8" />
      {[0, 1.2, 2.4].map((d) => <rect key={d} className="smoke" style={{ animationDelay: `${d}s` }} x="120" y="58" width="2" height="3" fill="#d9d3c4" />)}
      <g className="sway"><rect x="210" y="0" width="1" height="20" fill="#c9bd9f" /><Sprite rows={LANTERN} x={205} y={20} s={2} /></g>
    </>
  )
}

// Hạc bay dưới trăng.
function Cranes() {
  return (
    <>
      <g transform="translate(90 0)">
        <path d="M150 12h20v4h6v6h4v20h-4v6h-6v4h-20v-4h-6v-6h-4V22h4v-6h6z" fill="#f6ecd3" />
        <rect x="152" y="24" width="7" height="5" fill="#e2d3ab" /><rect x="163" y="40" width="5" height="4" fill="#e2d3ab" />
      </g>
      {[[34, 0, 0], [58, -5, 1], [22, -11, 2]].map(([y, d, k]) => (
        <g key={k} className="fly" style={{ animationDelay: `${d}s` }}>
          <path d={`M0 ${y}h4v1h10v-1h3v2h-3v1H4v-1H0z`} fill="#efe6d2" />
          <rect x="17" y={y} width="2" height="1" fill="#b3392b" />
          <path className="wing up" d={`M5 ${y}v-3h2v-3h3v-2h2v8z`} fill="#efe6d2" />
          <path className="wing down" d={`M5 ${y + 3}v3h2v3h3v2h2v-8z`} fill="#d9d3c4" />
        </g>
      ))}
      {WIDE.map((x) => <path key={x} transform={`translate(${x} 0)`} d="M0 96V80h30v-6h18v-6h16v6h14v8h50v-6h24v-8h20v8h22v8h60v-6h24v-4h18v6h24v16z" fill="#162434" />)}
    </>
  )
}

// Thả đèn trời: đăng bài là gửi một ngọn đèn đi.
function SkyLanterns() {
  return (
    <>
      {[[30, 0], [78, -3.5], [118, -7], [162, -1.8], [204, -5.2], [246, -8.4], [292, -2.6]].map(([x, d]) => (
        <g key={x} className="rise" style={{ animationDelay: `${d}s` }}>
          <rect x={x - 3} y="86" width="18" height="18" fill="#ffb454" opacity="0.18" />
          <path d={`M${x + 2} 88h8v2h2v9h-2v3H${x + 2}v-3h-2v-9h2z`} fill="#e8703c" />
          <rect className="glow" x={x + 3} y="93" width="6" height="8" fill="#ffd47a" />
        </g>
      ))}
      {WIDE.map((x) => <path key={x} transform={`translate(${x} 0)`} d="M0 96V84h24v-4h30v4h20v4h40v-8h12v-6h24v6h14v8h46v-4h30v-4h26v8h34v-4h20v12z" fill="#162434" />)}
    </>
  )
}

const ART = { explore: Lake, library: Porch, history: Cranes, upload: SkyLanterns }

export function PageScene({ kind, title }: { kind: SceneKind; title: string }) {
  const Art = ART[kind]
  return (
    <div className="scene page" aria-hidden="true">
      <svg viewBox="0 0 320 96" preserveAspectRatio="xMidYMax meet" shapeRendering="crispEdges">
        <rect x="-640" y="-40" width="1600" height="136" fill="#17233c" />
        <rect x="-640" y="44" width="1600" height="52" fill="#22345a" />
        {[[18, 10], [66, 24], [110, 8], [204, 20], [246, 6], [300, 28], [-40, 16], [362, 12]].map(([x, y], i) => (
          <rect key={x} className="twinkle" style={{ animationDelay: `${(i % 5) * 0.7}s` }} x={x} y={y} width="2" height="2" fill="#f6ecd3" />
        ))}
        {kind !== 'history' && <path d="M270 10h10v2h3v3h2v10h-2v3h-3v2h-10v-2h-3v-3h-2V15h2v-3h3z" fill="#f6ecd3" />}
        <path className="drift" d="M30 30h22v-4h16v4h18v4H30z" fill="#6c7da3" opacity="0.4" />
        <path className="drift slow" d="M196 38h28v-3h20v3h26v4h-74z" fill="#6c7da3" opacity="0.35" />
        <Art />
        {[[88, 0], [200, -1.1], [232, -2.3]].map(([x, d]) => (
          <path key={x} className="note" style={{ animationDelay: `${d}s` }} d={`M${x} 63h5v4h-5zM${x + 4} 52h1v12h-1zM${x + 5} 52h2v2h2v4h-2v-2h-2z`} fill="#ffd47a" />
        ))}
      </svg>
      <p className="page-title">{title}</p>
    </div>
  )
}
