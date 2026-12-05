import { useMemo, useRef, useState } from 'react';
import { useI18n } from '../i18n/I18nContext';
import { STICKERS } from '../lib/constants';
import { downscale, readAsDataURL } from '../lib/media';
import { StickerThumb } from './MediaImage';

const IMG_ROWS = 2;
const COLS = 6;

type Props = {
  value: string;
  onChange: (src: string) => void;
  stickerOnly?: boolean;
  onToast: (msg: string) => void;
};

export function ImagePicker({ value, onChange, stickerOnly = false, onToast }: Props) {
  const { t } = useI18n();
  const [page, setPage] = useState(0);
  const [url, setUrl] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const per = Math.max(1, COLS * IMG_ROWS - (stickerOnly ? 0 : 1));
  const pages = Math.max(1, Math.ceil(STICKERS.length / per));
  const safePage = Math.min(page, pages - 1);
  const slice = useMemo(
    () => STICKERS.slice(safePage * per, safePage * per + per),
    [safePage, per],
  );

  const upload = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      onToast(t('fileBig'));
      return;
    }
    try {
      const dataUrl = file.type === 'image/gif' ? await readAsDataURL(file) : await downscale(file, 1000, 0.82);
      if (dataUrl.length > 2_000_000) {
        onToast(t('imageHeavy'));
        return;
      }
      onChange(dataUrl);
      onToast(t('imageOk'));
    } catch {
      onToast(t('uploadFail'));
    }
  };

  return (
    <div className={`imgpick${stickerOnly ? ' opening-sticker-pick' : ''}`}>
      <div className="img-gallery" style={{ ['--cols' as string]: COLS }}>
        {!stickerOnly && (
          <button
            type="button"
            className="img-thumb none"
            data-src=""
            aria-pressed={value === ''}
            onClick={() => onChange('')}
          >
            {t('noneThumb')}
          </button>
        )}
        {slice.map((src) => (
          <button
            key={src}
            type="button"
            className="img-thumb"
            aria-pressed={value === src}
            onClick={() => onChange(src)}
          >
            <StickerThumb src={src} />
          </button>
        ))}
      </div>

      {pages > 1 && (
        <div className="img-pager">
          <button
            type="button"
            className="pg-arrow"
            aria-label={t('prevPage')}
            disabled={safePage === 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
          >
            ‹
          </button>
          <div className="pg-dots">
            {Array.from({ length: pages }, (_, i) => (
              <button
                key={i}
                type="button"
                className="pg-dot"
                aria-label={t('pageN', { n: i + 1 })}
                aria-current={i === safePage}
                onClick={() => setPage(i)}
              />
            ))}
          </div>
          <button
            type="button"
            className="pg-arrow"
            aria-label={t('nextPage')}
            disabled={safePage === pages - 1}
            onClick={() => setPage((p) => Math.min(pages - 1, p + 1))}
          >
            ›
          </button>
        </div>
      )}

      {!stickerOnly && (
        <div className="img-actions">
          <button type="button" className="btn ghost mini" onClick={() => fileRef.current?.click()}>
            {t('uploadImage')}
          </button>
          <input
            className="input img-url"
            placeholder={t('imageUrlPlaceholder')}
            maxLength={500}
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onBlur={() => {
              const v = url.trim();
              if (!v) return;
              if (!/^https?:\/\//i.test(v) && !v.startsWith('data:')) {
                onToast(t('urlHttp'));
                return;
              }
              onChange(v);
            }}
          />
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              void upload(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </div>
      )}
    </div>
  );
}
