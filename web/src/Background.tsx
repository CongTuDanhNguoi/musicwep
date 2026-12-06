// Nền tự dựng, nhiều lớp từ xa đến gần: sao, trăng và quầng sáng, núi xa, sương, đình, núi giữa, sương, núi gần, đèn lồng.
// Chỉ animate transform và opacity. prefers-reduced-motion tắt hết chuyển động (xem styles.css).
const STARS: [number, number, boolean][] = [
  [60, 40, false], [140, 90, true], [220, 30, false], [300, 70, false], [370, 25, true], [430, 60, false],
  [520, 35, false], [580, 85, true], [650, 30, false], [720, 70, false], [90, 140, false], [190, 170, false],
  [330, 140, true], [560, 160, false], [700, 150, false], [760, 110, false], [40, 90, false], [480, 20, false],
]

function Lantern({ x, y, s, delay, cls = '' }: { x: number; y: number; s: number; delay: number; cls?: string }) {
  return (
    <g className={cls} transform={`translate(${x} ${y}) scale(${s})`}>
      <g className="lantern" style={{ animationDelay: `${delay}s` }}>
        <line x1="0" y1="-200" x2="0" y2="18" stroke="#4f5d3a" strokeWidth="1.5" />
        <circle className="glow" cx="0" cy="40" r="34" fill="#e8a548" opacity="0.18" style={{ animationDelay: `${delay}s` }} />
        <rect x="-14" y="18" width="28" height="36" rx="10" fill="#b3392b" stroke="#e8a548" strokeOpacity="0.5" />
        <rect x="-14" y="18" width="28" height="5" rx="2" fill="#7a2218" />
        <rect x="-14" y="49" width="28" height="5" rx="2" fill="#7a2218" />
        <line x1="0" y1="54" x2="0" y2="68" stroke="#e8a548" strokeWidth="2" />
        <path d="M-4 68h8l-1 10h-6z" fill="#e8a548" opacity="0.85" />
      </g>
    </g>
  )
}

export function Background() {
  return (
    <svg className="bg" viewBox="0 0 800 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="halo">
          <stop offset="0" stopColor="#EFE3C8" stopOpacity=".30" />
          <stop offset=".45" stopColor="#EFE3C8" stopOpacity=".08" />
          <stop offset="1" stopColor="#EFE3C8" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="mist" x1="0" x2="1">
          <stop offset="0" stopColor="#EFE3C8" stopOpacity="0" />
          <stop offset=".5" stopColor="#EFE3C8" stopOpacity=".10" />
          <stop offset="1" stopColor="#EFE3C8" stopOpacity="0" />
        </linearGradient>
      </defs>

      {STARS.map(([x, y, tw], i) => (
        <circle key={i} className={tw ? 'tw' : undefined} cx={x} cy={y} r="1" fill="#EFE3C8" opacity=".5" style={tw ? { animationDelay: `${i * 0.4}s` } : undefined} />
      ))}

      <circle className="halo" cx="505" cy="62" r="170" fill="url(#halo)" />
      <circle cx="505" cy="62" r="34" fill="#EFE3C8" />
      <circle cx="517" cy="54" r="6" fill="#d9c9a3" />

      <path className="m3" d="M0 400 C90 330 150 380 240 320 S400 360 470 300 S650 350 800 330 V600 H0Z" fill="#1d2b2a" opacity=".55" />
      <rect className="mist a" x="-400" y="380" width="1600" height="90" fill="url(#mist)" />

      <g transform="translate(400 398)" fill="#0c1215">
        <path d="M-46 -4 Q-30 -6 -24 -22 H24 Q30 -6 46 -4 Q30 -14 0 -34 Q-30 -14 -46 -4Z" />
        <rect x="-22" y="-22" width="44" height="22" />
        <rect x="-30" y="0" width="60" height="4" />
        <rect x="-20" y="-16" width="40" height="10" fill="#E8A548" opacity=".55" />
      </g>

      <path className="m2" d="M0 470 C120 410 200 460 320 410 S520 450 640 405 S760 430 800 420 V600 H0Z" fill="#162221" opacity=".85" />
      <rect className="mist b" x="-400" y="450" width="1600" height="80" fill="url(#mist)" />
      <path className="m1" d="M0 545 C140 500 260 540 400 505 S660 530 800 515 V600 H0Z" fill="#0f1a19" />

      <Lantern x={300} y={150} s={1} delay={0} />
      <Lantern x={500} y={130} s={0.85} delay={1.2} />
      <Lantern x={640} y={170} s={0.6} delay={2.1} cls="extra" />
    </svg>
  )
}
