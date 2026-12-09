import { useCallback, useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { OrderTimelineStepper } from '../components/Graphics';
import { StatusBox } from '../components/StatusBox';
import { useAuth } from '../context/AuthContext';
import { apiFetch } from '../lib/apiClient';

interface VerifiedBuyer {
  id: string;
  businessName: string;
  district: string;
  state: string;
  verificationStatus: string;
}

interface SellingRequest {
  id: string;
  grade: string;
  quantity: number;
  unit: string;
  status: string;
  commodity: { name: string };
}

interface OrderRow {
  id: string;
  orderNumber: string;
  quantity: number;
  unit: string;
  grossAmount: number;
  status: string;
}

export function BuyerDashboardPage() {
  const { user } = useAuth();
  const [verifiedBuyers, setVerifiedBuyers] = useState<VerifiedBuyer[]>([]);
  const [listings, setListings] = useState<SellingRequest[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedRequestId, setSelectedRequestId] = useState('');
  const [offerPrice, setOfferPrice] = useState(2300);
  const [offerQty, setOfferQty] = useState(10);
  const [msg, setMsg] = useState<string | null>(null);
  const [confirmOrder, setConfirmOrder] = useState<{ id: string; nextStatus: string } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const buyersRes = await apiFetch<{ items: VerifiedBuyer[] }>('/buyers/verified?limit=20');
      setVerifiedBuyers(buyersRes.data.items);

      if (user) {
        const [reqRes, ordRes] = await Promise.all([
          apiFetch<{ items: SellingRequest[] }>('/orders/selling-requests?limit=20'),
          apiFetch<{ items: OrderRow[] }>('/orders?limit=20'),
        ]);
        setListings(reqRes.data.items);
        setOrders(ordRes.data.items);
        if (reqRes.data.items[0] && !selectedRequestId) {
          setSelectedRequestId(reqRes.data.items[0].id);
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load buyer data');
    } finally {
      setLoading(false);
    }
  }, [user, selectedRequestId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const submitOffer = async (e: FormEvent) => {
    e.preventDefault();
    setMsg(null);
    try {
      await apiFetch('/orders/offers', {
        method: 'POST',
        body: JSON.stringify({
          sellingRequestId: selectedRequestId,
          offeredPricePerUnit: offerPrice,
          quantity: offerQty,
          unit: 'QUINTAL',
        }),
      });
      setMsg('Purchase offer submitted.');
      await loadData();
    } catch (err) {
      setMsg(err instanceof Error ? err.message : 'Could not submit offer');
    }
  };

  const advanceOrderStatus = () => {
    if (!confirmOrder) return;
    const { id, nextStatus } = confirmOrder;
    setConfirmOrder(null);
    void apiFetch(`/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status: nextStatus }),
    })
      .then(() => {
        setMsg(`Order updated to ${nextStatus}.`);
        return loadData();
      })
      .catch((err) => setMsg(err instanceof Error ? err.message : 'Order update failed'));
  };

  return (
    <div className="page-stack">
      <section className="card">
        <h2>Verified Buyers Directory</h2>
        <StatusBox loading={loading} error={error} onRetry={() => void loadData()} />
        {!loading && !error && (
          <div className="three-col">
            {verifiedBuyers.map((b) => (
              <article key={b.id} className="metric-box">
                <strong>{b.businessName}</strong>
                <span>
                  {b.district}, {b.state} · {b.verificationStatus}
                </span>
              </article>
            ))}
          </div>
        )}
      </section>

      <div className="dashboard-grid">
        <section className="card">
          <h3>Available Farmer Listings &amp; Submit Offer</h3>
          {!user ? (
            <p className="muted">
              Sign in as a Verified Buyer to browse listings and submit offers.
            </p>
          ) : listings.length === 0 ? (
            <p className="muted">No open selling requests available.</p>
          ) : (
            <form onSubmit={(e) => void submitOffer(e)} className="stack-form">
              <label>
                Selling Request
                <select
                  value={selectedRequestId}
                  onChange={(e) => setSelectedRequestId(e.target.value)}
                >
                  {listings.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.commodity.name} ({l.grade}) — {l.quantity} {l.unit} [{l.status}]
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Offered Price (₹ / Quintal)
                <input
                  type="number"
                  min={1}
                  value={offerPrice}
                  onChange={(e) => setOfferPrice(Number(e.target.value))}
                />
              </label>
              <label>
                Quantity (Quintals)
                <input
                  type="number"
                  min={1}
                  value={offerQty}
                  onChange={(e) => setOfferQty(Number(e.target.value))}
                />
              </label>
              {msg && <div className="status-box">{msg}</div>}
              <button type="submit" className="btn-primary">
                Submit Purchase Offer
              </button>
            </form>
          )}
        </section>

        <section className="card">
          <h3>Order Management</h3>
          {orders.length === 0 ? (
            <p className="muted">No orders yet.</p>
          ) : (
            <ul className="module-list">
              {orders.map((o) => (
                <li key={o.id} style={{ marginBottom: '0.75rem' }}>
                  <div>
                    <strong>{o.orderNumber}</strong> · ₹{o.grossAmount.toLocaleString('en-IN')} ·{' '}
                    {o.status}{' '}
                    {o.status === 'CREATED' && (
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={() => setConfirmOrder({ id: o.id, nextStatus: 'CONFIRMED' })}
                      >
                        Confirm Order
                      </button>
                    )}
                  </div>
                  <OrderTimelineStepper status={o.status} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(confirmOrder)}
        title="Update Order Status"
        message={`Mark order as ${confirmOrder?.nextStatus ?? ''}?`}
        onConfirm={advanceOrderStatus}
        onCancel={() => setConfirmOrder(null)}
      />
    </div>
  );
}
