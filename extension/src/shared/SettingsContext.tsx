import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { DEFAULT_SETTINGS, loadSettings, onSettingsChanged, saveSettings, type Settings } from './storage';
import { resolveLang, translate, type Lang } from './i18n';

interface Ctx {
  settings: Settings;
  ready: boolean;
  lang: Lang;
  t: (key: string, vars?: Record<string, string | number>) => string;
  update: (patch: Partial<Settings>) => Promise<void>;
}
const SettingsCtx = createContext<Ctx | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    loadSettings().then((s) => { setSettings(s); setReady(true); });
    return onSettingsChanged(setSettings); // keeps popup, side panel and options in sync
  }, []);

  const lang = resolveLang(settings.langPref);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  const update = useCallback(async (patch: Partial<Settings>) => setSettings(await saveSettings(patch)), []);
  const value = useMemo<Ctx>(() => ({
    settings, ready, lang, update,
    t: (key, vars) => translate(lang, key, vars),
  }), [settings, ready, lang, update]);

  return <SettingsCtx.Provider value={value}>{children}</SettingsCtx.Provider>;
}

export function useSettings(): Ctx {
  const c = useContext(SettingsCtx);
  if (!c) throw new Error('useSettings must be used inside SettingsProvider');
  return c;
}
