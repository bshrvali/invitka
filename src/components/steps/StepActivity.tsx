import { useState } from 'react';
import { useI18n } from '../../i18n/I18nContext';
import { ACT_MAX, actPresets, type InviteState } from '../../lib/constants';
import { ImagePicker } from '../ImagePicker';

type Props = {
  state: InviteState;
  patch: (p: Partial<InviteState>) => void;
  onToast: (msg: string) => void;
  status: string;
  setStatus: (s: string) => void;
};

const norm = (name: string) => name.trim().toLocaleLowerCase();

export function StepActivity({ state, patch, onToast, status, setStatus }: Props) {
  const { t, lang } = useI18n();
  const [category, setCategory] = useState(0);
  const presets = actPresets(lang);
  const full = state.activities.length >= ACT_MAX;

  const togglePreset = (emoji: string, name: string) => {
    const selected = state.activities.some((a) => norm(a.name) === norm(name));
    if (selected) {
      const activities = state.activities.filter((a) => norm(a.name) !== norm(name));
      patch({ activities });
      setStatus(`${name} · ${activities.length}/${ACT_MAX}`);
      return;
    }
    if (full) return;
    const activities = [...state.activities, { emoji, name }];
    patch({ activities });
    setStatus(`${name} · ${activities.length}/${ACT_MAX}`);
  };

  return (
    <section className="wstep">
      <h2>{t('step4Title')}</h2>
      <p className="muted mb">{t('step4Lead')}</p>

      <label className="field">
        <span className="lbl">{t('screenTitle')}</span>
        <textarea
          className="input"
          maxLength={200}
          value={state.actTitle}
          onChange={(e) => patch({ actTitle: e.target.value })}
        />
      </label>
      <label className="field">
        <span className="lbl">{t('confirmSubLabel')}</span>
        <input
          className="input"
          maxLength={200}
          value={state.actSub}
          onChange={(e) => patch({ actSub: e.target.value })}
        />
      </label>

      <label className="act-allow-custom">
        <input
          type="checkbox"
          checked={!!state.actAllowCustom}
          onChange={(e) => patch({ actAllowCustom: e.target.checked })}
        />
        <span>
          <strong>{t('actAllowCustom')}</strong>
          <small>{t('actAllowCustomHint')}</small>
        </span>
      </label>

      <label className="act-allow-custom">
        <input
          type="checkbox"
          checked={!!state.actAllowMulti}
          onChange={(e) => patch({ actAllowMulti: e.target.checked })}
        />
        <span>
          <strong>{t('actAllowMulti')}</strong>
          <small>{t('actAllowMultiHint')}</small>
        </span>
      </label>

      <div className="act-heading">
        <span className="lbl">{t('options')}</span>
        <span className="muted">{t('ofMax', { n: state.activities.length, max: ACT_MAX })}</span>
      </div>

      <details className="act-presets">
        <summary>
          <span className="act-presets-icon" aria-hidden="true">
            ✨
          </span>
          <span className="act-presets-copy">
            <strong>{t('readyIdeas')}</strong>
            <span>{t('forYourDate')}</span>
          </span>
          <span className="act-presets-toggle">
            <span className="act-presets-open-label">{t('open')}</span>
            <span className="act-presets-close-label">{t('collapse')}</span>
          </span>
        </summary>
        <div className="act-presets-body">
          <div className="act-categories" role="group">
            {presets.map((c, i) => (
              <button
                key={c.name}
                type="button"
                aria-pressed={i === category}
                onClick={() => setCategory(i)}
              >
                {c.name}
              </button>
            ))}
          </div>
          <p className="act-preset-hint">{full ? t('presetFull') : t('presetHint')}</p>
          <div className="act-preset-list" role="group">
            {presets[category].items.map(([emoji, name]) => {
              const selected = state.activities.some((a) => norm(a.name) === norm(name));
              return (
                <button
                  key={name}
                  type="button"
                  aria-pressed={selected}
                  disabled={full && !selected}
                  onClick={() => togglePreset(emoji, name)}
                >
                  <span aria-hidden="true">{emoji}</span>
                  {name}
                  <span aria-hidden="true">{selected ? '✓' : '+'}</span>
                </button>
              );
            })}
          </div>
        </div>
      </details>

      <div className="act-list">
        {state.activities.map((a, i) => (
          <div className="act-row" key={i}>
            <input
              className="input emoji"
              maxLength={4}
              value={a.emoji}
              aria-label={t('emojiOpt', { n: i + 1 })}
              onChange={(e) => {
                const activities = state.activities.map((x, j) =>
                  j === i ? { ...x, emoji: e.target.value } : x,
                );
                patch({ activities });
              }}
            />
            <input
              className="input aname"
              maxLength={60}
              placeholder={t('actName')}
              value={a.name}
              aria-label={t('nameOpt', { n: i + 1 })}
              onChange={(e) => {
                const activities = state.activities.map((x, j) =>
                  j === i ? { ...x, name: e.target.value } : x,
                );
                patch({ activities });
              }}
            />
            <button
              type="button"
              className="del"
              title={t('delete')}
              onClick={() => {
                const activities = state.activities.filter((_, j) => j !== i);
                patch({ activities });
                setStatus(`${activities.length}/${ACT_MAX}`);
              }}
            >
              ×
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        className="btn ghost"
        style={{ marginTop: 6 }}
        disabled={full}
        onClick={() => {
          if (full) {
            onToast(t('maxActs'));
            return;
          }
          patch({ activities: [...state.activities, { emoji: '✨', name: '' }] });
        }}
      >
        {t('addOwn')}
      </button>
      <span className="act-status" role="status">
        {status}
      </span>

      <div className="lbl" style={{ marginTop: 20 }}>
        {t('screenImage')}
      </div>
      <ImagePicker value={state.imageAct} onChange={(imageAct) => patch({ imageAct })} onToast={onToast} />
    </section>
  );
}
