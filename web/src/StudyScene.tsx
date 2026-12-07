// Cảnh Thư phòng: tranh pixel tự vẽ bằng khối vuông. Chuyển động chỉ dùng transform/opacity (xem styles.css).

// Ngôi nhà nhỏ ở góc trên bên phải: lối vào Thư phòng.
export function HouseMark() {
  return (
    <svg viewBox="0 0 24 20" width="36" height="30" shapeRendering="crispEdges" aria-hidden="true">
      <path d="M11 1h2v2h3v2h3v2h3V5h1v4H1V5h1v2h3V5h3V3h3z" fill="#4f7a62" />
      <rect x="2" y="9" width="20" height="1" fill="#e8a548" />
      <rect x="4" y="10" width="16" height="8" fill="#6b4630" />
      <rect x="5" y="10" width="1" height="8" fill="#b3392b" />
      <rect x="18" y="10" width="1" height="8" fill="#b3392b" />
      <rect className="glow" x="7" y="11" width="4" height="4" fill="#ffd47a" />
      <rect x="9" y="11" width="1" height="4" fill="#6b4630" />
      <rect x="13" y="12" width="4" height="6" fill="#2a1d14" />
      <g className="sway"><rect x="2" y="10" width="1" height="1" fill="#8d7a55" /><rect x="1" y="11" width="3" height="3" fill="#d9503c" /></g>
      <rect x="2" y="18" width="20" height="2" fill="#8d7a55" />
    </svg>
  )
}

const STARS = [[14, 12], [38, 30], [66, 9], [97, 22], [121, 8], [150, 26], [236, 14], [262, 34], [306, 10], [201, 7]]
const PETALS = [[190, 0], [214, 2.4], [238, 5.1], [262, 1.3], [286, 3.8], [304, 6.4], [176, 7.7]]

function Lantern({ x, delay }: { x: number; delay: number }) {
  return (
    <g className="sway" style={{ animationDelay: `${delay}s` }}>
      <rect x={x + 3} y="62" width="1" height="6" fill="#c9bd9f" />
      <rect className="glow" x={x - 3} y="65" width="13" height="16" fill="#ffb454" opacity="0.18" />
      <rect x={x + 1} y="68" width="5" height="2" fill="#e8a548" />
      <rect x={x} y="70" width="7" height="7" fill="#d9503c" />
      <rect className="glow" x={x + 2} y="71" width="3" height="5" fill="#ffc36b" />
      <rect x={x + 1} y="77" width="5" height="2" fill="#e8a548" />
      <rect x={x + 3} y="79" width="1" height="4" fill="#e8a548" />
    </g>
  )
}

