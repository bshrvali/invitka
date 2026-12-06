import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { MediaImage } from '../components/MediaImage';
import { VibeLayer } from '../components/VibeLayer';
import { useI18n } from '../i18n/I18nContext';
import { wireAnswers } from '../lib/answers';
import { mountInviteOpening } from '../lib/inviteOpening';
import {
  fillPreviewVars,
  formatDisplayDate,
  formatDisplayDateTime,
  formatDisplayTime,
  isPastDateTime,
  pad2,
  todayISODate,
} from '../lib/media';
import { parseYouTubeId, youtubeCommand, youtubeEmbedSrc } from '../lib/youtube';
import {
  cacheInviteLocally,
  fetchRemoteInvite,
  getAnswer,
  getInvite,
  publishAnswer,
  type InviteAnswer,
  type InviteRecord,
} from '../lib/storage';
import { requestBrowserLocation, trackInviteVisit } from '../lib/visits';

type Phase =
  | 'loading'
  | 'missing'
  | 'locked'
  | 'opening'
  | 'ask'
  | 'confirm'
  | 'date'
  | 'activity'
  | 'final';

function formatRemainParts(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return { days, hours, minutes, seconds };
}

export function InvitePage() {
  const { id = '' } = useParams();
  const { t, lang, setLang } = useI18n();
  const [record, setRecord] = useState<InviteRecord | null>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [answer, setAnswer] = useState<InviteAnswer | null>(null);
  const [pickedDate, setPickedDate] = useState('');
  const [pickedTime, setPickedTime] = useState('');
  const [pickedOption, setPickedOption] = useState('');
  const [pickedActivities, setPickedActivities] = useState<
    { emoji: string; name: string }[]
  >([]);
  const [customAct, setCustomAct] = useState('');
  const [dateError, setDateError] = useState('');
  const [secretOpen, setSecretOpen] = useState(false);
  const [albumIndex, setAlbumIndex] = useState(0);
  const [ytReady, setYtReady] = useState(false);
  const [remain, setRemain] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  const stageRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const zoneRef = useRef<HTMLDivElement>(null);
  const yesRef = useRef<HTMLButtonElement>(null);
  const noRef = useRef<HTMLButtonElement>(null);
  const ytRef = useRef<HTMLIFrameElement>(null);
  const trackedYes = useRef(false);

  const state = record?.state;
  const musicId = state?.music ? parseYouTubeId(state.music) : '';
  const musicActive =
    !!musicId && (phase === 'ask' || phase === 'confirm' || phase === 'date' || phase === 'activity' || phase === 'final');

  useEffect(() => {
    let cancelled = false;
    trackedYes.current = false;
    setPhase('loading');
    setRecord(null);
    setYtReady(false);

    const applyInvite = (found: InviteRecord) => {
      setRecord(found);
      setLang(found.lang);
      const existing = getAnswer(id);
      if (existing) {
        setAnswer(existing);
        setPhase('final');
        return;
      }
      setAnswer(null);
      const s = found.state;
      if (s.opening === 'scheduled') {
        const stamp = Date.parse(s.openAt);
        if (Number.isFinite(stamp) && stamp > Date.now()) {
          setPhase('locked');
          return;
        }
        setPhase('ask');
        return;
      }
      if (s.opening !== 'none') setPhase('opening');
      else setPhase('ask');
    };

    void (async () => {
      let found = getInvite(id);
      if (!found) {
        found = await fetchRemoteInvite(id);
        if (found) cacheInviteLocally(found);
      }
      if (cancelled) return;
      if (!found) {
        setPhase('missing');
        return;
      }
      applyInvite(found);
    })();

    return () => {
      cancelled = true;
    };
  }, [id, setLang]);

  useEffect(() => {
    if (phase !== 'locked' || !state?.openAt) return;
    const tick = () => {
      const ms = Date.parse(state.openAt) - Date.now();
      setRemain(formatRemainParts(ms));
      if (ms <= 0) setPhase('ask');
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [phase, state?.openAt]);

  useEffect(() => {
    if (phase !== 'opening' || !state || !stageRef.current || !cardRef.current) return;
    if (state.opening === 'none' || state.opening === 'scheduled') {
      setPhase('ask');
      return;
    }
    return mountInviteOpening(stageRef.current, {
      variant: state.opening,
      theme: state.theme,
      target: cardRef.current,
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
      onOpen: () => setPhase('ask'),
    });
  }, [phase, state, t]);

  // Keep retrying unmute/play briefly after Yes — iframe may still be loading.
  useEffect(() => {
    if (!ytReady || !musicId) return;
    const tick = () => {
      youtubeCommand(ytRef.current, 'unMute');
      youtubeCommand(ytRef.current, 'playVideo');
    };
    tick();
    const timer = window.setInterval(tick, 500);
    const stop = window.setTimeout(() => window.clearInterval(timer), 4000);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(stop);
    };
  }, [ytReady, musicId]);

  useEffect(() => {
    if (phase !== 'ask' || !state) return;
    return wireAnswers({
      yes: yesRef.current,
      no: noRef.current,
      zone: zoneRef.current,
      bounds: stageRef.current,
      yesAnim: state.yesAnim,
      noAnim: state.noAnim,
      lang,
      onYes: () => {
        // Reload unmuted inside the click gesture — browsers allow autoplay with sound then.
        if (musicId && ytRef.current) {
          ytRef.current.src = youtubeEmbedSrc(musicId, {
            autoplay: true,
            mute: false,
            origin: window.location.origin,
          });
          youtubeCommand(ytRef.current, 'unMute');
          youtubeCommand(ytRef.current, 'playVideo');
          setYtReady(true);
        }
        setPhase('confirm');

        // Count as a real open only after Yes; ask for location in the same gesture chain.
        if (!trackedYes.current) {
          trackedYes.current = true;
          void (async () => {
            const location = state.askLocation
              ? await requestBrowserLocation()
              : {
                  lat: null,
                  lng: null,
                  accuracy: null,
                  locationStatus: 'skipped' as const,
                };
            await trackInviteVisit(id, location);
          })();
        }
      },
    });
  }, [
    phase,
    state,
    state?.yesAnim,
    state?.noAnim,
    state?.yesText,
    state?.noText,
    state?.askLocation,
    lang,
    musicId,
    id,
  ]);

  const suggestedDates = useMemo(
    () => (state?.dateMode === 'suggested' ? state.dateOptions.filter(Boolean) : []),
    [state?.dateMode, state?.dateOptions],
  );

  const activityChoices = useMemo(
    () => (state?.activities ?? []).filter((a) => a.name.trim()),
    [state?.activities],
  );

  const minDate = todayISODate();
  const multiActs = !!state?.actAllowMulti;

  // Single choice → pre-select so the recipient can tap Continue without picking first.
  useEffect(() => {
    if (phase !== 'date' || !state || state.dateMode !== 'suggested') return;
    const future = suggestedDates.filter((iso) => {
      const [d = '', tm = ''] = iso.split('T');
      return !isPastDateTime(d, tm || '23:59');
    });
    if (future.length !== 1) return;
    const iso = future[0]!;
    const [d = '', tm = ''] = iso.split('T');
    setPickedOption(iso);
    setPickedDate(d);
    setPickedTime(tm);
    setDateError('');
  }, [phase, state, suggestedDates]);

  useEffect(() => {
    if (phase !== 'activity') return;
    if (activityChoices.length !== 1) return;
    setPickedActivities([activityChoices[0]!]);
    setCustomAct('');
  }, [phase, activityChoices]);

  const finish = (
    activities: { emoji: string; name: string }[],
    date: string,
    time: string,
  ) => {
    const payload: InviteAnswer = {
      answeredAt: new Date().toISOString(),
      date,
      time,
      activity: activities.map((a) => a.name).join(', '),
      activityEmoji: activities.map((a) => a.emoji).join(''),
    };
    setAnswer(payload);
    setPhase('final');
    void publishAnswer(id, payload).catch(() => undefined);
  };

  const prettyDate = useMemo(() => {
    if (!answer?.date && !pickedDate) return t('demoDate').replace(/[«»"]/g, '');
    return formatDisplayDate(answer?.date || pickedDate);
  }, [answer, pickedDate, t]);

  const prettyTime = useMemo(() => {
    const raw = answer?.time || pickedTime || t('demoTime').replace(/[«»"]/g, '');
    return formatDisplayTime(raw) || raw;
  }, [answer, pickedTime, t]);

  const prettyDateTime = useMemo(() => {
    if (!answer?.date && !pickedDate) return '';
    return formatDisplayDateTime(answer?.date || pickedDate, answer?.time || pickedTime);
  }, [answer, pickedDate, pickedTime]);

  const dateIsPast = !!pickedDate && isPastDateTime(pickedDate, pickedTime || '23:59');
  const canConfirmDate =
    state?.dateMode === 'suggested'
      ? !!pickedOption && !dateIsPast
      : !!pickedDate && !!pickedTime && !dateIsPast;

  const toggleActivity = (a: { emoji: string; name: string }) => {
    setCustomAct('');
    setPickedActivities((prev) => {
      const exists = prev.some((x) => x.name === a.name && x.emoji === a.emoji);
      if (multiActs) {
        if (exists) return prev.filter((x) => !(x.name === a.name && x.emoji === a.emoji));
        return [...prev, a];
      }
      return exists ? [] : [a];
    });
  };

  if (phase === 'loading') return null;

  if (phase === 'missing' || !state) {
    return (
      <main className="wrap invite-missing">
        <div className="card panel" style={{ maxWidth: 480, margin: '60px auto', textAlign: 'center' }}>
          <h2>{t('inviteNotFound')}</h2>
          <p className="muted">{t('inviteNotFoundLead')}</p>
          <Link className="btn" to="/">
            {t('goCreate')}
          </Link>
        </div>
      </main>
    );
  }

  const finalText = fillPreviewVars(state.finalDesc, answer?.activity, {
    date: `«${prettyDate}»`,
    time: `«${prettyTime}»`,
    activity: answer?.activity ? `«${answer.activity}»` : t('demoActivity'),
  });

  return (
    <main className="invite-page">
      {musicActive ? (
        <iframe
          ref={ytRef}
          className={`yt-bg-player${ytReady ? ' on' : ''}`}
          title="music"
          src={youtubeEmbedSrc(musicId, {
            autoplay: true,
            mute: true,
            origin: typeof window !== 'undefined' ? window.location.origin : undefined,
          })}
          allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : null}

      <div ref={stageRef} className={`invite-stage theme-${state.theme} stage`}>
        <VibeLayer theme={state.theme} />

        {phase === 'locked' && (
          <div className="invite-card">
            <MediaImage src={state.scheduledSticker || state.image1} />
            <h1 className="invite-q">{state.openingTitle || t('waitingTitle')}</h1>
            <p className="invite-sub">{state.openingHint || t('waitingHint')}</p>
            <div className="invite-countdown">
              {remain.days > 0 && (
                <div>
                  <b>{remain.days}</b>
                  <small>{t('days')}</small>
                </div>
              )}
              <div>
                <b>{pad2(remain.hours)}</b>
                <small>{t('hours')}</small>
              </div>
              <div>
                <b>{pad2(remain.minutes)}</b>
                <small>{t('minutes')}</small>
              </div>
              <div>
                <b>{pad2(remain.seconds)}</b>
                <small>{t('seconds')}</small>
              </div>
            </div>
          </div>
        )}

        {(phase === 'opening' || phase === 'ask') && (
          <div className="invite-card" ref={cardRef}>
            {state.image1 ? <MediaImage src={state.image1} /> : null}
            <h1 className="invite-q">{state.question}</h1>
            <div className="pv-answers invite-answers" ref={zoneRef}>
              <button ref={yesRef} type="button" className="mini-btn mini-yes">
                {state.yesText}
              </button>
              <button ref={noRef} type="button" className="mini-btn mini-no">
                {state.noText}
              </button>
            </div>
          </div>
        )}

        {phase === 'confirm' && (
          <div className="invite-card">
            {state.image2 ? <MediaImage src={state.image2} /> : null}
            <h1 className="invite-q">{state.confirmTitle}</h1>
            {state.confirmSub ? <p className="invite-sub">{state.confirmSub}</p> : null}
            <div className="pv-answers">
              <button type="button" className="mini-btn mini-yes" onClick={() => setPhase('date')}>
                {state.confirmBtn}
              </button>
            </div>
          </div>
        )}

        {phase === 'date' && (
          <div className="invite-card">
            {state.imageDate ? <MediaImage src={state.imageDate} /> : null}
            <h1 className="invite-q">{state.dateTitle}</h1>
            {state.dateMode === 'suggested' ? (
              <div className="date-options-preview invite-options">
                {suggestedDates.map((iso) => {
                  const [d = '', tm = ''] = iso.split('T');
                  const past = isPastDateTime(d, tm || '23:59');
                  const selected = pickedOption === iso;
                  return (
                    <button
                      key={iso}
                      type="button"
                      className={`date-option-chip${selected ? ' on' : ''}${past ? ' muted' : ''}`}
                      disabled={past}
                      onClick={() => {
                        setPickedOption(iso);
                        setPickedDate(d);
                        setPickedTime(tm);
                        setDateError('');
                      }}
                    >
                      {formatDisplayDateTime(d, tm)}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="invite-date-fields">
                <label className="field">
                  <span className="lbl">{t('pickDate')}</span>
                  <input
                    className="input"
                    type="date"
                    min={minDate}
                    value={pickedDate}
                    onChange={(e) => {
                      setPickedDate(e.target.value);
                      setDateError('');
                    }}
                  />
                </label>
                <label className="field">
                  <span className="lbl">{t('pickTime')}</span>
                  <input
                    className="input"
                    type="time"
                    value={pickedTime}
                    onChange={(e) => {
                      setPickedTime(e.target.value);
                      setDateError('');
                    }}
                  />
                </label>
              </div>
            )}
            {dateError ? <p className="invite-sub">{dateError}</p> : null}
            <div className="pv-answers">
              <button
                type="button"
                className="mini-btn mini-yes"
                disabled={!canConfirmDate}
                onClick={() => {
                  if (dateIsPast) {
                    setDateError(t('pastDateBlocked'));
                    return;
                  }
                  setPhase('activity');
                }}
              >
                {state.dateBtn || t('confirmDate')}
              </button>
            </div>
          </div>
        )}

        {phase === 'activity' && (
          <div className="invite-card">
            {state.imageAct ? <MediaImage src={state.imageAct} /> : null}
            <h1 className="invite-q">{state.actTitle}</h1>
            {state.actSub ? <p className="invite-sub">{state.actSub}</p> : null}
            {multiActs ? <p className="invite-sub muted">{t('actMultiHint')}</p> : null}
            <div className="act-cards invite-acts">
              {activityChoices.map((a, i) => {
                const selected = pickedActivities.some(
                  (x) => x.name === a.name && x.emoji === a.emoji,
                );
                return (
                  <button
                    key={`${i}-${a.name}`}
                    type="button"
                    className={`act-card${selected ? ' on' : ''}`}
                    aria-pressed={selected}
                    onClick={() => toggleActivity(a)}
                  >
                    <span className="act-emoji">{a.emoji}</span>
                    <span className="act-name">{a.name}</span>
                  </button>
                );
              })}
            </div>
            {state.actAllowCustom !== false && (
              <div className="invite-custom-act">
                <label className="field">
                  <span className="lbl">{t('actCustomOption')}</span>
                  <input
                    className="input"
                    placeholder={t('actCustomPh')}
                    value={customAct}
                    onChange={(e) => {
                      setCustomAct(e.target.value);
                      if (!multiActs && e.target.value.trim()) setPickedActivities([]);
                    }}
                  />
                </label>
              </div>
            )}
            <div className="pv-answers">
              <button
                type="button"
                className="mini-btn mini-yes"
                disabled={
                  multiActs
                    ? pickedActivities.length === 0 && !customAct.trim()
                    : pickedActivities.length === 0 && !customAct.trim()
                }
                onClick={() => {
                  const chosen = [...pickedActivities];
                  if (customAct.trim()) {
                    if (multiActs) chosen.push({ emoji: '✨', name: customAct.trim() });
                    else {
                      finish([{ emoji: '✨', name: customAct.trim() }], pickedDate, pickedTime);
                      return;
                    }
                  }
                  if (!chosen.length) return;
                  finish(chosen, pickedDate, pickedTime);
                }}
              >
                {t('actCustomConfirm')}
              </button>
            </div>
          </div>
        )}

        {phase === 'final' && (
          <div className="invite-card invite-final">
            {state.imageFinal ? <MediaImage src={state.imageFinal} /> : null}
            <h1 className="invite-q">{state.finalTitle}</h1>
            <p className="invite-sub">{finalText}</p>
            {answer && (
              <p className="invite-badge">
                {answer.activityEmoji} {answer.activity}
                {prettyDateTime ? ` · ${prettyDateTime}` : ` · ${prettyDate} · ${prettyTime}`}
              </p>
            )}

            {state.album.length > 0 && (
              <div className="invite-album">
                <img src={state.album[albumIndex]?.url} alt="" />
                {state.album[albumIndex]?.caption ? <p>{state.album[albumIndex].caption}</p> : null}
                {state.album.length > 1 && (
                  <div className="invite-album-nav">
                    <button
                      type="button"
                      className="btn ghost mini"
                      onClick={() =>
                        setAlbumIndex((i) => (i - 1 + state.album.length) % state.album.length)
                      }
                    >
                      ‹
                    </button>
                    <span>
                      {albumIndex + 1}/{state.album.length}
                    </span>
                    <button
                      type="button"
                      className="btn ghost mini"
                      onClick={() => setAlbumIndex((i) => (i + 1) % state.album.length)}
                    >
                      ›
                    </button>
                  </div>
                )}
              </div>
            )}

            {state.voice && <audio className="voice-player invite-voice" controls src={state.voice} />}

            {state.secretMsg.trim() && (
              <button
                type="button"
                className={`invite-secret${secretOpen ? ' open' : ''}`}
                onClick={() => setSecretOpen(true)}
              >
                {secretOpen ? (
                  <>
                    <strong>{t('secretOpened')}</strong>
                    <span>{state.secretMsg}</span>
                  </>
                ) : (
                  t('secretTap')
                )}
              </button>
            )}

            <p className="invite-foot muted">
              {answer ? t('answerSaved') : t('alreadyAnswered')} · {t('shareHint')}
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
