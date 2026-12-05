import { isSticker } from '../lib/media';

export function MediaImage({ src, className = '' }: { src: string; className?: string }) {
  if (!src) return null;
  const sticker = isSticker(src);
  return (
    <div className={`pv-image ${sticker ? 'is-sticker' : ''} ${className}`.trim()}>
      <img src={src} alt="" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
    </div>
  );
}

export function StickerThumb({ src }: { src: string }) {
  return (
    <img
      src={src}
      alt=""
      loading="lazy"
      style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }}
    />
  );
}
