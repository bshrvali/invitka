import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { az } from './az';
import { en } from './en';
import type { Lang } from './types';

const DICTS = { az, en } as const;
const LANG_KEY = 'ik_lang';

type Dict = typeof az;

type I18nCtx = {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: keyof Dict, vars?: Record<string, string | number>) => string;
};

const Ctx = createContext<I18nCtx | null>(null);

function loadLang(): Lang {
  try {
    const v = localStorage.getItem(LANG_KEY);
    if (v === 'az' || v === 'en') return v;
  } catch {
    /* ignore */
  }
  return 'az';
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(loadLang);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      localStorage.setItem(LANG_KEY, next);
    } catch {
      /* ignore */
    }
    document.documentElement.lang = next === 'az' ? 'az' : 'en';
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === 'en' ? 'en' : 'az';
    document.title = DICTS[lang].pageTitle;
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', DICTS[lang].metaDescription);
  }, [lang]);

  const t = useCallback(
    (key: keyof Dict, vars?: Record<string, string | number>) => {
      let s = DICTS[lang][key] ?? DICTS.az[key] ?? String(key);
      if (vars) {
        for (const [k, v] of Object.entries(vars)) {
          s = s.replaceAll(`{${k}}`, String(v));
        }
      }
      return s;
    },
    [lang],
  );

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useI18n() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useI18n outside provider');
  return ctx;
}
