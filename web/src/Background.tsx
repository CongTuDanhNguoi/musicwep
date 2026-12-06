import { LANTERN, runs } from './Pixel'

// Cảnh nền pixel: một ô = một đơn vị trong viewBox 160x120. Từ xa đến gần: sao, trăng, núi xa, sương,
// đình, núi giữa, núi gần, hiên gỗ, đèn lồng. Chỉ animate transform và opacity (xem styles.css).
const STARS: [number, number, boolean][] = [
  [12, 28, false], [28, 34, true], [44, 22, false], [60, 30, false], [74, 21, true], [86, 28, false],
  [104, 24, false], [116, 33, true], [130, 22, false], [144, 30, false], [18, 44, false], [38, 50, false],
  [66, 44, false], [112, 48, true], [140, 46, false], [152, 38, false], [8, 34, false], [96, 20, false],
]

// Đường núi: chiều cao mỗi cột là số nguyên, các cột liền nhau cùng cao được gộp thành một hình chữ nhật.
function ridge(base: number, amp: number, f1: number, f2: number, phase: number): { x: number; w: number; y: number }[] {
  const out: { x: number; w: number; y: number }[] = []
  for (let x = 0; x < 160; x++) {
    const y = Math.round(base - amp * (0.6 * Math.sin(x / f1 + phase) + 0.4 * Math.sin(x / f2 + phase * 2)))
    const last = out[out.length - 1]
    if (last && last.y === y) last.w++
    else out.push({ x, w: 1, y })
  }
  return out
}

function disk(cx: number, cy: number, r: number) {
  const out: { x: number; y: number; w: number }[] = []
  for (let dy = -r; dy <= r; dy++) {
    const half = Math.round(Math.sqrt(r * r - dy * dy + r * 0.4))
    out.push({ x: cx - half, y: cy + dy, w: half * 2 + 1 })
  }
  return out
}

function Mountains({ cls, base, amp, f1, f2, phase, fill, opacity }: { cls: string; base: number; amp: number; f1: number; f2: number; phase: number; fill: string; opacity?: number }) {
  return (
    <g className={cls} fill={fill} opacity={opacity}>
      {ridge(base, amp, f1, f2, phase).map((r, i) => (
        <rect key={i} x={r.x} y={r.y} width={r.w} height={120 - r.y} />
      ))}
    </g>
  )
}

function Lantern({ x, drop, delay, cls = '' }: { x: number; drop: number; delay: number; cls?: string }) {
  return (
    <g className={cls}>
      <g className="lantern" style={{ animationDelay: `${delay}s` }} transform={`translate(${x} 0)`}>
        <rect x="0" y="0" width="1" height={drop} fill="#4f5d3a" />
        <g className="glow" style={{ animationDelay: `${delay}s` }} fill="#e8a548" opacity="0.2">
          {disk(0, drop + 4, 6).map((d, i) => <rect key={i} x={d.x} y={d.y} width={d.w} height="1" />)}
        </g>
        <g transform={`translate(-2 ${drop})`}>
          {runs(LANTERN).map((r, i) => <rect key={i} x={r.x} y={r.y} width={r.w} height="1" fill={r.c} />)}
        </g>
      </g>
    </g>
  )
}

export function Background() {
  const roof = [0, 1, 2, 3, 4].map((i) => ({ x: 80 - (5 + i * 3), w: 10 + i * 6, y: 76 + i }))
  return (
    <svg className="bg" viewBox="0 0 160 120" preserveAspectRatio="xMidYMax slice" shapeRendering="crispEdges" aria-hidden="true" focusable="false">
      {STARS.map(([x, y, tw], i) => (
        <rect key={i} className={tw ? 'tw' : undefined} x={x} y={y} width="1" height="1" fill="#EFE3C8" opacity=".6" style={tw ? { animationDelay: `${i * 0.4}s` } : undefined} />
      ))}

      <g className="halo" fill="#EFE3C8" opacity=".06">
        {disk(98, 32, 13).map((d, i) => <rect key={i} x={d.x} y={d.y} width={d.w} height="1" />)}
      </g>
      <g fill="#EFE3C8">
        {disk(98, 32, 7).map((d, i) => <rect key={i} x={d.x} y={d.y} width={d.w} height="1" />)}
      </g>
      <g fill="#d9c9a3">
        <rect x="101" y="29" width="2" height="2" />
        <rect x="95" y="35" width="3" height="1" />
      </g>

      <Mountains cls="m3" base={72} amp={9} f1={7} f2={3.1} phase={0.4} fill="#1d2b2a" opacity={0.7} />
      <g className="mist a" fill="#EFE3C8" opacity=".07">
        <rect x="-60" y="74" width="60" height="3" />
        <rect x="20" y="78" width="70" height="2" />
        <rect x="110" y="74" width="80" height="3" />
        <rect x="200" y="78" width="60" height="2" />
      </g>

      <g fill="#0c1215">
        {roof.map((r, i) => <rect key={i} x={r.x} y={r.y} width={r.w} height="1" />)}
        <rect x="70" y="81" width="20" height="8" />
        <rect x="66" y="89" width="28" height="1" />
      </g>
      <rect x="73" y="83" width="14" height="4" fill="#E8A548" opacity=".55" />

      <Mountains cls="m2" base={92} amp={8} f1={9} f2={3.7} phase={1.7} fill="#162221" opacity={0.9} />
      <g className="mist b" fill="#EFE3C8" opacity=".06">
        <rect x="-40" y="92" width="70" height="2" />
        <rect x="50" y="95" width="60" height="2" />
        <rect x="130" y="92" width="80" height="2" />
      </g>
      <Mountains cls="m1" base={103} amp={4} f1={11} f2={4.3} phase={2.9} fill="#0f1a19" />

      <g fill="#241912">
        <rect x="0" y="110" width="160" height="10" />
        <rect x="0" y="100" width="160" height="2" />
        {[6, 38, 70, 102, 134].map((x) => <rect key={x} x={x} y="102" width="3" height="8" />)}
      </g>
      <g fill="#33231a">
        <rect x="0" y="110" width="160" height="1" />
        {[20, 52, 84, 116, 148].map((x) => <rect key={x} x={x} y="113" width="1" height="7" />)}
      </g>

      <Lantern x={62} drop={34} delay={0} />
      <Lantern x={100} drop={44} delay={1.2} />
      <Lantern x={132} drop={30} delay={2.1} cls="extra" />
    </svg>
  )
}
