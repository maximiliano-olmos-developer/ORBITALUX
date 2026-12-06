import { describe, expect, it } from 'vitest';
import { dictionaries, resolveLang, translate } from '../src/shared/i18n';

describe('i18n', () => {
  it('every language has exactly the same keys as English', () => {
    const base = Object.keys(dictionaries.en).sort();
    for (const [lang, dict] of Object.entries(dictionaries)) {
      expect(Object.keys(dict).sort(), `keys of ${lang}`).toEqual(base);
    }
  });
  it('no translation is empty', () => {
    for (const dict of Object.values(dictionaries)) for (const v of Object.values(dict)) expect(v.trim()).not.toBe('');
  });
  it('resolves auto from browser language and falls back to English', () => {
    expect(resolveLang('auto', 'es-ES')).toBe('es');
    expect(resolveLang('auto', 'fr-FR')).toBe('en');
    expect(resolveLang('en', 'es-ES')).toBe('en');
  });
  it('interpolates variables and returns the key when missing', () => {
    expect(translate('en', 'status.planned', { stage: 3 })).toContain('3');
    expect(translate('es', 'no.such.key')).toBe('no.such.key');
  });
});
