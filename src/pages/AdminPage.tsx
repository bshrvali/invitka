import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AdminGate } from '../components/AdminGate';
import { Toast } from '../components/Toast';
import { useI18n } from '../i18n/I18nContext';
import {
  clearAnswerRemote,
  deleteInvite,
  duplicateInvite,
  fetchRemoteAnswer,
  listInvites,
  type InviteAnswer,
} from '../lib/storage';
import {
  deleteInviteVisit,
  fetchInviteVisits,
  mapsUrl,
  type VisitRecord,
} from '../lib/visits';

function inviteUrl(id: string) {
  return `${window.location.origin}/i/${id}`;
}

function IconInfo() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 10.5v6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="12" cy="7.5" r="1.1" fill="currentColor" />
    </svg>
  );
}

function IconCopy() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect
        x="8"
        y="8"
        width="11"
        height="11"
        rx="2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path
        d="M6 15V6a2 2 0 0 1 2-2h9"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconOpen() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M14 5h5v5M19 5l-9 9"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M10 5H7a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function IconEdit() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M4 20h4l11-11a2.1 2.1 0 0 0-3-3L5 17v3z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M13 7l3 3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function IconDuplicate() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect
        x="9"
        y="9"
        width="10"
        height="10"
        rx="2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <rect
        x="5"
        y="5"
        width="10"
        height="10"
        rx="2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
    </svg>
  );
}

