import { useRef, useState } from 'react';
import { useI18n } from '../../i18n/I18nContext';
import { ALBUM_MAX, type InviteState } from '../../lib/constants';
import { downscale, readAsDataURL } from '../../lib/media';
import { ImagePicker } from '../ImagePicker';

type Props = {
  state: InviteState;
  patch: (p: Partial<InviteState>) => void;
  onToast: (msg: string) => void;
};

export function StepFinal({ state, patch, onToast }: Props) {
  const { t } = useI18n();
  const albumRef = useRef<HTMLInputElement>(null);
  const descRef = useRef<HTMLTextAreaElement>(null);
  const [recording, setRecording] = useState(false);
  const [recLabel, setRecLabel] = useState('0:00');
  const mediaRec = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const timer = useRef<number | null>(null);

  const insertVar = (v: string) => {
    const ta = descRef.current;
    if (!ta) {
      patch({ finalDesc: state.finalDesc + v });
      return;
    }
    const s = ta.selectionStart ?? ta.value.length;
    const e = ta.selectionEnd ?? ta.value.length;
    const next = ta.value.slice(0, s) + v + ta.value.slice(e);
    patch({ finalDesc: next });
    requestAnimationFrame(() => {
      ta.focus();
      ta.selectionStart = ta.selectionEnd = s + v.length;
    });
  };

  const addPhotos = async (files: FileList | null) => {
    if (!files?.length) return;
    const free = ALBUM_MAX - state.album.length;
    if (files.length > free) onToast(t('photosLeft', { n: free }));
    const album = [...state.album];
    for (const file of [...files].slice(0, Math.max(0, free))) {
      try {
        if (file.size > 8 * 1024 * 1024) {
          onToast(t('photoBig', { name: file.name }));
          continue;
        }
        const url =
          file.type === 'image/gif' ? await readAsDataURL(file) : await downscale(file, 1400, 0.82);
        album.push({ url, caption: '' });
      } catch {
        onToast(t('photoFail', { name: file.name }));
      }
    }
    patch({ album });
    if (album.length > state.album.length) {
      const n = album.length - state.album.length;
      onToast(n === 1 ? t('photoOk') : t('photosOk', { n }));
    }
  };

  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      onToast(t('noMicBrowser'));
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunks.current = [];
      const rec = new MediaRecorder(stream);
      mediaRec.current = rec;
      rec.ondataavailable = (e) => {
        if (e.data?.size) chunks.current.push(e.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        if (timer.current) window.clearInterval(timer.current);
        const blob = new Blob(chunks.current, { type: rec.mimeType || 'audio/webm' });
        mediaRec.current = null;
        setRecording(false);
        if (blob.size < 1200) {
          onToast(t('voiceShort'));
          return;
        }
        patch({ voice: URL.createObjectURL(blob) });
        onToast(t('voiceOk'));
      };
      const started = Date.now();
      rec.start();
      setRecording(true);
      timer.current = window.setInterval(() => {
        const ms = Date.now() - started;
        setRecLabel(
          `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`,
        );
        if (ms >= 60_000) {
          onToast(t('voiceMax'));
          rec.stop();
        }
      }, 200);
    } catch {
      onToast(t('noMicPerm'));
    }
  };

  return (
    <section className="wstep">
      <h2>{t('step5Title')}</h2>
      <p className="muted mb">{t('step5Lead')}</p>

      <label className="field">
        <span className="lbl">{t('confirmTitleLabel')}</span>
        <textarea
          className="input"
          maxLength={300}
          value={state.finalTitle}
          onChange={(e) => patch({ finalTitle: e.target.value })}
        />
      </label>
      <label className="field">
        <span className="lbl">{t('description')}</span>
        <textarea
          ref={descRef}
          className="input"
          maxLength={500}
          value={state.finalDesc}
          onChange={(e) => patch({ finalDesc: e.target.value })}
        />
      </label>
      <p className="hint final-desc-hint">{t('finalDescHint')}</p>
      <div className="var-chips">
        <span className="muted" style={{ fontSize: 13 }}>
          {t('insert')}
        </span>
        <button type="button" className="varchip" onClick={() => insertVar('{date}')}>
          {t('varDate')}
        </button>
        <button type="button" className="varchip" onClick={() => insertVar('{time}')}>
          {t('varTime')}
        </button>
        <button type="button" className="varchip" onClick={() => insertVar('{activity}')}>
          {t('varActivity')}
        </button>
      </div>

      <div className="lbl" style={{ marginTop: 16 }}>
        {t('finalImage')}
      </div>
      <ImagePicker
        value={state.imageFinal}
        onChange={(imageFinal) => patch({ imageFinal })}
        onToast={onToast}
      />

      <div className="subhead">{t('albumTitle')}</div>
      <p className="muted mb" style={{ marginTop: -6 }}>
        {t('albumLead')}
      </p>
      <div className="album-grid">
        {state.album.map((p, i) => (
          <div className="album-item" key={i}>
            <div className="album-thumb">
              <img src={p.url} alt="" loading="lazy" />
            </div>
            <input
              className="input album-cap"
              maxLength={120}
              placeholder={t('captionPh')}
              value={p.caption}
              onChange={(e) => {
                const album = state.album.map((x, j) =>
                  j === i ? { ...x, caption: e.target.value } : x,
                );
                patch({ album });
              }}
            />
            <button
              type="button"
              className="album-del"
              title={t('delete')}
              onClick={() => patch({ album: state.album.filter((_, j) => j !== i) })}
            >
              ✕
            </button>
            <button
              type="button"
              className="album-mv"
              disabled={i === 0}
              onClick={() => {
                if (i === 0) return;
                const album = [...state.album];
                [album[i - 1], album[i]] = [album[i], album[i - 1]];
                patch({ album });
              }}
            >
              ‹
            </button>
            <button
              type="button"
              className="album-mv"
              disabled={i === state.album.length - 1}
              onClick={() => {
                if (i >= state.album.length - 1) return;
                const album = [...state.album];
                [album[i], album[i + 1]] = [album[i + 1], album[i]];
                patch({ album });
              }}
            >
              ›
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        className="btn ghost mini"
        disabled={state.album.length >= ALBUM_MAX}
        onClick={() => albumRef.current?.click()}
      >
        {t('addPhoto')}
      </button>
      <input
        ref={albumRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          void addPhotos(e.target.files);
          e.target.value = '';
        }}
      />
      <p className="hint">
        {state.album.length
          ? t('albumCountHint', { n: state.album.length, max: ALBUM_MAX })
          : t('albumEmptyHint')}
      </p>

      <div className="subhead">{t('voiceTitle')}</div>
      <p className="muted mb" style={{ marginTop: -6 }}>
        {t('voiceLead')}
      </p>
      <div className="voice-box">
        {recording ? (
          <>
            <button
              type="button"
              className="btn voice-rec on"
              onClick={() => mediaRec.current?.stop()}
            >
              {t('voiceStop')}
            </button>
            <span className="voice-time">{recLabel}</span>
          </>
        ) : state.voice ? (
          <>
            <audio className="voice-player" controls preload="metadata" src={state.voice} />
            <button type="button" className="btn ghost mini" onClick={() => void startRecording()}>
              {t('voiceRedo')}
            </button>
            <button type="button" className="btn ghost mini" onClick={() => patch({ voice: '' })}>
              {t('voiceDelete')}
            </button>
          </>
        ) : (
          <button type="button" className="btn voice-rec" onClick={() => void startRecording()}>
            {t('voiceStart')}
          </button>
        )}
      </div>
      <p className="hint">{t('voiceHint')}</p>

      <div className="subhead">{t('secretTitle')}</div>
      <p className="muted mb" style={{ marginTop: -6 }}>
        {t('secretLead')}
      </p>
      <label className="field">
        <span className="lbl">{t('secretLabel')}</span>
        <textarea
          className="input"
          maxLength={500}
          rows={3}
          value={state.secretMsg}
          onChange={(e) => patch({ secretMsg: e.target.value })}
        />
      </label>
    </section>
  );
}
