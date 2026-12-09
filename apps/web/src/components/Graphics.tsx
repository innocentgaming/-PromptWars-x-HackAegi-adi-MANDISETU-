interface TrendPoint {
  id: string;
  marketName: string;
  modalPrice: number;
  minPrice: number;
  maxPrice: number;
  observationDate: string;
}

export function BrandEmblem() {
  return (
    <svg
      width="38"
      height="38"
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className="brand-emblem"
    >
      <rect
        x="2"
        y="2"
        width="36"
        height="36"
        rx="10"
        fill="#166534"
        stroke="#FDE047"
        strokeWidth="1.5"
      />
      <path
        d="M8 26C12 20 17 18 20 18C23 18 28 20 32 26"
        stroke="#FDE047"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M12 26V29M20 18V29M28 26V29"
        stroke="#BBF7D0"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path d="M20 9C17.5 11.5 17.5 15 20 17C22.5 15 22.5 11.5 20 9Z" fill="#FDE047" />
      <circle cx="13" cy="14" r="2" fill="#86EFAC" />
      <circle cx="27" cy="14" r="2" fill="#86EFAC" />
    </svg>
  );
}

export function HeroMandiIllustration() {
  return (
    <svg viewBox="0 0 360 230" fill="none" aria-hidden="true" className="hero-illustration">
      <rect
        x="8"
        y="8"
        width="344"
        height="214"
        rx="18"
        fill="rgba(255,255,255,0.08)"
        stroke="rgba(255,255,255,0.22)"
      />
      <path
        d="M32 162 L88 134 L144 144 L200 102 L256 112 L322 66"
        stroke="#FDE047"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M32 162 L88 134 L144 144 L200 102 L256 112 L322 66 L322 184 L32 184 Z"
        fill="rgba(253, 224, 71, 0.14)"
      />
      <circle cx="88" cy="134" r="5" fill="#FDE047" />
      <circle cx="200" cy="102" r="5" fill="#FDE047" />
      <circle cx="322" cy="66" r="6" fill="#BBF7D0" stroke="#14532D" strokeWidth="2" />

      <rect
        x="28"
        y="28"
        width="132"
        height="46"
        rx="10"
        fill="rgba(11, 46, 25, 0.72)"
        stroke="rgba(187, 247, 208, 0.35)"
      />
      <text
        x="40"
        y="48"
        fill="#BBF7D0"
        fontSize="11"
        fontWeight="600"
        fontFamily="system-ui, sans-serif"
      >
        NET REALIZATION
      </text>
      <text
        x="40"
        y="65"
        fill="#FFFFFF"
        fontSize="15"
        fontWeight="700"
        fontFamily="system-ui, sans-serif"
      >
        Gross - Transport
      </text>

      <rect
        x="200"
        y="144"
        width="132"
        height="54"
        rx="10"
        fill="rgba(11, 46, 25, 0.78)"
        stroke="rgba(253, 224, 71, 0.4)"
      />
      <circle cx="222" cy="171" r="8" fill="#86EFAC" />
      <circle cx="242" cy="171" r="8" fill="#FDE047" />
      <circle cx="262" cy="171" r="8" fill="#BAE6FD" />
      <text
        x="278"
        y="167"
        fill="#FFFFFF"
        fontSize="11"
        fontWeight="700"
        fontFamily="system-ui, sans-serif"
      >
        FPO
      </text>
      <text x="278" y="181" fill="#DCFCE7" fontSize="10" fontFamily="system-ui, sans-serif">
        Pool Lot
      </text>
    </svg>
  );
}

