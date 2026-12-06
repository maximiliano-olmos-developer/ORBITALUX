import en from '../locales/en.json';
import es from '../locales/es.json';

export type Lang = 'en' | 'es';
export type LangPref = 'auto' | Lang;
export type Dict = Record<string, string>;

// To add a language: create locales/<code>.json with the same keys, then register it here.
export const dictionaries: Record<Lang, Dict> = { en, es };
export const SUPPORTED_LANGS = Object.keys(dictionaries) as Lang[];

export function resolveLang(pref: LangPref, browserLang: string = globalThis.navigator?.language ?? 'en'): Lang {
  if (pref !== 'auto') return pref;
  const short = browserLang.toLowerCase().slice(0, 2) as Lang;
  return SUPPORTED_LANGS.includes(short) ? short : 'en';
}

export function translate(lang: Lang, key: string, vars?: Record<string, string | number>): string {
  const raw = dictionaries[lang][key] ?? dictionaries.en[key] ?? key;
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? `{${k}}`));
}
