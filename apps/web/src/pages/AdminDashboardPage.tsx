import { useCallback, useEffect, useState } from 'react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { StatusBox } from '../components/StatusBox';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/apiClient';

interface OverviewStats {
  users: number;
  markets: number;
  commodities: number;
  marketPriceRecords: number;
  fpos: number;
  verifiedBuyers: number;
  orders: number;
}

interface PendingBuyer {
  id: string;
  businessName: string;
  district: string;
  state: string;
}

interface AuditEntry {
  id: string;
  entityType: string;
  action: string;
  createdAt: string;
}

interface PriceSourceRow {
  id: string;
  code: string;
  name: string;
  isOfficial: boolean;
  _count: { prices: number };
}

export function AdminDashboardPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [pendingBuyers, setPendingBuyers] = useState<PendingBuyer[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);
  const [sources, setSources] = useState<PriceSourceRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [verifyTarget, setVerifyTarget] = useState<PendingBuyer | null>(null);

  const loadAdmin = useCallback(async () => {
    if (!user || user.role !== 'ADMIN') return;
    setLoading(true);
    setError(null);
    try {
      const [ovRes, pendRes, audRes, srcRes] = await Promise.all([
        apiFetch<OverviewStats>('/admin/analytics/overview'),
        apiFetch<PendingBuyer[]>('/buyers/pending'),
        apiFetch<{ items: AuditEntry[] }>('/admin/audit-logs?limit=15'),
        apiFetch<PriceSourceRow[]>('/admin/sources'),
      ]);
      setStats(ovRes.data);
      setPendingBuyers(pendRes.data);
      setAuditLogs(audRes.data.items);
      setSources(srcRes.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load admin overview');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadAdmin();
  }, [loadAdmin]);

  const confirmVerifyBuyer = () => {
    if (!verifyTarget) return;
    const target = verifyTarget;
    setVerifyTarget(null);
    void apiFetch(`/buyers/${target.id}/verify`, {
      method: 'PATCH',
      body: JSON.stringify({ decision: 'VERIFIED', notes: 'Approved in Admin console' }),
    }).then(() => loadAdmin());
  };

  if (!user || user.role !== 'ADMIN') {
    return (
      <section className="card">
        <h2>Administration &amp; Analytics</h2>
        <p className="muted">
          Sign in with an <code>ADMIN</code> account to manage buyer verifications, market sources,
          and audit logs.
        </p>
      </section>
    );
  }

  return (
    <div className="page-stack">
      <StatusBox loading={loading} error={error} onRetry={() => void loadAdmin()} />

      {stats && (
        <div className="metrics-row">
          <div className="metric-box">
            <span>Total Users</span>
            <strong>{stats.users}</strong>
          </div>
          <div className="metric-box">
            <span>Verified Buyers</span>
            <strong>{stats.verifiedBuyers}</strong>
          </div>
          <div className="metric-box">
            <span>Market Price Records</span>
            <strong>{stats.marketPriceRecords}</strong>
          </div>
          <div className="metric-box">
            <span>Orders</span>
            <strong>{stats.orders}</strong>
          </div>
        </div>
      )}

      <div className="dashboard-grid">
        <section className="card">
          <h3>Buyer Verification Queue</h3>
          {pendingBuyers.length === 0 ? (
            <p className="muted">No pending buyer verification requests.</p>
          ) : (
            <ul className="module-list">
              {pendingBuyers.map((b) => (
                <li key={b.id}>
                  <strong>{b.businessName}</strong> ({b.district}, {b.state}){' '}
                  <button type="button" className="btn-primary" onClick={() => setVerifyTarget(b)}>
                    Verify
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <h3>Price Source Monitoring</h3>
          <ul className="module-list">
            {sources.map((s) => (
              <li key={s.id}>
                <strong>{s.code}</strong> ({s.name}) — {s._count.prices} records
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="card">
        <h3>Recent Audit Logs</h3>
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Recent Audit Logs">
          <table className="data-table">
            <thead>
              <tr>
                <th>Entity</th>
                <th>Action</th>
                <th>Timestamp</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.map((a) => (
                <tr key={a.id}>
                  <td>{a.entityType}</td>
                  <td>{a.action}</td>
                  <td>{new Date(a.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(verifyTarget)}
        title="Verify Buyer"
        message={`Approve ${verifyTarget?.businessName ?? ''} as a verified buyer?`}
        onConfirm={confirmVerifyBuyer}
        onCancel={() => setVerifyTarget(null)}
      />
    </div>
  );
}
