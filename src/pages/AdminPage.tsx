import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AdminGate } from '../components/AdminGate';
import { Toast } from '../components/Toast';
import { useI18n } from '../i18n/I18nContext';
import { clearAnswer, deleteInvite, getAnswer, listInvites } from '../lib/storage';
import { fetchInviteVisits, type VisitRecord } from '../lib/visits';

function inviteUrl(id: string) {
  return `${window.location.origin}/i/${id}`;
}

export function AdminPage() {
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const [version, setVersion] = useState(0);
  const [toast, setToast] = useState('');
  const [infoId, setInfoId] = useState<string | null>(null);
  const [visits, setVisits] = useState<VisitRecord[]>([]);
  const [infoLoading, setInfoLoading] = useState(false);
  const [infoError, setInfoError] = useState('');

  const rows = useMemo(
    () =>
      listInvites().map((record) => ({
        record,
        answer: getAnswer(record.id),
      })),
    [version],
  );

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(''), 2200);
    return () => window.clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    if (!infoId) return;
    let cancelled = false;
    setInfoLoading(true);
    setInfoError('');
    setVisits([]);
    fetchInviteVisits(infoId)
      .then((list) => {
        if (!cancelled) setVisits(list);
      })
      .catch(() => {
        if (!cancelled) setInfoError(t('adminInfoError'));
      })
      .finally(() => {
        if (!cancelled) setInfoLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [infoId, t]);

  const locale = lang === 'az' ? 'az-AZ' : 'en-US';

  const formatCreated = (iso: string) => {
    try {
      return new Date(iso).toLocaleString(locale, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  const onCopy = async (id: string) => {
    const url = inviteUrl(id);
    try {
      await navigator.clipboard.writeText(url);
      setToast(t('copyLink'));
    } catch {
      setToast(url);
    }
  };

  const onReset = (id: string) => {
    if (!window.confirm(t('adminResetConfirm'))) return;
    clearAnswer(id);
    setVersion((v) => v + 1);
    setToast(t('adminResetOk'));
  };

  const onDelete = (id: string) => {
    if (!window.confirm(t('adminDeleteConfirm'))) return;
    deleteInvite(id);
    setVersion((v) => v + 1);
    setToast(t('adminDeleteOk'));
  };

  const deviceLabel = (v: VisitRecord) => {
    const type =
      v.deviceType === 'mobile' ? '📱' : v.deviceType === 'tablet' ? '📲' : '💻';
    return `${type} ${v.os} · ${v.browser}`;
  };

  return (
    <AdminGate>
      <main className="wrap admin-page">
        <header className="admin-hero">
          <h1>{t('adminTitle')}</h1>
          <p className="muted">{t('adminLead')}</p>
        </header>

        {rows.length === 0 ? (
          <div className="card panel admin-empty">
            <h2>{t('adminEmpty')}</h2>
            <p className="muted">{t('adminEmptyLead')}</p>
            <Link className="btn" to="/">
              {t('goCreate')}
            </Link>
          </div>
        ) : (
          <ul className="admin-list">
            {rows.map(({ record, answer }) => (
              <li key={record.id} className="card panel admin-card">
                <div className="admin-card-top">
                  <div className="admin-card-meta">
                    <strong className="admin-id">{record.id}</strong>
                    <span className="muted">
                      {t('adminCreated')}: {formatCreated(record.createdAt)}
                    </span>
                  </div>
                  <span className={`admin-status${answer ? ' answered' : ''}`}>
                    {answer ? t('adminAnswered') : t('adminPending')}
                  </span>
                </div>

                <p className="admin-question">{record.state.question}</p>

                {answer ? (
                  <p className="admin-answer muted">
                    {t('adminAnswerDetail', {
                      emoji: answer.activityEmoji,
                      activity: answer.activity,
                      date: answer.date,
                      time: answer.time,
                    })}
                  </p>
                ) : null}

                <div className="admin-actions">
                  <button
                    type="button"
                    className="btn ghost mini"
                    onClick={() => setInfoId(record.id)}
                  >
                    {t('adminInfo')}
                  </button>
                  <button type="button" className="btn ghost mini" onClick={() => onCopy(record.id)}>
                    {t('adminCopy')}
                  </button>
                  <button
                    type="button"
                    className="btn ghost mini"
                    onClick={() => navigate(`/i/${record.id}`)}
                  >
                    {t('adminOpen')}
                  </button>
                  <button
                    type="button"
                    className="btn ghost mini"
                    onClick={() => navigate(`/admin/${record.id}`)}
                  >
                    {t('adminEdit')}
                  </button>
                  <button
                    type="button"
                    className="btn ghost mini"
                    disabled={!answer}
                    onClick={() => onReset(record.id)}
                  >
                    {t('adminReset')}
                  </button>
                  <button
                    type="button"
                    className="btn ghost mini admin-danger"
                    onClick={() => onDelete(record.id)}
                  >
                    {t('adminDelete')}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>

      {infoId ? (
        <div className="consent-gate admin-info-gate" role="dialog" aria-modal="true">
          <div className="consent-card card admin-info-card">
            <div className="admin-info-head">
              <div>
                <h2>{t('adminInfoTitle')}</h2>
                <p className="muted">
                  {t('adminInfoLead')} · <code>{infoId}</code>
                </p>
              </div>
              <button type="button" className="btn ghost mini" onClick={() => setInfoId(null)}>
                {t('adminInfoClose')}
              </button>
            </div>

            {infoLoading ? <p className="muted">{t('adminInfoLoading')}</p> : null}
            {infoError ? <p className="admin-gate-error">{infoError}</p> : null}

            {!infoLoading && !infoError && visits.length === 0 ? (
              <p className="muted">{t('adminInfoEmpty')}</p>
            ) : null}

            {!infoLoading && visits.length > 0 ? (
              <>
                <p className="admin-info-count">{t('adminInfoCount', { n: visits.length })}</p>
                <ul className="admin-visit-list">
                  {visits.map((v) => (
                    <li key={v.id} className="admin-visit">
                      <div className="admin-visit-top">
                        <strong>{deviceLabel(v)}</strong>
                        <span className="muted">{formatCreated(v.at)}</span>
                      </div>
                      <dl className="admin-visit-grid">
                        <div>
                          <dt>{t('adminInfoIp')}</dt>
                          <dd>{v.ip || '—'}</dd>
                        </div>
                        <div>
                          <dt>{t('adminInfoScreen')}</dt>
                          <dd>
                            {v.screen || '—'}
                            {v.viewport ? ` / ${v.viewport}` : ''}
                          </dd>
                        </div>
                        <div>
                          <dt>{t('adminInfoTz')}</dt>
                          <dd>{v.timezone || '—'}</dd>
                        </div>
                        <div>
                          <dt>{t('adminInfoBrowser')}</dt>
                          <dd>
                            {v.browser} · {v.language || '—'}
                          </dd>
                        </div>
                      </dl>
                      <p className="admin-visit-ua muted" title={v.userAgent}>
                        {v.userAgent}
                      </p>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </div>
        </div>
      ) : null}

      <Toast message={toast} />
    </AdminGate>
  );
}
