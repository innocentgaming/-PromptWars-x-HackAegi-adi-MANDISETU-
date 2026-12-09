import type { DataProvenance } from '@mandisetu/shared';
import { useTranslation } from 'react-i18next';

interface ProvenanceBadgeProps {
  type: DataProvenance;
}

const STYLE_MAP: Record<DataProvenance, { bg: string; color: string; key: string }> = {
  VERIFIED_MARKET_DATA: { bg: '#dcfce7', color: '#166534', key: 'provenance.verified' },
  ESTIMATED_CALCULATION: { bg: '#fef3c7', color: '#92400e', key: 'provenance.estimated' },
  AI_ADVISORY: { bg: '#e0e7ff', color: '#3730a3', key: 'provenance.ai' },
};

export function ProvenanceBadge({ type }: ProvenanceBadgeProps) {
  const { t } = useTranslation();
  const cfg = STYLE_MAP[type];

  return (
    <span
      style={{
        display: 'inline-block',
        padding: '0.2rem 0.6rem',
        borderRadius: '999px',
        fontSize: '0.75rem',
        fontWeight: 600,
        backgroundColor: cfg.bg,
        color: cfg.color,
      }}
    >
      {t(cfg.key)}
    </span>
  );
}
