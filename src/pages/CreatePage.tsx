import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ConsentGate } from '../components/ConsentGate';
import { PhonePreview } from '../components/PhonePreview';
import { Toast } from '../components/Toast';
import { StepActivity } from '../components/steps/StepActivity';
import { StepConfirm } from '../components/steps/StepConfirm';
import { StepDate } from '../components/steps/StepDate';
import { StepFinal } from '../components/steps/StepFinal';
import { StepInvite } from '../components/steps/StepInvite';
import { useI18n } from '../i18n/I18nContext';
import { createInitialState, type InviteState } from '../lib/constants';
import { publishInvite } from '../lib/storage';

const CONSENT_KEY = 'ik_consent';
const DRAFT_KEY = 'ik_draft:new';
const STEPS = 5;

function loadConsent() {
  try {
    return !!localStorage.getItem(CONSENT_KEY);
  } catch {
    return false;
  }
}

function loadDraft(): { state?: InviteState; step?: number } | null {
  try {
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? (JSON.parse(raw) as { state?: InviteState; step?: number }) : null;
  } catch {
    return null;
  }
}

export function CreatePage() {
  const { t, lang } = useI18n();
  const navigate = useNavigate();
  const draft = loadDraft();
  const [state, setState] = useState<InviteState>(() => {
    const base = createInitialState(lang);
    if (!draft?.state) return base;
    return {
      ...base,
      ...draft.state,
      actAllowCustom: draft.state.actAllowCustom ?? true,
      actAllowMulti: draft.state.actAllowMulti ?? false,
      askLocation: draft.state.askLocation ?? false,
    };
  });
  const [step, setStep] = useState(() =>
    Number.isInteger(draft?.step) ? Math.min(STEPS - 1, Math.max(0, draft!.step!)) : 0,
  );
  const [toast, setToast] = useState('');
  const [consentOpen, setConsentOpen] = useState(() => !loadConsent());
  const [openingPreview, setOpeningPreview] = useState(false);
  const [scheduledPreviewMode, setScheduledPreviewMode] = useState<'countdown' | 'ready'>(
    'countdown',
  );
  const [actStatus, setActStatus] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [createdId, setCreatedId] = useState('');

  const patch = useCallback((p: Partial<InviteState>) => {
    setState((s) => ({ ...s, ...p }));
  }, []);

  const showToast = useCallback((msg: string) => setToast(msg), []);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(''), 2200);
    return () => window.clearTimeout(id);
  }, [toast]);

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ state, step }));
    } catch {
      /* ignore */
    }
  }, [state, step]);

  const openingError = () => {
    if (state.opening !== 'scheduled') return '';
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

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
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
    setSubmitting(true);
    try {
      localStorage.removeItem(DRAFT_KEY);
      const record = await publishInvite(state, lang);
      setCreatedId(record.id);
      showToast(t('createdOk'));
    } catch {
      showToast(t('saveFail'));
    } finally {
      setSubmitting(false);
    }
  };

  const stepMeta = [
    { title: t('stepShort1'), aria: t('stepAria1') },
    { title: t('stepShort2'), aria: t('stepAria2') },
    { title: t('stepShort3'), aria: t('stepAria3') },
    { title: t('stepShort4'), aria: t('stepAria4') },
    { title: t('stepShort5'), aria: t('stepAria5') },
  ];

  const inviteUrl = createdId ? `${window.location.origin}/i/${createdId}` : '';

  return (
    <>
      <main className="wrap">
        <div className="wizard-tabs" id="wizTabs">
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
          <div className="card panel" id="panelCard">
            <form autoComplete="off" onSubmit={onSubmit}>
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
                {step < STEPS - 1 ? (
                  <button className="btn" type="button" onClick={onNext}>
                    {t('next')}
                  </button>
                ) : (
                  <button className="btn" type="submit" disabled={submitting}>
                    {submitting ? t('creating') : t('create')}
                  </button>
                )}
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

      {createdId && (
        <div className="consent-gate">
          <div className="consent-card card created-card">
            <h2>{t('createdTitle')}</h2>
            <p className="muted">{t('createdLead')}</p>
            <input className="input" readOnly value={inviteUrl} onFocus={(e) => e.target.select()} />
            <div className="created-actions">
              <button
                type="button"
                className="btn"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(inviteUrl);
                    showToast(t('copyLink'));
                  } catch {
                    showToast(inviteUrl);
                  }
                }}
              >
                {t('copy')}
              </button>
              <button type="button" className="btn ghost" onClick={() => navigate(`/i/${createdId}`)}>
                {t('openInvite')}
              </button>
            </div>
            <button
              type="button"
              className="btn ghost block"
              style={{ marginTop: 12 }}
              onClick={() => {
                setCreatedId('');
                setState(createInitialState(lang));
                setStep(0);
              }}
            >
              {t('createAnother')}
            </button>
          </div>
        </div>
      )}

      <Toast message={toast} />
      <ConsentGate
        open={consentOpen}
        onAccept={() => {
          try {
            localStorage.setItem(CONSENT_KEY, new Date().toISOString());
          } catch {
            /* ignore */
          }
          setConsentOpen(false);
        }}
      />
    </>
  );
}
