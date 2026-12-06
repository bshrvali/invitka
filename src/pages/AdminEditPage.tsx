import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AdminGate } from '../components/AdminGate';
import { PhonePreview } from '../components/PhonePreview';
import { Toast } from '../components/Toast';
import { StepActivity } from '../components/steps/StepActivity';
import { StepConfirm } from '../components/steps/StepConfirm';
import { StepDate } from '../components/steps/StepDate';
import { StepFinal } from '../components/steps/StepFinal';
import { StepInvite } from '../components/steps/StepInvite';
import { useI18n } from '../i18n/I18nContext';
import { createInitialState, type InviteState } from '../lib/constants';
import {
  cacheInviteLocally,
  fetchRemoteInvite,
  getInvite,
  updateInvite,
} from '../lib/storage';

const STEPS = 5;

export function AdminEditPage() {
  const { id = '' } = useParams();
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const [missing, setMissing] = useState(false);
  const [state, setState] = useState<InviteState | null>(null);
  const [inviteLang, setInviteLang] = useState<'az' | 'en'>(lang);
  const [step, setStep] = useState(0);
  const [toast, setToast] = useState('');
  const [openingPreview, setOpeningPreview] = useState(false);
  const [scheduledPreviewMode, setScheduledPreviewMode] = useState<'countdown' | 'ready'>(
    'countdown',
  );
  const [actStatus, setActStatus] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      let found = getInvite(id);
      if (!found) {
        found = await fetchRemoteInvite(id);
        if (found) cacheInviteLocally(found);
      }
      if (cancelled) return;
      if (!found) {
        setMissing(true);
        return;
      }
      const base = createInitialState(found.lang);
      setState({
        ...base,
        ...found.state,
        actAllowCustom: found.state.actAllowCustom ?? true,
        actAllowMulti: found.state.actAllowMulti ?? false,
        askLocation: found.state.askLocation ?? false,
      });
      setInviteLang(found.lang);
    })();
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(''), 2200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const patch = useCallback((p: Partial<InviteState>) => {
    setState((s) => (s ? { ...s, ...p } : s));
  }, []);

  const showToast = useCallback((msg: string) => setToast(msg), []);

  const openingError = () => {
    if (!state || state.opening !== 'scheduled') return '';
    const stamp = Date.parse(state.openAt);
    if (!Number.isFinite(stamp)) return t('pickOpenAt');
    if (stamp <= Date.now() + 30_000) return t('openAtFuture');
    if (stamp >= Date.now() + 30 * 86400000) return t('openAtMax');
    return '';
  };

  const goStep = (n: number) => {
    setOpeningPreview(false);
    setStep(Math.max(0, Math.min(STEPS - 1, n)));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const onNext = () => {
    if (!state) return;
    if (step === 0 && !state.question.trim()) {
      showToast(t('fillQuestion'));
      return;
    }
    if (step === 0 && openingError()) {
      showToast(openingError());
      return;
    }
    if (step === 2 && state.dateMode === 'suggested') {
      const bad = state.dateOptions.some((iso) => {
        const [d = '', tm = ''] = iso.split('T');
        return !d || !tm;
      });
      if (!state.dateOptions.length || bad) {
        showToast(t('fillDates'));
        return;
      }
    }
    goStep(step + 1);
  };

  const onSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!state) return;
    if (!state.question.trim()) {
      goStep(0);
      showToast(t('fillQuestion'));
      return;
    }
    if (openingError()) {
      goStep(0);
      showToast(openingError());
      return;
    }
    setSaving(true);
    try {
      const updated = await updateInvite(id, state, inviteLang);
      if (!updated) {
        showToast(t('adminMissing'));
        return;
      }
      showToast(t('adminSaved'));
    } catch {
      showToast(t('saveFail'));
    } finally {
      setSaving(false);
    }
  };

  if (missing) {
    return (
      <AdminGate>
        <main className="wrap admin-page">
          <div className="card panel admin-empty">
            <h2>{t('adminMissing')}</h2>
            <button type="button" className="btn" onClick={() => navigate('/admin')}>
              {t('adminBack')}
            </button>
          </div>
        </main>
      </AdminGate>
    );
  }

  if (!state) {
    return (
      <AdminGate>
        <main className="wrap admin-page" />
      </AdminGate>
    );
  }

  const stepMeta = [
    { title: t('stepShort1'), aria: t('stepAria1') },
    { title: t('stepShort2'), aria: t('stepAria2') },
    { title: t('stepShort3'), aria: t('stepAria3') },
    { title: t('stepShort4'), aria: t('stepAria4') },
    { title: t('stepShort5'), aria: t('stepAria5') },
  ];

  return (
    <AdminGate>
      <main className="wrap admin-page">
        <header className="admin-hero">
          <div className="admin-edit-heading">
            <div>
              <h1>{t('adminEditTitle')}</h1>
              <p className="muted">
                {t('adminEditLead')} · <code>{id}</code>
              </p>
            </div>
            <Link className="btn ghost mini" to="/admin">
              {t('adminBack')}
            </Link>
          </div>
        </header>

        <div className="wizard-tabs" id="adminWizTabs">
          {stepMeta.map((meta, i) => (
            <button
              key={i}
              className={`wtab${i < step ? ' done' : ''}`}
              type="button"
              title={meta.title}
              aria-label={meta.aria}
              aria-current={i === step}
              onClick={() => goStep(i)}
            >
              <b>{i + 1}</b>
            </button>
          ))}
        </div>

        <div className="wizard-grid">
          <div className="card panel" id="adminPanelCard">
            <form autoComplete="off" onSubmit={onSave}>
              {step === 0 && (
                <StepInvite
                  state={state}
                  patch={patch}
                  scheduledPreviewMode={scheduledPreviewMode}
                  setScheduledPreviewMode={setScheduledPreviewMode}
                  onOpeningPicked={(opening) => {
                    setOpeningPreview(opening !== 'none' && opening !== 'scheduled');
                  }}
                  onToast={showToast}
                />
              )}
              {step === 1 && <StepConfirm state={state} patch={patch} onToast={showToast} />}
              {step === 2 && <StepDate state={state} patch={patch} onToast={showToast} />}
              {step === 3 && (
                <StepActivity
                  state={state}
                  patch={patch}
                  onToast={showToast}
                  status={actStatus}
                  setStatus={setActStatus}
                />
              )}
              {step === 4 && <StepFinal state={state} patch={patch} onToast={showToast} />}

              <div className="wizard-nav">
                <button
                  className="btn ghost"
                  type="button"
                  style={{ visibility: step === 0 ? 'hidden' : 'visible' }}
                  onClick={() => goStep(step - 1)}
                >
                  {t('back')}
                </button>
                <div className="admin-edit-nav-actions">
                  {step < STEPS - 1 ? (
                    <button className="btn ghost" type="button" onClick={onNext}>
                      {t('next')}
                    </button>
                  ) : null}
                  <button className="btn" type="submit" disabled={saving}>
                    {saving ? t('adminSaving') : t('adminSave')}
                  </button>
                </div>
              </div>
            </form>
          </div>

          <PhonePreview
            state={state}
            step={step}
            openingPreview={openingPreview}
            scheduledPreviewMode={scheduledPreviewMode}
            onOpeningDone={() => setOpeningPreview(false)}
            onReplayOpening={() => {
              setOpeningPreview(true);
              document
                .getElementById('pvScreen')
                ?.scrollIntoView({ block: 'center', behavior: 'smooth' });
            }}
          />
        </div>
      </main>
      <Toast message={toast} />
    </AdminGate>
  );
}
