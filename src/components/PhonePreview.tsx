import { useEffect, useRef } from 'react';
import { useI18n } from '../i18n/I18nContext';
import type { InviteState } from '../lib/constants';
import { wireAnswers } from '../lib/answers';
import { mountInviteOpening } from '../lib/inviteOpening';
import { fillPreviewVars, formatDisplayDateTime, localParts, pad2 } from '../lib/media';
import { MediaImage } from './MediaImage';
import { VibeLayer } from './VibeLayer';

type Props = {
  state: InviteState;
  step: number;
  openingPreview: boolean;
  scheduledPreviewMode: 'countdown' | 'ready';
  onOpeningDone: () => void;
  onReplayOpening: () => void;
};

function formatRemain(ms: number) {
  if (!Number.isFinite(ms) || ms <= 0) return '00:00:00';
  const total = Math.floor(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 48) {
    const d = Math.floor(h / 24);
    return `${d}d ${pad2(h % 24)}:${pad2(m)}:${pad2(s)}`;
  }
  return `${pad2(h)}:${pad2(m)}:${pad2(s)}`;
}

export function PhonePreview({
  state,
  step,
  openingPreview,
  scheduledPreviewMode,
  onOpeningDone,
  onReplayOpening,
}: Props) {
  const { t, lang } = useI18n();
  const screenRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const zoneRef = useRef<HTMLDivElement>(null);
  const yesRef = useRef<HTMLButtonElement>(null);
  const noRef = useRef<HTMLButtonElement>(null);
  const remainRef = useRef<HTMLSpanElement>(null);

  const showOpening =
    step === 0 &&
    openingPreview &&
    state.opening !== 'none' &&
    state.opening !== 'scheduled';

  let caption = t('pvAsk');
  if (step === 1) caption = t('pvConfirm');
  else if (step === 2) caption = t('pvDate');
  else if (step === 3) caption = t('pvAct');
  else if (step === 4) caption = t('pvFinal');
  else if (state.opening === 'scheduled') {
    caption =
      scheduledPreviewMode === 'ready' ? t('pvScheduledReady') : t('pvScheduledWait');
  }
  if (showOpening) caption = t('pvTryGesture');

  useEffect(() => {
    if (!showOpening || !screenRef.current || !contentRef.current) return;
    if (state.opening === 'none' || state.opening === 'scheduled') return;
    return mountInviteOpening(screenRef.current, {
      variant: state.opening,
      theme: state.theme,
      target: contentRef.current,
      title: state.openingTitle,
      hint: state.openingHint,
      skipLabel: t('skipOpeningFull'),
      directionRibbon: t('directionRibbon'),
      directionHeart: t('directionHeart'),
      directionNote: t('directionNote'),
      noteBody: t('noteBody'),
      noteSign: t('noteSign'),
      noteEmboss: t('noteEmboss'),
      noteCaption: t('noteCaption'),
      onOpen: onOpeningDone,
    });
  }, [
    showOpening,
    state.opening,
    state.theme,
    state.openingTitle,
    state.openingHint,
    onOpeningDone,
    t,
  ]);

  useEffect(() => {
    if (step !== 0 || state.opening === 'scheduled' || showOpening) return;
    return wireAnswers({
      yes: yesRef.current,
      no: noRef.current,
      zone: zoneRef.current,
      bounds: screenRef.current,
      yesAnim: state.yesAnim,
      noAnim: state.noAnim,
      lang,
    });
  }, [
    step,
    state.yesAnim,
    state.noAnim,
    state.yesText,
    state.noText,
    state.question,
    state.opening,
    showOpening,
    lang,
  ]);

  useEffect(() => {
    if (step !== 0 || state.opening !== 'scheduled' || scheduledPreviewMode !== 'countdown') return;
    const tick = () => {
      if (remainRef.current) {
        remainRef.current.textContent = formatRemain(Date.parse(state.openAt) - Date.now());
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [step, state.opening, state.openAt, scheduledPreviewMode]);

  const activityName = state.activities.find((a) => a.name.trim())?.name;
  const demos = { date: t('demoDate'), time: t('demoTime'), activity: t('demoActivity') };
  const image =
    step === 0
      ? state.opening === 'scheduled'
        ? ''
        : state.image1
      : step === 1
        ? state.image2
        : step === 2
          ? state.imageDate
          : step === 3
            ? state.imageAct
            : state.imageFinal;

  const title =
    step === 0
      ? state.opening === 'scheduled'
        ? ''
        : state.question || t('yourQuestion')
      : step === 1
        ? state.confirmTitle
        : step === 2
          ? state.dateTitle
          : step === 3
            ? state.actTitle
            : state.finalTitle;

  const sub =
    step === 1
      ? state.confirmSub
      : step === 3
        ? state.actSub
        : step === 4
          ? fillPreviewVars(state.finalDesc, activityName, demos)
          : '';

  return (
    <div className="preview-col">
      <div className="phone">
        <div className="notch" />
        <div
          ref={screenRef}
          className={`screen theme-${state.theme}${step === 3 ? ' preview-activity' : ''}${
            step === 2 && state.dateMode === 'suggested' ? ' preview-date' : ''
          }`}
          id="pvScreen"
        >
          <VibeLayer theme={state.theme} />
          <div className="pv-content" id="pvContent" ref={contentRef}>
            {step === 0 && state.opening === 'scheduled' ? (
              <div className="pv-body pv-schedule-body">
                <MediaImage src={state.scheduledSticker} />
                <div className="q">{state.openingTitle || t('waitingTitle')}</div>
                {scheduledPreviewMode === 'countdown' ? (
                  <>
                    <div className="pv-sub">{state.openingHint || t('waitingHint')}</div>
                    <div className="schedule-countdown">
                      <span ref={remainRef}>00:00:00</span>
                      {state.openAt && (
                        <small>
                          {localParts(state.openAt).date} · {localParts(state.openAt).time}
                        </small>
                      )}
                    </div>
                  </>
                ) : (
                  <div className="pv-answers">
                    <button className="mini-btn mini-yes" type="button">
                      {t('pvOpenBtn')}
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <>
                {image ? <MediaImage src={image} /> : null}
                {title ? (
                  <div className="q" id="pvTitle">
                    {title}
                  </div>
                ) : null}
                {sub ? (
                  <div className="pv-sub" id="pvSub">
                    {sub}
                  </div>
                ) : null}
                <div className="pv-body" id="pvBody">
                  {step === 0 && (
                    <div className="pv-answers" ref={zoneRef}>
                      <button ref={yesRef} className="mini-btn mini-yes" type="button">
                        {state.yesText}
                      </button>
                      <button ref={noRef} className="mini-btn mini-no" type="button">
                        {state.noText}
                      </button>
                    </div>
                  )}
                  {step === 1 && (
                    <div className="pv-answers">
                      <button className="mini-btn mini-yes" type="button">
                        {state.confirmBtn}
                      </button>
                    </div>
                  )}
                  {step === 2 && (
                    <>
                      {state.dateMode === 'suggested' && state.dateOptions.some(Boolean) ? (
                        <div className="date-options-preview">
                          {state.dateOptions.filter(Boolean).map((iso, i) => {
                            const [d = '', tm = ''] = iso.split('T');
                            return (
                              <button key={i} type="button" className="date-option-chip">
                                {d ? formatDisplayDateTime(d, tm) : '—'}
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="date-fields-preview">
                          <div className="date-field-fake">{t('date')}</div>
                          <div className="date-field-fake">{t('time')}</div>
                        </div>
                      )}
                      <div className="pv-answers">
                        <button className="mini-btn mini-yes" type="button">
                          {state.dateBtn}
                        </button>
                      </div>
                    </>
                  )}
                  {step === 3 && (
                    <div className="act-cards">
                      {state.activities.filter((a) => a.name.trim()).length === 0 ? (
                        <div className="pv-chips">
                          <div className="pv-chip">{t('pvAddActs')}</div>
                        </div>
                      ) : (
                        state.activities
                          .filter((a) => a.name.trim())
                          .map((a, i) => (
                            <button key={`${i}-${a.name}`} type="button" className="act-card">
                              <span className="act-emoji">{a.emoji}</span>
                              <span className="act-name">{a.name}</span>
                            </button>
                          ))
                      )}
                    </div>
                  )}
                  {step === 4 && (
                    <>
                      {state.album.length > 0 && (
                        <div className="pv-album">
                          {state.album.slice(0, 4).map((p, i) => (
                            <img key={i} src={p.url} alt="" loading="lazy" />
                          ))}
                          {state.album.length > 4 && (
                            <span className="pv-album-more">+{state.album.length - 4}</span>
                          )}
                        </div>
                      )}
                      {state.voice && (
                        <div className="pv-voice">
                          <span>▶</span> {t('pvVoice')}
                        </div>
                      )}
                      {state.secretMsg.trim() && (
                        <div className="pv-secret">{t('pvSecret')}</div>
                      )}
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      <p className="muted" style={{ textAlign: 'center', marginTop: 14, fontSize: 14 }} id="pvCaption">
        {caption}
      </p>
      {step === 0 && state.opening !== 'none' && state.opening !== 'scheduled' && (
        <button type="button" className="btn ghost mini opening-replay" onClick={onReplayOpening}>
          {t('tryOpening')}
        </button>
      )}
    </div>
  );
}