export function StudyScene() {
  return (
    <div className="scene">
      <svg viewBox="0 -32 320 160" preserveAspectRatio="xMidYMax meet" shapeRendering="crispEdges" aria-hidden="true">
        {/* trời và đất vẽ rộng hơn khung, để màn hình ngang không bị cắt mái hay hở hai bên */}
        <rect x="-640" y="-32" width="1600" height="160" fill="#131b2e" />
        <rect x="-640" y="40" width="1600" height="30" fill="#1a2540" />
        <rect x="-640" y="70" width="1600" height="58" fill="#22304d" />
        {STARS.map(([x, y], i) => <rect key={x} className="twinkle" style={{ animationDelay: `${(i % 5) * 0.7}s` }} x={x} y={y} width="2" height="2" fill="#f6ecd3" />)}
        {/* trăng */}
        <path d="M40 14h16v4h4v4h4v16h-4v4h-4v4H40v-4h-4v-4h-4V22h4v-4h4z" fill="#f6ecd3" />
        <rect x="42" y="24" width="6" height="4" fill="#e2d3ab" /><rect x="50" y="34" width="4" height="4" fill="#e2d3ab" />
        <path className="drift" d="M20 36h28v-4h18v4h20v4H20z" fill="#4a5b80" opacity="0.7" />
        {/* núi sương */}
        {[-640, -320, 0, 320, 640].map((x) => <path key={x} transform={`translate(${x} 0)`} d="M0 100V78h14v-8h12v-8h12v8h14v8h16v8h20V76h14v-10h16v10h18v10h30v-8h18v-12h14v-8h12v8h14v12h20v10h24V74h20v-8h16v8h16v8h10v18z" fill="#2c3d5c" />)}
        <path className="drift slow" d="M0 90h40v-3h50v3h30v4H0zM190 86h46v-3h30v3h54v5H190z" fill="#6c7da3" opacity="0.35" />
        {/* thư phòng */}
        <rect x="104" y="108" width="136" height="6" fill="#8d7a55" />
        <rect x="112" y="102" width="120" height="6" fill="#a8936a" />
        <rect x="120" y="60" width="104" height="42" fill="#5a3a28" />
        {[122, 148, 192, 218].map((x) => <rect key={x} x={x} y="60" width="4" height="42" fill="#a33a2c" />)}
        {[130, 198].map((x) => (
          <g key={x}>
            <rect x={x} y="70" width="16" height="22" fill="#2a1d14" />
            <rect className="glow" x={x + 2} y="72" width="12" height="18" fill="#ffd47a" />
            <rect x={x + 7} y="72" width="2" height="18" fill="#5a3a28" />
            <rect x={x + 2} y="78" width="12" height="1" fill="#5a3a28" /><rect x={x + 2} y="84" width="12" height="1" fill="#5a3a28" />
          </g>
        ))}
        <rect x="158" y="68" width="28" height="34" fill="#2a1d14" />
        <rect className="glow" x="161" y="71" width="22" height="31" fill="#e89a45" />
        {/* kệ sách thấy qua cửa */}
        <rect x="161" y="82" width="22" height="2" fill="#5a3a28" /><rect x="161" y="93" width="22" height="2" fill="#5a3a28" />
        {[[163, '#7a2e24'], [166, '#2f4a3a'], [169, '#2c3d5c'], [174, '#7a2e24'], [178, '#2f4a3a']].map(([x, c]) => (
          <g key={x}><rect x={x} y="75" width="2" height="7" fill={c as string} /><rect x={(x as number) + 1} y="86" width="2" height="7" fill={c as string} /></g>
        ))}
        {/* mái cong */}
        <path d="M92 52h6v4h10v-6h14v-6h16v-6h20v-4h28v4h20v6h16v6h14v6h10v-4h6v10h-8v4H100v-4h-8z" fill="#2f4a3a" />
        <path d="M100 62h144v3H100z" fill="#e8a548" />
        <path d="M156 30h32v4h-32zM152 26h4v8h-4zM188 26h4v8h-4z" fill="#e8a548" />
        {[112, 126, 140, 154, 168, 182, 196, 210, 224].map((x) => <rect key={x} x={x} y="52" width="2" height="10" fill="#3d604b" />)}
        <rect x="152" y="53" width="40" height="9" fill="#2a1d14" />
        <path d="M158 56h6v3h-6zM168 55h8v2h-8zM168 58h8v2h-8zM180 56h6v3h-6z" fill="#e8a548" />
        <Lantern x={106} delay={0} />
        <Lantern x={231} delay={1.1} />
        {/* trúc */}
        <g className="sway bamboo">
          {[[12, 52], [24, 40], [37, 62]].map(([x, y]) => (
            <g key={x}>
              <rect x={x} y={y} width="4" height={116 - y} fill="#4f7a45" />
              {[y + 14, y + 32, y + 50].map((k) => <rect key={k} x={x - 1} y={k} width="6" height="2" fill="#8bb06a" />)}
              <path d={`M${x + 4} ${y + 4}h8v2h4v2h-8v-2h-4zM${x} ${y + 18}h-8v2h-4v2h8v-2h4z`} fill="#6d9a55" />
            </g>
          ))}
        </g>
        {/* cành mai */}
        <path d="M320 40h-12v4h-12v6h-12v4h-8v3h10v-3h10v-4h12v-4h12zM296 50v-12h-3v14z" fill="#3a2a1d" />
        {[[272, 52], [286, 46], [292, 34], [300, 40], [310, 36], [282, 56]].map(([x, y]) => (
          <g key={x}><rect x={x} y={y} width="6" height="6" fill="#e8929a" /><rect x={x + 2} y={y + 2} width="2" height="2" fill="#ffe0b0" /></g>
        ))}
        {PETALS.map(([x, d]) => <rect key={x} className="petal" style={{ animationDelay: `${d}s` }} x={x} y="40" width="3" height="3" fill="#f0a8b0" />)}
        {/* lư hương */}
        <rect x="256" y="104" width="14" height="8" fill="#b8863b" /><rect x="258" y="101" width="10" height="3" fill="#e8a548" />
        {[0, 1.2, 2.4].map((d) => <rect key={d} className="smoke" style={{ animationDelay: `${d}s` }} x="262" y="96" width="3" height="4" fill="#d9d3c4" />)}
        <rect x="-640" y="112" width="1600" height="16" fill="#1c2a22" />
        {[-640, -320, 0, 320, 640].map((x) => <path key={x} transform={`translate(${x} 0)`} d="M0 112h60v3h40v-3h50v3h60v-3h60v3h50v-3z" fill="#34492f" />)}
        <path d="M166 112h12v5h6v5h6v6h-36v-6h6v-5h6z" fill="#6c6350" />
      </svg>
      <div className="scene-title">
        <h2>Thư phòng</h2>
        <p>Đốt hương, mở sách, nghe người kể chuyện</p>
      </div>
    </div>
  )
}
