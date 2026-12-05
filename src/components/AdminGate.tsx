import { useState, type FormEvent, type ReactNode } from 'react';
import { useI18n } from '../i18n/I18nContext';
import { isAdminUnlocked, unlockAdmin } from '../lib/visits';

export function AdminGate({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  const [unlocked, setUnlocked] = useState(() => isAdminUnlocked());
  const [secret, setSecret] = useState('');
  const [error, setError] = useState('');

  if (unlocked) return <>{children}</>;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (unlockAdmin(secret)) {
      setUnlocked(true);
      setError('');
      window.dispatchEvent(new Event('ik-admin-unlock'));
      return;
    }
    setError(t('adminGateWrong'));
  };

  return (
    <main className="wrap admin-page">
      <div className="card panel admin-gate">
        <h1>{t('adminGateTitle')}</h1>
        <p className="muted">{t('adminGateLead')}</p>
        <form className="admin-gate-form" onSubmit={onSubmit} autoComplete="off">
          <label className="field">
            <span className="lbl">{t('adminGateLabel')}</span>
            <input
              className="input"
              type="password"
              value={secret}
              onChange={(e) => {
                setSecret(e.target.value);
                if (error) setError('');
              }}
              placeholder={t('adminGatePh')}
              autoFocus
            />
          </label>
          {error ? <p className="admin-gate-error">{error}</p> : null}
          <button className="btn" type="submit">
            {t('adminGateEnter')}
          </button>
        </form>
      </div>
    </main>
  );
}
