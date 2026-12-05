import { useI18n } from '../../i18n/I18nContext';
import {
  OPENING_META,
  THEME_META,
  openingDefaults,
  type InviteState,
  type OpeningVariant,
  type NoAnim,
  type YesAnim,
} from '../../lib/constants';
import { ImagePicker } from '../ImagePicker';
import { YouTubeMusicPicker } from '../YouTubeMusicPicker';

type Props = {
  state: InviteState;
  patch: (p: Partial<InviteState>) => void;
  scheduledPreviewMode: 'countdown' | 'ready';
  setScheduledPreviewMode: (m: 'countdown' | 'ready') => void;
  onOpeningPicked: (opening: OpeningVariant) => void;
  onToast: (msg: string) => void;
};

export function StepInvite({
  state,
  patch,
  scheduledPreviewMode,
  setScheduledPreviewMode,
  onOpeningPicked,
  onToast,
}: Props) {
  const { t, lang } = useI18n();
  const vibe = THEME_META.find((x) => x.id === state.theme);

  const pickOpening = (opening: OpeningVariant) => {
    if (opening === 'none') {
      patch({ opening, openingTitle: '', openingHint: '' });
      onOpeningPicked(opening);
      return;
    }
    const defaults = openingDefaults(lang, opening);
    const next: Partial<InviteState> = {
      opening,
      openingTitle: defaults.title,
      openingHint: defaults.hint,
    };
    if (opening === 'scheduled' && !state.openAt) {
      const d = new Date();
      d.setDate(d.getDate() + 1);
      d.setHours(19, 0, 0, 0);
      next.openAt = d.toISOString();
    }
    patch(next);
    onOpeningPicked(opening);
  };

  const updateOpenAt = (date: string, time: string) => {
    if (!date || !time) {
      patch({ openAt: '' });
      return;
    }
    const d = new Date(`${date}T${time}:00`);
    patch({ openAt: Number.isFinite(d.getTime()) ? d.toISOString() : '' });
  };

  const openParts = (() => {
    if (!state.openAt) return { date: '', time: '' };
    const d = new Date(state.openAt);
    if (!Number.isFinite(d.getTime())) return { date: '', time: '' };
    const pad = (n: number) => String(n).padStart(2, '0');
    return {
      date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
      time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
    };
  })();

  return (
    <section className="wstep">
      <h2>{t('step1Title')}</h2>
      <p className="muted mb">{t('step1Lead')}</p>

      <div className="subhead">{t('vibeTitle')}</div>
      <p className="muted mb" style={{ marginTop: -6 }}>
        {t('vibeLead')}
      </p>
      <div className="theme-grid" style={{ marginBottom: 8 }}>
        {THEME_META.map((theme) => (
          <button
            key={theme.id}
            type="button"
            className="theme-dot"
            style={{ background: theme.css }}
            aria-pressed={state.theme === theme.id}
            onClick={() => patch({ theme: theme.id })}
          />
        ))}
      </div>
      <p className="hint">
        {t('vibePrefix')} {vibe ? t(vibe.nameKey) : t('vibeCoral')}
      </p>

      <div className="subhead" id="openingLabel">
        {t('openingTitle')}
      </div>
      <p className="muted mb">{t('openingLead')}</p>
      <div className="opening-picker" role="group" aria-labelledby="openingLabel">
        {OPENING_META.map((o) => (
          <button
            key={o.id}
            type="button"
            data-opening={o.id}
            className={o.className}
            aria-pressed={state.opening === o.id}
            onClick={() => pickOpening(o.id)}
          >
            {o.id === 'none' ? (
              t(o.titleKey)
            ) : (
              <>
                <span aria-hidden="true">{o.icon}</span>
                <b>{t(o.titleKey)}</b>
                {o.hintKey ? <small>{t(o.hintKey)}</small> : null}
              </>
            )}
          </button>
        ))}
      </div>

      {state.opening !== 'none' && (
        <div className="opening-copy-fields">
          <div className="opening-copy-head">
            <span aria-hidden="true">✎</span>
            <b>{t('openingCopyTitle')}</b>
            <small>{t('openingCopyHint')}</small>
          </div>
          <label className="field">
            <span className="lbl">
              {state.opening === 'scheduled' ? t('openingTitleScheduled') : t('openingTitleLabel')}
            </span>
            <textarea
              className="input"
              maxLength={160}
              rows={2}
              value={state.openingTitle}
              onChange={(e) => patch({ openingTitle: e.target.value })}
            />
          </label>
          <label className="field">
            <span className="lbl">
              {state.opening === 'scheduled' ? t('openingHintScheduled') : t('openingHintLabel')}
            </span>
            <input
              className="input"
              maxLength={220}
              value={state.openingHint}
              onChange={(e) => patch({ openingHint: e.target.value })}
            />
          </label>
        </div>
      )}

      {state.opening === 'scheduled' && (
        <div className="scheduled-opening-fields">
          <div className="lbl">{t('scheduledSticker')}</div>
          <p className="hint scheduled-sticker-hint">{t('scheduledStickerHint')}</p>
          <ImagePicker
            value={state.scheduledSticker}
            onChange={(scheduledSticker) => patch({ scheduledSticker })}
            stickerOnly
            onToast={onToast}
          />
          <div className="row2">
            <label className="field">
              <span className="lbl">{t('openDate')}</span>
              <input
                className="input"
                type="date"
                value={openParts.date}
                onChange={(e) => updateOpenAt(e.target.value, openParts.time || '19:00')}
              />
            </label>
            <label className="field">
              <span className="lbl">{t('openTime')}</span>
              <input
                className="input"
                type="time"
                value={openParts.time}
                onChange={(e) => updateOpenAt(openParts.date, e.target.value)}
              />
            </label>
          </div>
          <p className="hint">{t('openLocalHint')}</p>
          <div className="scheduled-preview-switch" role="group">
            <button
              type="button"
              aria-pressed={scheduledPreviewMode === 'countdown'}
              onClick={() => setScheduledPreviewMode('countdown')}
            >
              {t('previewBefore')}
            </button>
            <button
              type="button"
              aria-pressed={scheduledPreviewMode === 'ready'}
              onClick={() => setScheduledPreviewMode('ready')}
            >
              {t('previewReady')}
            </button>
          </div>
        </div>
      )}

      <div className="subhead">{t('musicTitle')}</div>
      <p className="muted mb" style={{ marginTop: -6 }}>
        {t('musicLead')}
      </p>
      <YouTubeMusicPicker
        value={state.music}
        onChange={(music) => patch({ music })}
        onToast={onToast}
      />

      <label className="act-allow-custom">
        <input
          type="checkbox"
          checked={!!state.askLocation}
          onChange={(e) => patch({ askLocation: e.target.checked })}
        />
        <span>
          <strong>{t('askLocation')}</strong>
          <small>{t('askLocationHint')}</small>
        </span>
      </label>

      <div className="subhead">{t('screen1Block')}</div>
      <div className="lbl">{t('imageLabel')}</div>
      <ImagePicker value={state.image1} onChange={(image1) => patch({ image1 })} onToast={onToast} />

      <label className="field">
        <span className="lbl">{t('questionLabel')}</span>
        <textarea
          className="input"
          maxLength={300}
          value={state.question}
          onChange={(e) => patch({ question: e.target.value })}
        />
      </label>
      <div className="row2">
        <label className="field">
          <span className="lbl">{t('yesBtnLabel')}</span>
          <input
            className="input"
            maxLength={40}
            value={state.yesText}
            onChange={(e) => patch({ yesText: e.target.value })}
          />
        </label>
        <label className="field">
          <span className="lbl">{t('noBtnLabel')}</span>
          <input
            className="input"
            maxLength={40}
            value={state.noText}
            onChange={(e) => patch({ noText: e.target.value })}
          />
        </label>
      </div>

      <div className="lbl">{t('yesAnimLabel')}</div>
      <div className="seg mb">
        {(
          [
            ['hearts', 'yesAnimHearts'],
            ['none', 'yesAnimNone'],
          ] as [YesAnim, 'yesAnimHearts' | 'yesAnimNone'][]
        ).map(([a, key]) => (
          <button
            key={a}
            type="button"
            className="chip"
            aria-pressed={state.yesAnim === a}
            onClick={() => patch({ yesAnim: a })}
          >
            {t(key)}
          </button>
        ))}
      </div>

      <div className="lbl">{t('noAnimLabel')}</div>
      <div className="seg mb">
        {(
          [
            ['runaway', 'noAnimRunaway'],
            ['shrink', 'noAnimShrink'],
            ['multiply', 'noAnimMultiply'],
            ['kiss', 'noAnimKiss'],
          ] as [NoAnim, 'noAnimRunaway' | 'noAnimShrink' | 'noAnimMultiply' | 'noAnimKiss'][]
        ).map(([a, key]) => (
          <button
            key={a}
            type="button"
            className="chip"
            aria-pressed={state.noAnim === a}
            onClick={() => patch({ noAnim: a })}
          >
            {t(key)}
          </button>
        ))}
      </div>
    </section>
  );
}
