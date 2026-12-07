// Người canh cổng đứng ở gần: tranh pixel sinh bởi tools/ve_thi_nu.py, thêm chớp mắt, mấp máy môi và đèn lồng.
// Toạ độ mắt, môi khớp với lưới 128 x 200 trong script; chuyển động nằm ở styles.css (.attendant ...).
import lantern from './art/den-long.png'
import lady from './art/thi-nu.png'

export function Attendant({ talking }: { talking: boolean }) {
  return (
    <svg className="attendant" data-talking={talking ? '' : undefined} viewBox="-12 0 140 200" shapeRendering="crispEdges" role="img" aria-label="Thư đồng áo xanh, tay cầm đèn lồng">
      <ellipse className="halo" cx="3" cy="104" rx="24" ry="26" fill="#ffb454" />
      <g className="body">
        <image href={lady} width="128" height="200" />
        <g className="blink">
          {[50, 68].map((x) => (
            <g key={x}>
              <rect x={x} y="34" width="10" height="10" fill="#fce7dc" />
              <path d={`M${x} 39h2v1h6v-1h2v1h-2v1H${x + 2}v-1h-2z`} fill="#1c1228" />
            </g>
          ))}
        </g>
        <path className="mouth" d="M62 49h4v1h-1v2h-2v-2h-1z" fill="#7a1a2c" />
        {/* cán đèn đưa ra từ hai bàn tay */}
        <path d="M56 102h-6v-2h-8v-2h-8v-2h-8v-2h-8v-2h-8v-2h-7v-3h8v2h8v2h8v2h8v2h8v2h8v2h6z" fill="#8d6a45" />
        <g className="held">
          <image href={lantern} x="-8" y="89" width="22" height="40" />
        </g>
      </g>
    </svg>
  )
}
