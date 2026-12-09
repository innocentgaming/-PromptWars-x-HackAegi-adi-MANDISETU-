import { useState } from 'react';
import type { FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import type { UserRole } from '@mandisetu/shared';
import { useAuth } from '../context/AuthContext';

export function AuthPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<UserRole>('FARMER');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const routeForRole = (r: UserRole) => {
    if (r === 'FPO_ADMIN') return '/fpo';
    if (r === 'BUYER') return '/buyer';
    if (r === 'ADMIN') return '/admin';
    return '/farmer';
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const user =
        mode === 'login'
          ? await login(phone, password)
          : await register({ name, phone, password, role, preferredLocale: 'en' });
      navigate(routeForRole(user.role));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  const demoLogin = async (demoPhone: string) => {
    setError(null);
    setSubmitting(true);
    try {
      const user = await login(demoPhone, 'Mandisetu@2026');
      navigate(routeForRole(user.role));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-grid">
      <section className="card">
        <div className="tab-row">
          <button
            type="button"
            className={mode === 'login' ? 'btn-primary' : 'btn-secondary'}
            onClick={() => setMode('login')}
          >
            Sign In
          </button>
          <button
            type="button"
            className={mode === 'register' ? 'btn-primary' : 'btn-secondary'}
            onClick={() => setMode('register')}
          >
            Register
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="stack-form">
          {mode === 'register' && (
            <label>
              Full Name
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Suresh Patil"
              />
            </label>
          )}

          <label>
            Phone Number (10-15 digits)
            <input
              type="tel"
              required
              pattern="[0-9]{10,15}"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="9800000002"
            />
          </label>

          <label>
            Password
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
            />
          </label>

          {mode === 'register' && (
            <label>
              Account Role
              <select value={role} onChange={(e) => setRole(e.target.value as UserRole)}>
                <option value="FARMER">Farmer</option>
                <option value="FPO_ADMIN">FPO Administrator</option>
                <option value="BUYER">Buyer</option>
              </select>
            </label>
          )}

          {error && (
            <div className="status-box error" role="alert">
              {error}
            </div>
          )}

          <button type="submit" className="btn-primary" disabled={submitting}>
            {submitting ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>
      </section>

      <section className="card">
        <h2>Seeded Demo Accounts</h2>
        <p className="muted">
          For local evaluation with seeded database records (password: <code>Mandisetu@2026</code>):
        </p>
        <div className="demo-btn-list">
          <button
            type="button"
            className="btn-secondary"
            disabled={submitting}
            onClick={() => void demoLogin('9800000002')}
          >
            Demo Farmer (9800000002)
          </button>
          <button
            type="button"
            className="btn-secondary"
            disabled={submitting}
            onClick={() => void demoLogin('9800000001')}
          >
            Demo FPO Admin (9800000001)
          </button>
          <button
            type="button"
            className="btn-secondary"
            disabled={submitting}
            onClick={() => void demoLogin('9800000003')}
          >
            Demo Verified Buyer (9800000003)
          </button>
          <button
            type="button"
            className="btn-secondary"
            disabled={submitting}
            onClick={() => void demoLogin('9800000000')}
          >
            Demo Platform Admin (9800000000)
          </button>
        </div>
      </section>
    </div>
  );
}