function IconReset() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M4.5 12a7.5 7.5 0 1 0 2.1-5.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M4 5.5v4.2h4.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function IconDelete() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M5 8h14M9 8V6.5A1.5 1.5 0 0 1 10.5 5h3A1.5 1.5 0 0 1 15 6.5V8m-7 0 1 11h6l1-11"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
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
  const [answers, setAnswers] = useState<Record<string, InviteAnswer | null>>({});
  const [answersLoading, setAnswersLoading] = useState(true);

  const invites = useMemo(() => listInvites(), [version]);

  const rows = useMemo(
    () =>
      invites.map((record) => ({
        record,
        answer: answers[record.id] ?? null,
      })),
    [invites, answers],
  );

  useEffect(() => {
    let cancelled = false;
    setAnswersLoading(true);
    void (async () => {
      const entries = await Promise.all(
        invites.map(async (record) => {
          const answer = await fetchRemoteAnswer(record.id);
          return [record.id, answer] as const;
        }),
      );
      if (cancelled) return;
      setAnswers(Object.fromEntries(entries));
      setAnswersLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [invites]);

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
    void (async () => {
      await clearAnswerRemote(id);
      setAnswers((prev) => ({ ...prev, [id]: null }));
      setVersion((v) => v + 1);
      setToast(t('adminResetOk'));
    })();
  };

  const onDelete = (id: string) => {
    if (!window.confirm(t('adminDeleteConfirm'))) return;
    void (async () => {
      await deleteInvite(id);
      setVersion((v) => v + 1);
      setToast(t('adminDeleteOk'));
    })();
  };

  const onDuplicate = (id: string) => {
    void (async () => {
      const copy = await duplicateInvite(id);
      if (!copy) {
        setToast(t('adminMissing'));
        return;
      }
      setVersion((v) => v + 1);
      setToast(t('adminDuplicateOk'));
    })();
  };

  const onDeleteVisit = async (visitId: string) => {
    if (!infoId) return;
    if (!window.confirm(t('adminInfoDeleteConfirm'))) return;
    try {
      const next = await deleteInviteVisit(infoId, visitId);
      setVisits(next);
      setToast(t('adminInfoDeleteOk'));
    } catch {
      setToast(t('adminInfoDeleteFail'));
    }
  };

  const deviceLabel = (v: VisitRecord) => {
    const type = v.deviceType === 'mobile' ? '📱' : v.deviceType === 'tablet' ? '📲' : '💻';
    return `${type} ${v.os} · ${v.browser}`;
  };

  const locationLabel = (v: VisitRecord) => {
    const status = v.locationStatus ?? 'skipped';
    if (status === 'granted' && v.lat != null && v.lng != null) {
      const acc =
        v.accuracy != null && Number.isFinite(v.accuracy)
          ? ` ±${Math.round(v.accuracy)}m`
          : '';
      return `${v.lat.toFixed(5)}, ${v.lng.toFixed(5)}${acc}`;
    }
    if (status === 'denied') return t('adminInfoLocDenied');
    if (status === 'unsupported') return t('adminInfoLocUnsupported');
    if (status === 'error') return t('adminInfoLocError');
    return t('adminInfoLocMissing');
  };

  return (
    <AdminGate>
      <main className="wrap admin-page">
        <header className="admin-hero">
          <h1>{t('adminTitle')}</h1>
          <p className="muted">{t('adminLead')}</p>
        </header>

        {answersLoading && rows.length > 0 ? (
          <p className="muted">{t('adminInfoLoading')}</p>
        ) : null}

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
                    className="admin-icon-btn"
                    title={t('adminActionInfo')}
                    aria-label={t('adminActionInfo')}
                    onClick={() => setInfoId(record.id)}
                  >
                    <IconInfo />
                  </button>
                  <button
                    type="button"
                    className="admin-icon-btn"
                    title={t('adminActionCopy')}
                    aria-label={t('adminActionCopy')}
                    onClick={() => onCopy(record.id)}
                  >
                    <IconCopy />
                  </button>
                  <button
                    type="button"
                    className="admin-icon-btn"
                    title={t('adminActionOpen')}
                    aria-label={t('adminActionOpen')}
                    onClick={() => navigate(`/i/${record.id}`)}
                  >
                    <IconOpen />
                  </button>
                  <button
                    type="button"
                    className="admin-icon-btn"
                    title={t('adminActionEdit')}
                    aria-label={t('adminActionEdit')}
                    onClick={() => navigate(`/admin/${record.id}`)}
                  >
                    <IconEdit />
                  </button>
                  <button
                    type="button"
                    className="admin-icon-btn"
                    title={t('adminActionDuplicate')}
                    aria-label={t('adminActionDuplicate')}
                    onClick={() => onDuplicate(record.id)}
                  >
                    <IconDuplicate />
                  </button>
                  <button
                    type="button"
                    className="admin-icon-btn"
                    title={t('adminActionReset')}
                    aria-label={t('adminActionReset')}
                    disabled={!answer}
                    onClick={() => onReset(record.id)}
                  >
                    <IconReset />
                  </button>
                  <button
                    type="button"
                    className="admin-icon-btn admin-danger"
                    title={t('adminActionDelete')}
                    aria-label={t('adminActionDelete')}
                    onClick={() => onDelete(record.id)}
                  >
                    <IconDelete />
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
                        <div className="admin-visit-top-actions">
                          <span className="muted">{formatCreated(v.at)}</span>
                          <button
                            type="button"
                            className="admin-icon-btn admin-danger admin-visit-delete"
                            title={t('adminInfoDelete')}
                            aria-label={t('adminInfoDelete')}
                            onClick={() => void onDeleteVisit(v.id)}
                          >
                            <IconDelete />
                          </button>
                        </div>
                      </div>
                      <dl className="admin-visit-grid">
                        <div>
                          <dt>{t('adminInfoIp')}</dt>
                          <dd>{v.ip || '—'}</dd>
                        </div>
                        <div>
                          <dt>{t('adminInfoLocation')}</dt>
                          <dd>
                            {locationLabel(v)}
                            {(v.locationStatus ?? 'skipped') === 'granted' &&
                            v.lat != null &&
                            v.lng != null ? (
                              <>
                                {' '}
                                <a
                                  className="admin-maps-link"
                                  href={mapsUrl(v.lat, v.lng)}
                                  target="_blank"
                                  rel="noreferrer"
                                >
                                  {t('adminInfoMaps')}
                                </a>
                              </>
                            ) : null}
                          </dd>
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
