import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { StatusBox } from '../components/StatusBox';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/apiClient';

interface Fpo {
  id: string;
  name: string;
  registrationNumber: string;
  district: string;
  state: string;
  _count: { memberships: number; collectivePools: number };
}

interface Pool {
  id: string;
  grade: string;
  unit: string;
  targetQuantity: number;
  currentQuantity: number;
  status: string;
  fpo: { name: string };
  commodity: { name: string };
}

export function FpoDashboardPage() {
  const { user } = useAuth();
  const [fpos, setFpos] = useState<Fpo[]>([]);
  const [pools, setPools] = useState<Pool[]>([]);
  const [commodities, setCommodities] = useState<Array<{ id: string; name: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedFpoId, setSelectedFpoId] = useState('');
  const [selectedCommodityId, setSelectedCommodityId] = useState('');
  const [targetQuantity, setTargetQuantity] = useState(100);
  const [contributeQty, setContributeQty] = useState(20);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [fpoRes, poolRes, commRes] = await Promise.all([
        apiFetch<{ items: Fpo[] }>('/fpos?limit=20'),
        apiFetch<Pool[]>('/fpos/pools'),
        apiFetch<{ items: Array<{ id: string; name: string }> }>('/commodities?limit=50'),
      ]);
      setFpos(fpoRes.data.items);
      setPools(poolRes.data);
      setCommodities(commRes.data.items);
      if (fpoRes.data.items[0] && !selectedFpoId) setSelectedFpoId(fpoRes.data.items[0].id);
      if (commRes.data.items[0] && !selectedCommodityId) {
        setSelectedCommodityId(commRes.data.items[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load FPO data');
    } finally {
      setLoading(false);
    }
  }, [selectedFpoId, selectedCommodityId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const createPool = async (e: FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    try {
      await apiFetch('/fpos/pools', {
        method: 'POST',
        body: JSON.stringify({
          fpoId: selectedFpoId,
          commodityId: selectedCommodityId,
          grade: 'A',
          unit: 'QUINTAL',
          targetQuantity,
        }),
      });
      setStatusMsg('Collective bulk pool created.');
      await loadData();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Failed to create pool');
    }
  };

  const contributeToPool = async (poolId: string) => {
    setStatusMsg(null);
    try {
      await apiFetch(`/fpos/pools/${poolId}/contribute`, {
        method: 'POST',
        body: JSON.stringify({
          quantity: contributeQty,
          grade: 'A',
          unit: 'QUINTAL',
        }),
      });
      setStatusMsg(`Contributed ${contributeQty} Quintals to collective pool.`);
      await loadData();
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Contribution failed');
    }
  };

  return (
    <div className="page-stack">
      <section className="card">
        <h2>FPO Collective Selling &amp; Bulk Aggregation</h2>
        <StatusBox loading={loading} error={error} onRetry={() => void loadData()} />
        {!loading && !error && (
          <div className="three-col">
            {fpos.map((f) => (
              <article key={f.id} className="metric-box">
                <strong>{f.name}</strong>
                <span>Reg: {f.registrationNumber}</span>
                <span>
                  {f.district}, {f.state} · {f._count.memberships} members
                </span>
              </article>
            ))}
          </div>
        )}
      </section>

      <div className="dashboard-grid">
        <section className="card">
          <h3>Create Collective Pool</h3>
          {!user || (user.role !== 'FPO_ADMIN' && user.role !== 'ADMIN') ? (
            <p className="muted">Sign in as an FPO Admin to create bulk produce pools.</p>
          ) : (
            <form onSubmit={(e) => void createPool(e)} className="stack-form">
              <label>
                FPO Organization
                <select value={selectedFpoId} onChange={(e) => setSelectedFpoId(e.target.value)}>
                  {fpos.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </label>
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
                Target Bulk Quantity (Quintals)
                <input
                  type="number"
                  min={10}
                  value={targetQuantity}
                  onChange={(e) => setTargetQuantity(Number(e.target.value))}
                />
              </label>
              {statusMsg && <div className="status-box">{statusMsg}</div>}
              <button type="submit" className="btn-primary">
                Create Collective Pool
              </button>
            </form>
          )}
        </section>

        <section className="card">
          <h3>Active Collective Pools</h3>
          {user?.role === 'FARMER' && (
            <label style={{ display: 'block', marginBottom: '0.75rem' }}>
              Contribution Quantity (Quintals)
              <input
                type="number"
                min={1}
                value={contributeQty}
                onChange={(e) => setContributeQty(Math.max(1, Number(e.target.value)))}
              />
            </label>
          )}
          {pools.length === 0 ? (
            <p className="muted">No active collective pools yet.</p>
          ) : (
            <div className="pool-list">
              {pools.map((p) => {
                const pct = Math.min(
                  100,
                  Math.round((p.currentQuantity / Math.max(1, p.targetQuantity)) * 100),
                );
                return (
                  <article key={p.id} className="metric-box">
                    <div className="card-header" style={{ marginBottom: '0.25rem' }}>
                      <strong>
                        {p.commodity.name} ({p.grade}) — {p.fpo.name}
                      </strong>
                      <span className="harvest-pill">{p.status}</span>
                    </div>
                    <span>
                      {p.currentQuantity}/{p.targetQuantity} {p.unit} ({pct}% filled)
                    </span>
                    <div className="pool-progress-track" aria-hidden="true">
                      <div className="pool-progress-fill" style={{ width: `${pct}%` }} />
                    </div>
                    {user?.role === 'FARMER' && p.status !== 'SOLD' && (
                      <div style={{ marginTop: '0.4rem' }}>
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => void contributeToPool(p.id)}
                        >
                          Contribute {contributeQty} Qtl
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
