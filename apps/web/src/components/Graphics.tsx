import { useState } from 'react';

interface TrendPoint {
  id: string;
  marketName: string;
  modalPrice: number;
  minPrice: number;
  maxPrice: number;
  observationDate: string;
}

interface MandiNode {
  marketId: string;
  marketName: string;
  district: string;
  distanceKm: number;
  verifiedModalPrice: number;
  estimatedNetRealization: number;
}

export function BrandEmblem() {
  return (
    <svg
      width="40"
      height="40"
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
        fill="#123B2A"
        stroke="#D5E8D3"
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
        stroke="#D5E8D3"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path d="M20 9C17.5 11.5 17.5 15 20 17C22.5 15 22.5 11.5 20 9Z" fill="#FDE047" />
      <circle cx="13" cy="14" r="2" fill="#D5E8D3" />
      <circle cx="27" cy="14" r="2" fill="#D5E8D3" />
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
        fill="rgba(213, 232, 211, 0.1)"
        stroke="rgba(213, 232, 211, 0.3)"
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
        fill="rgba(213, 232, 211, 0.18)"
      />
      <circle cx="88" cy="134" r="5" fill="#FDE047" />
      <circle cx="200" cy="102" r="5" fill="#FDE047" />
      <circle cx="322" cy="66" r="6" fill="#D5E8D3" stroke="#123B2A" strokeWidth="2" />

      <rect
        x="28"
        y="28"
        width="136"
        height="48"
        rx="10"
        fill="rgba(18, 59, 42, 0.85)"
        stroke="rgba(213, 232, 211, 0.45)"
      />
      <text
        x="40"
        y="48"
        fill="#D5E8D3"
        fontSize="11"
        fontWeight="700"
        fontFamily="system-ui, sans-serif"
      >
        NET REALIZATION
      </text>
      <text
        x="40"
        y="66"
        fill="#FFFFFF"
        fontSize="14"
        fontWeight="700"
        fontFamily="system-ui, sans-serif"
      >
        Gross - Transport
      </text>

      <rect
        x="196"
        y="144"
        width="136"
        height="54"
        rx="10"
        fill="rgba(18, 59, 42, 0.88)"
        stroke="rgba(253, 224, 71, 0.45)"
      />
      <circle cx="218" cy="171" r="8" fill="#D5E8D3" />
      <circle cx="238" cy="171" r="8" fill="#FDE047" />
      <circle cx="258" cy="171" r="8" fill="#BAE6FD" />
      <text
        x="276"
        y="167"
        fill="#FFFFFF"
        fontSize="11"
        fontWeight="700"
        fontFamily="system-ui, sans-serif"
      >
        FPO
      </text>
      <text x="276" y="182" fill="#D5E8D3" fontSize="10" fontFamily="system-ui, sans-serif">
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
            stroke="#123B2A"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M9 18V12H15V18"
            stroke="#593B0B"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M3 18H21" stroke="#123B2A" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </span>
    );
  }
  if (variant === 'calculator') {
    return (
      <span className="feature-icon-badge" aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
          <rect x="5" y="3" width="14" height="18" rx="3" stroke="#123B2A" strokeWidth="2" />
          <path d="M8.5 7.5H15.5" stroke="#593B0B" strokeWidth="2" strokeLinecap="round" />
          <circle cx="9" cy="12" r="1.2" fill="#123B2A" />
          <circle cx="12" cy="12" r="1.2" fill="#123B2A" />
          <circle cx="15" cy="12" r="1.2" fill="#123B2A" />
          <circle cx="9" cy="16" r="1.2" fill="#123B2A" />
          <path d="M12 16H15.5" stroke="#593B0B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </span>
    );
  }
  return (
    <span className="feature-icon-badge" aria-hidden="true">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <circle cx="8" cy="9" r="3" stroke="#123B2A" strokeWidth="2" />
        <circle cx="16" cy="9" r="3" stroke="#593B0B" strokeWidth="2" />
        <path
          d="M3.5 19C3.5 16.2 5.5 14.5 8 14.5C10.5 14.5 12.5 16.2 12.5 19"
          stroke="#123B2A"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M13 14.8C14 14.5 15 14.5 16 14.5C18.5 14.5 20.5 16.2 20.5 19"
          stroke="#593B0B"
          strokeWidth="2"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

export function PriceTrendChart({ observations }: { observations: TrendPoint[] }) {
  const [windowMode, setWindowMode] = useState<'7D' | '30D'>('30D');
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  if (observations.length < 2) return null;

  const sortedAll = [...observations].sort(
    (a, b) => new Date(a.observationDate).getTime() - new Date(b.observationDate).getTime(),
  );
  const sorted = windowMode === '7D' && sortedAll.length > 7 ? sortedAll.slice(-7) : sortedAll;

  const prices = sorted.map((o) => o.modalPrice);
  const minVal = Math.min(...prices);
  const maxVal = Math.max(...prices);
  const span = Math.max(1, maxVal - minVal);

  const width = 640;
  const height = 190;
  const padX = 54;
  const padY = 22;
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
  const activePoint = activeIdx !== null ? points[activeIdx] : points[points.length - 1];

  return (
    <div className="trend-chart-wrap">
      <div className="trend-chart-toolbar">
        <span className="trend-legend">
          Modal Price (₹ / Quintal) ·{' '}
          {activePoint && (
            <strong>
              {activePoint.obs.marketName}: ₹{activePoint.obs.modalPrice.toLocaleString('en-IN')} (
              {new Date(activePoint.obs.observationDate).toLocaleDateString()})
            </strong>
          )}
        </span>
        <div className="window-toggle" role="group" aria-label="Trend Time Window">
          <button
            type="button"
            className={windowMode === '7D' ? 'window-btn active' : 'window-btn'}
            onClick={() => {
              setWindowMode('7D');
              setActiveIdx(null);
            }}
          >
            7D
          </button>
          <button
            type="button"
            className={windowMode === '30D' ? 'window-btn active' : 'window-btn'}
            onClick={() => {
              setWindowMode('30D');
              setActiveIdx(null);
            }}
          >
            30D
          </button>
        </div>
      </div>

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
          stroke="#E2E8F0"
          strokeDasharray="4 4"
        />
        <line
          x1={padX}
          y1={padY + plotH / 2}
          x2={width - padX}
          y2={padY + plotH / 2}
          stroke="#E2E8F0"
          strokeDasharray="4 4"
        />
        <line x1={padX} y1={padY + plotH} x2={width - padX} y2={padY + plotH} stroke="#CBD5E1" />

        <text x="4" y={padY + 4} fill="#374151" fontSize="11" fontWeight="600">
          ₹{maxVal.toLocaleString('en-IN')}
        </text>
        <text x="4" y={padY + plotH + 4} fill="#374151" fontSize="11" fontWeight="600">
          ₹{minVal.toLocaleString('en-IN')}
        </text>

        <path d={areaPath} fill="rgba(18, 59, 42, 0.12)" />
        <path
          d={linePath}
          fill="none"
          stroke="#123B2A"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {points.map((p, idx) => (
          <circle
            key={p.obs.id}
            cx={p.x}
            cy={p.y}
            r={activeIdx === idx ? 6.5 : 4.5}
            fill={activeIdx === idx ? '#593B0B' : '#123B2A'}
            stroke="#FFFFFF"
            strokeWidth="1.5"
            style={{ cursor: 'pointer' }}
            onMouseEnter={() => setActiveIdx(idx)}
            onClick={() => setActiveIdx(idx)}
          >
            <title>
              {p.obs.marketName}: ₹{p.obs.modalPrice.toLocaleString('en-IN')} (
              {new Date(p.obs.observationDate).toLocaleDateString()})
            </title>
          </circle>
        ))}
      </svg>
    </div>
  );
}

export function NetRealizationGraphic({
  marketName,
  grossRevenue,
  totalDeductions,
  estimatedNet,
}: {
  marketName: string;
  grossRevenue: number;
  totalDeductions: number;
  estimatedNet: number;
}) {
  const safeGross = Math.max(1, grossRevenue);
  const netPct = Math.max(0, Math.min(100, Math.round((estimatedNet / safeGross) * 100)));
  const dedPct = Math.max(0, 100 - netPct);

  return (
    <div className="waterfall-card" aria-label={`Net Realization Breakdown for ${marketName}`}>
      <div className="waterfall-head">
        <strong>Top Market Breakdown: {marketName}</strong>
        <span>Net retention: {netPct}% of gross</span>
      </div>
      <div className="waterfall-bar">
        <div
          className="waterfall-seg net"
          style={{ width: `${netPct}%` }}
          title={`Estimated Net: ₹${estimatedNet.toLocaleString('en-IN')}`}
        />
        <div
          className="waterfall-seg ded"
          style={{ width: `${dedPct}%` }}
          title={`Deductions: ₹${totalDeductions.toLocaleString('en-IN')}`}
        />
      </div>
      <div className="waterfall-legend">
        <span>
          <i className="dot net" /> Net: ₹{estimatedNet.toLocaleString('en-IN')}
        </span>
        <span>
          <i className="dot ded" /> Transport &amp; Handling: -₹
          {totalDeductions.toLocaleString('en-IN')}
        </span>
        <span>Gross: ₹{grossRevenue.toLocaleString('en-IN')}</span>
      </div>
    </div>
  );
}

export function MandiNetworkGraphic({ nodes }: { nodes: MandiNode[] }) {
  if (nodes.length === 0) return null;
  const display = nodes.slice(0, 5);
  const maxDist = Math.max(10, ...display.map((n) => n.distanceKm));

  return (
    <div className="mandi-network-wrap">
      <div className="waterfall-head">
        <strong>Nearby Mandi Distance &amp; Price Map</strong>
        <span>{display.length} active markets compared</span>
      </div>
      <svg
        viewBox="0 0 640 150"
        className="trend-chart-svg"
        role="img"
        aria-label={`Regional mandi distance map showing ${display.map((d) => `${d.marketName} at ${d.distanceKm} km`).join(', ')}`}
      >
        <line
          x1="70"
          y1="75"
          x2="590"
          y2="75"
          stroke="#D5E8D3"
          strokeWidth="3"
          strokeDasharray="5 5"
        />
        <circle cx="70" cy="75" r="22" fill="#123B2A" />
        <text x="70" y="79" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700">
          FARM
        </text>
        {display.map((node, idx) => {
          const x = 155 + (node.distanceKm / maxDist) * 410;
          const y = idx % 2 === 0 ? 44 : 108;
          return (
            <g key={node.marketId}>
              <line x1="92" y1="75" x2={x} y2={y} stroke="#94A3B8" strokeWidth="1.5" />
              <circle
                cx={x}
                cy={y}
                r="8"
                fill={idx === 0 ? '#593B0B' : '#123B2A'}
                stroke="#FFFFFF"
                strokeWidth="2"
              />
              <text
                x={x}
                y={y - 13}
                textAnchor="middle"
                fill="#123B2A"
                fontSize="11"
                fontWeight="700"
              >
                {node.marketName.replace(' APMC', '')} ({node.distanceKm} km)
              </text>
              <text
                x={x}
                y={y + 21}
                textAnchor="middle"
                fill="#593B0B"
                fontSize="10"
                fontWeight="600"
              >
                ₹{node.verifiedModalPrice.toLocaleString('en-IN')}/Qtl
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

const ORDER_STEPS = ['CREATED', 'CONFIRMED', 'IN_TRANSIT', 'DELIVERED', 'COMPLETED'];

export function OrderTimelineStepper({ status }: { status: string }) {
  const isException = ['CANCELLED', 'REJECTED', 'DISPUTED'].includes(status);
  const currentIdx = ORDER_STEPS.indexOf(status);

  return (
    <div className="order-stepper" aria-label={`Order status: ${status}`}>
      {ORDER_STEPS.map((step, idx) => {
        const done = !isException && currentIdx >= idx;
        return (
          <div key={step} className={done ? 'order-step done' : 'order-step'}>
            <span className="order-step-dot" aria-hidden="true" />
            <span className="order-step-label">{step.replace('_', ' ')}</span>
          </div>
        );
      })}
      {isException && <span className="order-exception-pill">{status}</span>}
    </div>
  );
}
