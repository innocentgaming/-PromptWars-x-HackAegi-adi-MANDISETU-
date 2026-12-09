import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { FeatureIcon, HeroMandiIllustration } from '../components/Graphics';
import { ProvenanceBadge } from '../components/ProvenanceBadge';
import { StatusBox } from '../components/StatusBox';
import { apiFetch } from '../lib/apiClient';

interface MarketPriceRow {
  id: string;
  grade: string;
  unit: string;
  minPrice: number;
  maxPrice: number;
  modalPrice: number;
  observationDate: string;
  sourceName: string;
  isVerified?: boolean;
  market: { name: string; district: string; state: string };
  commodity: { name: string };
}

export function LandingPage() {
  const { t } = useTranslation();
  const [prices, setPrices] = useState<MarketPriceRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSnapshot = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ items: MarketPriceRow[] }>('/market-prices?limit=6');
      setPrices(res.data.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load market snapshot');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSnapshot();
  }, [loadSnapshot]);

  return (
    <div className="page-stack">
      <section className="hero-card">
        <div className="hero-grid">
          <div className="hero-copy">
            <span className="hero-eyebrow">AGMARKNET · FPO Collective · Gemini AI</span>
            <h2>{t('landing.heroTitle')}</h2>
            <p>{t('landing.heroBody')}</p>
            <div className="hero-actions">
              <Link to="/farmer" className="btn-light">
                {t('landing.ctaStart')}
              </Link>
              <Link to="/auth" className="btn-ghost-hero">
                {t('landing.ctaAuth')}
              </Link>
            </div>
          </div>
          <div className="hero-visual">
            <HeroMandiIllustration />
          </div>
        </div>
      </section>

      <section aria-label="Platform Guarantees" className="trust-strip">
        <div className="trust-item">
          <strong>4 Languages</strong>
          <span>EN · HI · MR · KN</span>
        </div>
        <div className="trust-item">
          <strong>Deterministic Math</strong>
          <span>Post-transport net realization</span>
        </div>
        <div className="trust-item">
          <strong>FPO Pooling</strong>
          <span>Grade-validated bulk lots</span>
        </div>
        <div className="trust-item">
          <strong>Verified Buyers</strong>
          <span>Admin-approved marketplace</span>
        </div>
      </section>

      <section aria-labelledby="how-heading">
        <h2 id="how-heading" className="section-title">
          {t('landing.howTitle')}
        </h2>
        <div className="three-col">
          <article className="card feature-card">
            <FeatureIcon variant="mandi" />
            <h3>{t('landing.step1Title')}</h3>
            <p className="muted">{t('landing.step1Body')}</p>
          </article>
          <article className="card feature-card">
            <FeatureIcon variant="calculator" />
            <h3>{t('landing.step2Title')}</h3>
            <p className="muted">{t('landing.step2Body')}</p>
          </article>
          <article className="card feature-card">
            <FeatureIcon variant="fpo" />
            <h3>{t('landing.step3Title')}</h3>
            <p className="muted">{t('landing.step3Body')}</p>
          </article>
        </div>
      </section>

      <section className="card" aria-labelledby="snapshot-heading">
        <div className="card-header">
          <h2 id="snapshot-heading">{t('landing.liveSnapshot')}</h2>
          {prices.length > 0 && prices.every((p) => p.isVerified) ? (
            <ProvenanceBadge type="VERIFIED_MARKET_DATA" />
          ) : (
            <span className="harvest-pill">Sample / Historical Reference (Non-Live)</span>
          )}
        </div>
        <StatusBox
          loading={loading}
          error={error}
          empty={!loading && !error && prices.length === 0}
          emptyMessage="No verified mandi prices available yet."
          onRetry={() => void loadSnapshot()}
        />
        {!loading && !error && prices.length > 0 && (
          <div className="table-wrap" tabIndex={0} role="region" aria-label="Verified Mandi Prices">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Commodity</th>
                  <th>Market</th>
                  <th>Grade</th>
                  <th>Modal Price</th>
                  <th>Source</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {prices.map((p) => (
                  <tr key={p.id}>
                    <td>{p.commodity.name}</td>
                    <td>
                      {p.market.name} ({p.market.district})
                    </td>
                    <td>{p.grade}</td>
                    <td className="num">
                      ₹{p.modalPrice.toLocaleString('en-IN')} / {p.unit}
                    </td>
                    <td>
                      {p.sourceName} ({p.isVerified ? 'Verified' : 'Sample'})
                    </td>
                    <td>{new Date(p.observationDate).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section aria-labelledby="features-heading" className="three-col">
        <article className="card">
          <h3 id="features-heading">{t('landing.featuresTitle')}</h3>
          <ul className="module-list">
            <li>Transparent Market Price Intelligence</li>
            <li>Net Realization After Transport &amp; Fees</li>
            <li>Gemini AI Contextual Recommendations</li>
            <li>FPO Collective Bulk Selling &amp; Verified Buyers</li>
          </ul>
        </article>
        <article className="card">
          <h3>{t('landing.contactTitle')}</h3>
          <p className="muted">{t('landing.contactBody')}</p>
          <p className="muted">Email: support@mandisetu.in</p>
        </article>
        <article className="card">
          <h3>Data Integrity Notice</h3>
          <p className="muted">
            Verified mandi observations are always separated from estimated net realization and
            non-guaranteed AI advisories.
          </p>
        </article>
      </section>
    </div>
  );
}
