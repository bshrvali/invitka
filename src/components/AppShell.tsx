import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useI18n } from '../i18n/I18nContext';
import { getLastInviteId } from '../lib/storage';
import { isAdminUnlocked } from '../lib/visits';
import type { Lang } from '../i18n/types';

export function AppShell({ children }: { children: React.ReactNode }) {
  const { lang, setLang, t } = useI18n();
  const { pathname } = useLocation();
  const lastId = getLastInviteId();
  const hideChrome = pathname.startsWith('/i/');
  const [adminVisible, setAdminVisible] = useState(() => isAdminUnlocked());

  useEffect(() => {
    const sync = () => setAdminVisible(isAdminUnlocked());
    window.addEventListener('ik-admin-unlock', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('ik-admin-unlock', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return (
    <div className={`app-shell${hideChrome ? ' app-shell--invite' : ''}`}>
      {hideChrome ? null : (
        <header className="app-topbar">
          <div className="wrap app-topbar-inner">
            <Link to="/" className="app-brand">
              <span className="app-brand-mark" aria-hidden="true">
                ik
              </span>
              <span className="app-brand-name">{t('appName')}</span>
            </Link>

            <nav className="app-menu" aria-label="Menu">
              <NavLink to="/" end className={({ isActive }) => `app-menu-link${isActive ? ' on' : ''}`}>
                {t('navCreate')}
              </NavLink>
              {lastId ? (
                <NavLink
                  to={`/i/${lastId}`}
                  className={({ isActive }) => `app-menu-link${isActive ? ' on' : ''}`}
                >
                  {t('navPreviewLink')}
                </NavLink>
              ) : null}
              {adminVisible ? (
                <NavLink
                  to="/admin"
                  className={({ isActive }) => `app-menu-link${isActive ? ' on' : ''}`}
                >
                  {t('navAdmin')}
                </NavLink>
              ) : null}
            </nav>

            <div className="lang-switch" role="group" aria-label={t('langLabel')}>
              {(['az', 'en'] as Lang[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  className="lang-btn"
                  aria-pressed={lang === code}
                  onClick={() => setLang(code)}
                >
                  {code === 'az' ? t('langAz') : t('langEn')}
                </button>
              ))}
            </div>
          </div>
        </header>
      )}
      {children}
    </div>
  );
}
