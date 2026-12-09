import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import type { NetRealizationBreakdown, QualityGrade } from '@mandisetu/shared';
import { ConfirmDialog } from '../components/ConfirmDialog';
import {
  MandiNetworkGraphic,
  NetRealizationGraphic,
  OrderTimelineStepper,
  PriceTrendChart,
} from '../components/Graphics';
import { ProvenanceBadge } from '../components/ProvenanceBadge';
import { StatusBox } from '../components/StatusBox';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/apiClient';

interface Commodity {
  id: string;
  name: string;
  defaultUnit: string;
}

interface ComparisonRow {
  marketId: string;
  marketName: string;
  district: string;
  state: string;
  verifiedModalPrice: number;
  distanceKm: number;
  observationDate: string;
  sourceName: string;
  realization: NetRealizationBreakdown;
  rankingBreakdown?: {
    compositeScore: number;
    isUncertain: boolean;
    missingDataFlags: string[];
  };
}

interface TrendData {
  observations: Array<{
    id: string;
    marketName: string;
    modalPrice: number;
    minPrice: number;
    maxPrice: number;
    observationDate: string;
  }>;
  summary: {
    count: number;
    latestModalPrice: number;
    minObserved: number;
    maxObserved: number;
    percentChange: number;
  };
}

interface AiInsight {
  summary: string;
  recommendedAction: string;
  whySuggested: string;
  supportingData: string[];
  costsConsidered: string[];
  missingInformation: string[];
  uncertainties: string[];
  keyTradeoffs: string[];
  disclaimer: string;
  isFallback: boolean;
}

interface AiAssistantReply {
  answer: string;
  whySuggested: string;
  supportingData: string[];
  uncertainties: string[];
  disclaimer: string;
}

interface FpoRow {
  id: string;
  name: string;
  district: string;
  state: string;
  _count: { memberships: number; collectivePools: number };
}

interface SellingRequestRow {
  id: string;
  grade: string;
  quantity: number;
  unit: string;
  status: string;
  commodity: { name: string };
}

interface OfferRow {
  id: string;
  offeredPricePerUnit: number;
  quantity: number;
  unit: string;
  status: string;
  buyer: { businessName: string; verificationStatus: string };
  sellingRequest?: { commodity: { name: string } } | null;
}

interface OrderRow {
  id: string;
  orderNumber: string;
  grossAmount: number;
  status: string;
  buyer: { businessName: string };
  transactions: Array<{ id: string; eventType: string; description: string; recordedAt: string }>;
}

