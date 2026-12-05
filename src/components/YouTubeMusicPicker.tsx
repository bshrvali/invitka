import { useMemo, useState } from 'react';
import { useI18n } from '../i18n/I18nContext';
import { parseYouTubeId, youtubeThumb, YOUTUBE_PRESETS } from '../lib/youtube';

type Props = {
  value: string;
  onChange: (music: string) => void;
  onToast: (msg: string) => void;
};

export function YouTubeMusicPicker({ value, onChange, onToast }: Props) {
  const { t, lang } = useI18n();
  const [draft, setDraft] = useState(value);
  const id = useMemo(() => parseYouTubeId(value), [value]);

  const apply = (raw: string) => {
    const next = parseYouTubeId(raw);
    if (!raw.trim()) {
      onChange('');
      setDraft('');
      return;
    }
    if (!next) {
      onToast(t('musicInvalid'));
      return;
    }
    onChange(next);
    setDraft(raw.trim());
    onToast(t('musicPicked'));
  };

  return (
    <div className="yt-music">
      <div className={`track${value ? '' : ' on'}`} style={{ marginBottom: 10 }}>
        <button
          type="button"
          className="track-pick wide"
          aria-pressed={!value}
          onClick={() => {
            onChange('');
            setDraft('');
          }}
        >
          <span className="track-disc" aria-hidden="true">
            ∅
          </span>
          <span className="track-name">{t('noMusic')}</span>
        </button>
      </div>

      <label className="field">
        <span className="lbl">{t('musicUrlLabel')}</span>
        <input
          className="input"
          placeholder={t('musicUrlPh')}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => apply(draft)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              apply(draft);
            }
          }}
        />
      </label>
      <p className="hint" style={{ marginTop: -8 }}>
        {t('musicHint')}
      </p>

      {id ? (
        <div className="yt-picked">
          <img src={youtubeThumb(id)} alt="" />
          <div>
            <strong>YouTube</strong>
            <code>{id}</code>
            <button type="button" className="btn ghost mini" onClick={() => apply('')}>
              {t('musicClear')}
            </button>
          </div>
        </div>
      ) : null}

      <div className="lbl" style={{ marginTop: 12 }}>
        {t('musicPresets')}
      </div>
      <div className="yt-presets">
        {YOUTUBE_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`yt-preset${value === p.id ? ' on' : ''}`}
            aria-pressed={value === p.id}
            onClick={() => apply(p.id)}
          >
            <img src={youtubeThumb(p.id)} alt="" />
            <span>{lang === 'az' ? p.titleAz : p.title}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
