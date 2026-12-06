import { mount } from '../shared/mount';
import { useSettings } from '../shared/SettingsContext';
import { Page } from '../components/Page';
import type { LangPref } from '../shared/i18n';

function App() {
  const { t, ready, settings, update } = useSettings();
  if (!ready) return null;
  return (
    <Page title={t('settings.title')}>
      <section className="card">
        <label htmlFor="lang">{t('settings.language')}</label>
        <select id="lang" value={settings.langPref} onChange={(e) => update({ langPref: e.target.value as LangPref })}>
          <option value="auto">{t('settings.lang.auto')}</option>
          <option value="en">{t('settings.lang.en')}</option>
          <option value="es">{t('settings.lang.es')}</option>
        </select>
      </section>
      <section className="card">
        <h2>{t('settings.privacy.title')}</h2>
        <p className="muted">{t('settings.privacy.body')}</p>
        <div><button className="btn ghost" onClick={() => update({ onboarded: false })}>{t('settings.reset')}</button></div>
      </section>
    </Page>
  );
}
mount(<App />);