export function FeatureIcon({ variant }: { variant: 'mandi' | 'calculator' | 'fpo' }) {
  if (variant === 'mandi') {
    return (
      <span className="feature-icon-badge" aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <path
            d="M4 18V9L12 4L20 9V18"
            stroke="#166534"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M9 18V12H15V18"
            stroke="#D97706"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M3 18H21" stroke="#166534" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </span>
    );
  }
  if (variant === 'calculator') {
    return (
      <span className="feature-icon-badge" aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <rect x="5" y="3" width="14" height="18" rx="3" stroke="#166534" strokeWidth="2" />
          <path d="M8.5 7.5H15.5" stroke="#D97706" strokeWidth="2" strokeLinecap="round" />
          <circle cx="9" cy="12" r="1.2" fill="#166534" />
          <circle cx="12" cy="12" r="1.2" fill="#166534" />
          <circle cx="15" cy="12" r="1.2" fill="#166534" />
          <circle cx="9" cy="16" r="1.2" fill="#166534" />
          <path d="M12 16H15.5" stroke="#D97706" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </span>
    );
  }
  return (
    <span className="feature-icon-badge" aria-hidden="true">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <circle cx="8" cy="9" r="3" stroke="#166534" strokeWidth="2" />
        <circle cx="16" cy="9" r="3" stroke="#D97706" strokeWidth="2" />
        <path
          d="M3.5 19C3.5 16.2 5.5 14.5 8 14.5C10.5 14.5 12.5 16.2 12.5 19"
          stroke="#166534"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M13 14.8C14 14.5 15 14.5 16 14.5C18.5 14.5 20.5 16.2 20.5 19"
          stroke="#D97706"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

export function PriceTrendChart({ observations }: { observations: TrendPoint[] }) {
  if (observations.length < 2) return null;

  const sorted = [...observations].sort(
    (a, b) => new Date(a.observationDate).getTime() - new Date(b.observationDate).getTime(),
  );
  const prices = sorted.map((o) => o.modalPrice);
  const minVal = Math.min(...prices);
  const maxVal = Math.max(...prices);
  const span = Math.max(1, maxVal - minVal);

  const width = 640;
  const height = 180;
  const padX = 46;
  const padY = 20;
  const plotW = width - padX * 2;
  const plotH = height - padY * 2;

  const points = sorted.map((obs, idx) => {
    const x = padX + (idx / Math.max(1, sorted.length - 1)) * plotW;
    const y = padY + plotH - ((obs.modalPrice - minVal) / span) * plotH;
    return { x, y, obs };
  });

  const linePath = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${points[points.length - 1]!.x.toFixed(1)} ${(padY + plotH).toFixed(1)} L ${points[0]!.x.toFixed(1)} ${(padY + plotH).toFixed(1)} Z`;

  return (
    <div className="trend-chart-wrap">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="trend-chart-svg"
        role="img"
        aria-label={`Historical modal price chart across ${sorted.length} observations ranging from ₹${minVal} to ₹${maxVal}`}
      >
        <line
          x1={padX}
          y1={padY}
          x2={width - padX}
          y2={padY}
          stroke="#E5E7EB"
          strokeDasharray="4 4"
        />
        <line
          x1={padX}
          y1={padY + plotH / 2}
          x2={width - padX}
          y2={padY + plotH / 2}
          stroke="#E5E7EB"
          strokeDasharray="4 4"
        />
        <line x1={padX} y1={padY + plotH} x2={width - padX} y2={padY + plotH} stroke="#CBD5E1" />

        <text x="4" y={padY + 4} fill="#374151" fontSize="11" fontWeight="600">
          ₹{maxVal.toLocaleString('en-IN')}
        </text>
        <text x="4" y={padY + plotH + 4} fill="#374151" fontSize="11" fontWeight="600">
          ₹{minVal.toLocaleString('en-IN')}
        </text>

        <path d={areaPath} fill="rgba(22, 163, 74, 0.14)" />
        <path
          d={linePath}
          fill="none"
          stroke="#15803D"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {points.map((p) => (
          <g key={p.obs.id}>
            <circle cx={p.x} cy={p.y} r="4.5" fill="#15803D" stroke="#FFFFFF" strokeWidth="1.5">
              <title>
                {p.obs.marketName}: ₹{p.obs.modalPrice.toLocaleString('en-IN')} (
                {new Date(p.obs.observationDate).toLocaleDateString()})
              </title>
            </circle>
          </g>
        ))}
      </svg>
    </div>
  );
}
