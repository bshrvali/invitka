import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Toast } from '../components/Toast';
import { useI18n } from '../i18n/I18nContext';
import { clearAnswer, deleteInvite, getAnswer, listInvites } from '../lib/storage';

function inviteUrl(id: string) {
  return `${window.location.origin}/i/${id}`;
}

export function AdminPage() {
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const [version, setVersion] = useState(0);
  const [toast, setToast] = useState('');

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

  return (
    <>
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
      <Toast message={toast} />
    </>
  );
}