export function FarmerDashboardPage() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();

  const [commodities, setCommodities] = useState<Commodity[]>([]);
  const [selectedCommodityId, setSelectedCommodityId] = useState('');
  const [grade, setGrade] = useState<QualityGrade>('A');
  const [quantity, setQuantity] = useState(20);
  const [distanceKm, setDistanceKm] = useState(35);

  const [comparisons, setComparisons] = useState<ComparisonRow[]>([]);
  const [sortBy, setSortBy] = useState<'score' | 'netRealization' | 'modalPrice' | 'distance'>(
    'score',
  );
  const [trends, setTrends] = useState<TrendData | null>(null);
  const [compLoading, setCompLoading] = useState(false);
  const [compError, setCompError] = useState<string | null>(null);

  const [insight, setInsight] = useState<AiInsight | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const [question, setQuestion] = useState('');
  const [assistantReply, setAssistantReply] = useState<AiAssistantReply | null>(null);
  const [assistLoading, setAssistLoading] = useState(false);

  const [fpos, setFpos] = useState<FpoRow[]>([]);
  const [requests, setRequests] = useState<SellingRequestRow[]>([]);
  const [offers, setOffers] = useState<OfferRow[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({ open: false, title: '', message: '', onConfirm: () => {} });

  const loadBaseData = useCallback(async () => {
    try {
      const [commRes, fpoRes] = await Promise.all([
        apiFetch<{ items: Commodity[] }>('/commodities?limit=50'),
        apiFetch<{ items: FpoRow[] }>('/fpos?limit=20'),
      ]);
      setCommodities(commRes.data.items);
      setFpos(fpoRes.data.items);
      if (commRes.data.items.length > 0 && !selectedCommodityId) {
        const onion = commRes.data.items.find((c) => c.name === 'Onion') ?? commRes.data.items[0]!;
        setSelectedCommodityId(onion.id);
      }
    } catch (err) {
      setCompError(err instanceof Error ? err.message : 'Failed to load commodities');
    }
  }, [selectedCommodityId]);

  const loadUserActivity = useCallback(async () => {
    if (!user) return;
    try {
      const [reqRes, offerRes, orderRes] = await Promise.all([
        apiFetch<{ items: SellingRequestRow[] }>('/orders/selling-requests?limit=20'),
        apiFetch<{ items: OfferRow[] }>('/orders/offers?limit=20'),
        apiFetch<{ items: OrderRow[] }>('/orders?limit=20'),
      ]);
      setRequests(reqRes.data.items);
      setOffers(offerRes.data.items);
      setOrders(orderRes.data.items);
    } catch {
      // Handled gracefully when user is unauthenticated or lacks farmer profile
    }
  }, [user]);

  useEffect(() => {
    void loadBaseData();
  }, [loadBaseData]);

  useEffect(() => {
    void loadUserActivity();
  }, [loadUserActivity]);

  const runComparison = useCallback(async () => {
    if (!selectedCommodityId) return;
    setCompLoading(true);
    setCompError(null);
    try {
      const [compRes, trendRes] = await Promise.all([
        apiFetch<ComparisonRow[]>(
          `/price-comparison?commodityId=${encodeURIComponent(selectedCommodityId)}&grade=${grade}&quantity=${quantity}&assumedDistanceKm=${distanceKm}&sortBy=${sortBy}`,
        ),
        apiFetch<TrendData>(
          `/market-prices/trends?commodityId=${encodeURIComponent(selectedCommodityId)}&grade=${grade}&days=30`,
        ),
      ]);
      setComparisons(compRes.data);
      setTrends(trendRes.data);
    } catch (err) {
      setCompError(err instanceof Error ? err.message : 'Comparison failed');
    } finally {
      setCompLoading(false);
    }
  }, [selectedCommodityId, grade, quantity, distanceKm, sortBy]);

  useEffect(() => {
    void runComparison();
  }, [runComparison]);

  const fetchAiRecommendation = async () => {
    if (comparisons.length === 0) return;
    setAiLoading(true);
    try {
      const selectedName =
        commodities.find((c) => c.id === selectedCommodityId)?.name ?? 'Commodity';
      const res = await apiFetch<AiInsight>('/gemini/insights', {
        method: 'POST',
        body: JSON.stringify({
          commodityName: selectedName,
          grade,
          quantity,
          unit: 'QUINTAL',
          farmerDistrict: comparisons[0]!.district,
          locale: i18n.language,
          comparisons: comparisons.map((c) => ({
            marketName: c.marketName,
            district: c.district,
            verifiedPricePerUnit: c.verifiedModalPrice,
            estimatedNetRealization: c.realization.estimatedNetRealization,
            distanceKm: c.distanceKm,
            priceDate: new Date(c.observationDate).toISOString().slice(0, 10),
          })),
        }),
      });
      setInsight(res.data);
    } finally {
      setAiLoading(false);
    }
  };

  const askAssistant = async (e: FormEvent) => {
    e.preventDefault();
    if (question.trim().length < 3) return;
    setAssistLoading(true);
    try {
      const selectedName = commodities.find((c) => c.id === selectedCommodityId)?.name;
      const res = await apiFetch<AiAssistantReply>('/gemini/assist', {
        method: 'POST',
        body: JSON.stringify({
          question: question.trim(),
          locale: i18n.language,
          ...(selectedName ? { commodityName: selectedName } : {}),
        }),
      });
      setAssistantReply(res.data);
    } finally {
      setAssistLoading(false);
    }
  };

  const createSellingRequest = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedCommodityId) return;
    setActionMessage(null);
    try {
      await apiFetch('/orders/selling-requests', {
        method: 'POST',
        body: JSON.stringify({
          commodityId: selectedCommodityId,
          grade,
          quantity,
          unit: 'QUINTAL',
        }),
      });
      setActionMessage('Selling request published.');
      await loadUserActivity();
    } catch (err) {
      setActionMessage(err instanceof Error ? err.message : 'Could not create selling request');
    }
  };

  const acceptOffer = (offerId: string) => {
    setConfirmState({
      open: true,
      title: 'Accept Buyer Offer',
      message: 'Confirming this offer will create a binding order. Proceed?',
      onConfirm: () => {
        setConfirmState((s) => ({ ...s, open: false }));
        void apiFetch(`/orders/offers/${offerId}/accept`, {
          method: 'POST',
          headers: { 'Idempotency-Key': crypto.randomUUID() },
        })
          .then(() => {
            setActionMessage('Offer accepted and order created.');
            return loadUserActivity();
          })
          .catch((err) =>
            setActionMessage(err instanceof Error ? err.message : 'Failed to accept offer'),
          );
      },
    });
  };

  const rejectOffer = (offerId: string) => {
    setConfirmState({
      open: true,
      title: 'Reject Buyer Offer',
      message: 'Are you sure you want to reject this offer?',
      onConfirm: () => {
        setConfirmState((s) => ({ ...s, open: false }));
        void apiFetch(`/orders/offers/${offerId}/reject`, { method: 'POST' })
          .then(() => {
            setActionMessage('Offer rejected.');
            return loadUserActivity();
          })
          .catch((err) =>
            setActionMessage(err instanceof Error ? err.message : 'Failed to reject offer'),
          );
      },
    });
  };

  const maxNet = Math.max(1, ...comparisons.map((c) => c.realization.estimatedNetRealization));

  return (
    <div className="page-stack">
      {user && (
        <section className="greeting-banner">
          <div>
            <strong>Welcome back, {user.name}</strong>
            <p className="muted" style={{ margin: 0 }}>
              Compare verified mandi prices, inspect net realization after transport, or pool
              produce with an FPO.
            </p>
          </div>
          <span className="harvest-pill">{user.role}</span>
        </section>
      )}
      <div className="metrics-row">
        <div className="metric-box highlight">
          <span>Compared Markets</span>
          <strong>{comparisons.length}</strong>
        </div>
        <div className="metric-box">
          <span>Active FPOs</span>
          <strong>{fpos.length}</strong>
        </div>
        <div className="metric-box">
          <span>My Selling Requests</span>
          <strong>{requests.length}</strong>
        </div>
        <div className="metric-box">
          <span>Orders</span>
          <strong>{orders.length}</strong>
        </div>
      </div>

      {actionMessage && (
        <div className="status-box" role="status">
          {actionMessage}
        </div>
      )}

      <section className="card">
        <div className="card-header">
          <h2>Market Price Comparison &amp; {t('calculator.title')}</h2>
          <ProvenanceBadge type="ESTIMATED_CALCULATION" />
        </div>

        <div className="form-grid">
          <label>
            Commodity
            <select
              value={selectedCommodityId}
              onChange={(e) => setSelectedCommodityId(e.target.value)}
            >
              {commodities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Grade
            <select value={grade} onChange={(e) => setGrade(e.target.value as QualityGrade)}>
              <option value="A">Grade A</option>
              <option value="FAQ">FAQ</option>
              <option value="B">Grade B</option>
              <option value="C">Grade C</option>
            </select>
          </label>
          <label>
            {t('calculator.quantity')}
            <input
              type="number"
              min={1}
              value={quantity}
              onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))}
            />
          </label>
          <label>
            {t('calculator.distance')}
            <input
              type="number"
              min={0}
              value={distanceKm}
              onChange={(e) => setDistanceKm(Math.max(0, Number(e.target.value)))}
            />
          </label>
          <label>
            Rank / Sort By
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as 'score' | 'netRealization' | 'modalPrice' | 'distance')
              }
            >
              <option value="score">Opportunity Score</option>
              <option value="netRealization">Net Realization</option>
              <option value="modalPrice">Modal Price</option>
              <option value="distance">Shortest Distance</option>
            </select>
          </label>
        </div>

        <StatusBox
          loading={compLoading}
          error={compError}
          empty={!compLoading && !compError && comparisons.length === 0}
          emptyMessage="No verified price records found for this commodity and grade."
          onRetry={() => void runComparison()}
        />

        {!compLoading && !compError && comparisons.length > 0 && (
          <>
            <div
              className="table-wrap"
              tabIndex={0}
              role="region"
              aria-label="Market Price Comparison Table"
            >
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Market</th>
                    <th>Verified Modal Price</th>
                    <th>Est. Transport &amp; Fees</th>
                    <th>Est. Net Realization</th>
                    <th>Source / Date</th>
                  </tr>
                </thead>
                <tbody>
                  {comparisons.map((c) => (
                    <tr key={c.marketId}>
                      <td>
                        <strong>{c.marketName}</strong>
                        <div className="muted">
                          {c.district} ({c.distanceKm} km)
                        </div>
                      </td>
                      <td className="num">₹{c.verifiedModalPrice.toLocaleString('en-IN')} / Qtl</td>
                      <td className="num">
                        -₹{c.realization.totalDeductions.toLocaleString('en-IN')}
                      </td>
                      <td className="num">
                        ₹{c.realization.estimatedNetRealization.toLocaleString('en-IN')}
                      </td>
                      <td>
                        {c.sourceName} · {new Date(c.observationDate).toLocaleDateString()}
                        {c.rankingBreakdown && (
                          <div className="muted">
                            Score: {c.rankingBreakdown.compositeScore}/100
                            {c.rankingBreakdown.isUncertain ? ' (Uncertain)' : ''}
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="bar-chart" aria-label="Estimated Net Realization Chart">
              {comparisons.map((c) => (
                <div key={c.marketId} className="bar-row">
                  <span>{c.marketName}</span>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{
                        width: `${Math.max(5, Math.round((c.realization.estimatedNetRealization / maxNet) * 100))}%`,
                      }}
                    />
                  </div>
                  <strong className="num">
                    ₹{c.realization.estimatedNetRealization.toLocaleString('en-IN')}
                  </strong>
                </div>
              ))}
            </div>
            {comparisons[0] && (
              <NetRealizationGraphic
                marketName={comparisons[0].marketName}
                grossRevenue={comparisons[0].realization.grossRevenue}
                totalDeductions={comparisons[0].realization.totalDeductions}
                estimatedNet={comparisons[0].realization.estimatedNetRealization}
              />
            )}
            <MandiNetworkGraphic
              nodes={comparisons.map((c) => ({
                marketId: c.marketId,
                marketName: c.marketName,
                district: c.district,
                distanceKm: c.distanceKm,
                verifiedModalPrice: c.verifiedModalPrice,
                estimatedNetRealization: c.realization.estimatedNetRealization,
              }))}
            />
          </>
        )}
      </section>

      {trends && trends.observations.length > 0 && (
        <section className="card">
          <div className="card-header">
            <h2>Historical Price Trends (30 Days)</h2>
            <ProvenanceBadge type="VERIFIED_MARKET_DATA" />
          </div>
          <div className="metrics-row">
            <div className="metric-box">
              <span>Observations</span>
              <strong>{trends.summary.count}</strong>
            </div>
            <div className="metric-box">
              <span>Min–Max Observed</span>
              <strong>
                ₹{trends.summary.minObserved.toLocaleString('en-IN')} – ₹
                {trends.summary.maxObserved.toLocaleString('en-IN')}
              </strong>
            </div>
            <div className="metric-box highlight">
              <span>Trend Change</span>
              <strong>{trends.summary.percentChange}%</strong>
            </div>
          </div>
          <PriceTrendChart observations={trends.observations} />
        </section>
      )}

      <section className="card">
        <div className="card-header">
          <h2>AI Selling Recommendations (Gemini)</h2>
          <ProvenanceBadge type="AI_ADVISORY" />
        </div>
        <button
          type="button"
          className="btn-primary"
          disabled={aiLoading || comparisons.length === 0}
          onClick={() => void fetchAiRecommendation()}
        >
          {aiLoading ? 'Analyzing markets...' : 'Generate AI Market Insight'}
        </button>

        {insight && (
          <div className="ai-insight-panel" style={{ marginTop: '0.85rem' }}>
            <p>{insight.summary}</p>
            <p>
              <strong>Why Suggested:</strong> {insight.whySuggested}
            </p>
            <p>
              <strong>Suggested Next Step:</strong> {insight.recommendedAction}
            </p>
            <ul className="module-list">
              {insight.keyTradeoffs.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
            <p className="muted">
              <strong>Uncertainties:</strong> {insight.uncertainties.join(' ')}
            </p>
            <p className="disclaimer">{insight.disclaimer}</p>
          </div>
        )}

        <hr style={{ margin: '1.25rem 0', border: 'none', borderTop: '1px solid #e5e7eb' }} />
        <h3>Ask MANDISETU Agricultural Assistant</h3>
        <form onSubmit={(e) => void askAssistant(e)} className="stack-form">
          <label>
            Ask about prices, transport, FPOs, or buyers
            <input
              type="text"
              minLength={3}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="e.g., Where should I sell 20 quintals of Onion?"
            />
          </label>
          <button type="submit" className="btn-secondary" disabled={assistLoading}>
            {assistLoading ? 'Thinking...' : 'Ask AI Assistant'}
          </button>
        </form>
        {assistantReply && (
          <div className="page-stack" style={{ marginTop: '0.75rem' }}>
            <p>{assistantReply.answer}</p>
            <p className="muted">
              <strong>Supporting Data:</strong> {assistantReply.supportingData.join(' | ')}
            </p>
            <p className="disclaimer">{assistantReply.disclaimer}</p>
          </div>
        )}
      </section>

      <div className="dashboard-grid">
        <section className="card">
          <h3>Publish Selling Request</h3>
          {!user ? (
            <p className="muted">
              Sign in as a Farmer to publish selling requests and track orders.
            </p>
          ) : (
            <form onSubmit={(e) => void createSellingRequest(e)} className="stack-form">
              <p className="muted">
                Selected: {commodities.find((c) => c.id === selectedCommodityId)?.name ?? '-'} ·{' '}
                Grade {grade} · {quantity} Quintals
              </p>
              <button type="submit" className="btn-primary">
                Publish Selling Request
              </button>
            </form>
          )}

          {requests.length > 0 && (
            <ul className="module-list">
              {requests.map((r) => (
                <li key={r.id}>
                  {r.commodity.name} ({r.grade}) — {r.quantity} {r.unit} ·{' '}
                  <strong>{r.status}</strong>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <h3>Incoming Buyer Offers &amp; Orders</h3>
          {offers.length === 0 ? (
            <p className="muted">No buyer offers yet.</p>
          ) : (
            <ul className="module-list">
              {offers.map((o) => (
                <li key={o.id}>
                  {o.buyer.businessName}: ₹{o.offeredPricePerUnit}/{o.unit} × {o.quantity} (
                  {o.status}){' '}
                  {o.status === 'PENDING' && (
                    <>
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => acceptOffer(o.id)}
                      >
                        Accept Offer
                      </button>{' '}
                      <button
                        type="button"
                        className="btn-danger"
                        onClick={() => rejectOffer(o.id)}
                      >
                        Reject
                      </button>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}

          {orders.length > 0 && (
            <>
              <h4>Orders &amp; Transaction History</h4>
              <ul className="module-list">
                {orders.map((ord) => (
                  <li key={ord.id} style={{ marginBottom: '0.75rem' }}>
                    <div>
                      <strong>{ord.orderNumber}</strong> · ₹
                      {ord.grossAmount.toLocaleString('en-IN')} · {ord.status} (
                      {ord.transactions.length} events)
                    </div>
                    <OrderTimelineStepper status={ord.status} />
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>

      <section className="card">
        <h3>FPO Discovery (Collective Selling)</h3>
        <div className="three-col">
          {fpos.map((f) => (
            <article key={f.id} className="metric-box">
              <strong>{f.name}</strong>
              <span>
                {f.district}, {f.state} · {f._count.memberships} members ·{' '}
                {f._count.collectivePools} pools
              </span>
            </article>
          ))}
        </div>
      </section>

      <ConfirmDialog
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        onConfirm={confirmState.onConfirm}
        onCancel={() => setConfirmState((s) => ({ ...s, open: false }))}
      />
    </div>
  );
}
