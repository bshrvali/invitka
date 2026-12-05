import { useMemo } from 'react';
import type { ThemeId } from '../lib/constants';

const BG: Record<
  ThemeId,
  { kind: string; n: number; emoji?: string[]; size: [number, number]; dur: [number, number]; fixed?: boolean }
> = {
  coral: { kind: 'petals', n: 8, emoji: ['🌸', '🌷', '💗', '🌸', '🍂'], size: [16, 30], dur: [7, 15] },
  rose: { kind: 'bokeh', n: 6, size: [46, 130], dur: [10, 22], fixed: true },
  lavender: { kind: 'bokeh', n: 6, size: [46, 130], dur: [10, 22], fixed: true },
  ocean: { kind: 'bubbles', n: 8, size: [10, 46], dur: [6, 13] },
  sunset: { kind: 'embers', n: 12, size: [4, 9], dur: [5, 10] },
  berry: { kind: 'petals', n: 8, emoji: ['🌸', '🌷', '💗', '🌸', '🍂'], size: [16, 30], dur: [7, 15] },
  night: { kind: 'stars', n: 22, size: [2, 4], dur: [2, 5], fixed: true },
  mint: { kind: 'fireflies', n: 9, size: [4, 8], dur: [6, 12] },
  aurora: { kind: 'aurora', n: 0, size: [0, 0], dur: [0, 0] },
};

const CLS: Record<string, string> = {
  petals: 'p-petal',
  bubbles: 'p-bubble',
  embers: 'p-ember',
  stars: 'p-star',
  fireflies: 'p-fly',
  bokeh: 'p-bokeh',
};

function rnd(a: number, b: number) {
  return a + Math.random() * (b - a);
}

export function VibeLayer({ theme }: { theme: ThemeId }) {
  const particles = useMemo(() => {
    const cfg = BG[theme];
    if (cfg.kind === 'aurora') return null;
    return Array.from({ length: cfg.n }, (_, i) => {
      const size = rnd(cfg.size[0], cfg.size[1]);
      return {
        key: `${theme}-${i}`,
        cls: CLS[cfg.kind],
        left: `${Math.random() * 100}%`,
        top: cfg.fixed ? `${Math.random() * 100}%` : undefined,
        duration: `${rnd(cfg.dur[0], cfg.dur[1])}s`,
        delay: `${-Math.random() * 12}s`,
        emoji: cfg.emoji?.[i % cfg.emoji.length],
        size,
      };
    });
  }, [theme]);

  if (BG[theme].kind === 'aurora') {
    return (
      <div className="vibe-layer" aria-hidden="true">
        <span className="aurora a1" />
        <span className="aurora a2" />
        <span className="aurora a3" />
      </div>
    );
  }

  return (
    <div className="vibe-layer" aria-hidden="true">
      {particles?.map((p) => (
        <span
          key={p.key}
          className={`vibe-p ${p.cls}`}
          style={{
            left: p.left,
            top: p.top,
            animationDuration: p.duration,
            animationDelay: p.delay,
            fontSize: p.emoji ? `${p.size}px` : undefined,
            width: p.emoji ? undefined : p.size,
            height: p.emoji ? undefined : p.size,
          }}
        >
          {p.emoji}
        </span>
      ))}
    </div>
  );
}
