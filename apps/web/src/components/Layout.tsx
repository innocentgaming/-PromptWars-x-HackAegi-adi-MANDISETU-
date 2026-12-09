import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink } from 'react-router-dom';
import { SUPPORTED_LOCALES } from '@mandisetu/shared';
import { BrandEmblem } from './Graphics';
import { useAuth } from '../context/AuthContext';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const { t, i18n } = useTranslation();
  const { user, logout } = useAuth();

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>
      <header className="app-header">
        <div className="header-top">
          <Link to="/" className="brand-link">
            <BrandEmblem />
            <div>
              <h1 className="brand-title">{t('appTitle')}</h1>
              <p className="brand-subtitle">{t('tagline')}</p>
            </div>
          </Link>

          <div className="header-controls">
            <div className="locale-switcher">
              <label htmlFor="locale-select">Language:</label>
              <select
                id="locale-select"
                aria-label="Select Language"
                value={i18n.language}
                onChange={(e) => void i18n.changeLanguage(e.target.value)}
              >
                {SUPPORTED_LOCALES.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>

            {user ? (
              <div className="user-pill">
                <span>
                  {user.name} ({user.role})
                </span>
                <button type="button" className="btn-ghost" onClick={() => void logout()}>
                  {t('nav.logout')}
                </button>
              </div>
            ) : (
              <Link to="/auth" className="btn-light">
                {t('nav.login')}
              </Link>
            )}
          </div>
        </div>

        <nav className="main-nav" aria-label="Primary Navigation">
          <NavLink to="/" end>
            {t('nav.home')}
          </NavLink>
          <NavLink to="/farmer">{t('nav.farmer')}</NavLink>
          <NavLink to="/fpo">{t('nav.fpo')}</NavLink>
          <NavLink to="/buyer">{t('nav.buyer')}</NavLink>
          <NavLink to="/admin">{t('nav.admin')}</NavLink>
        </nav>
      </header>

      <main id="main-content" className="app-main">
        {children}
      </main>
      <footer className="app-footer">
        <div className="app-footer-inner">
          <span>MANDISETU · Transparent Agricultural Market Intelligence</span>
          <span>
            Verified mandi data is separated from estimated net realization and non-guaranteed AI
            insights.
          </span>
        </div>
      </footer>
    </div>
  );
}
