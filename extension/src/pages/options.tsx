import { useState } from 'react';
import { mount } from '../shared/mount';
import { useSettings } from '../shared/SettingsContext';
import { Page } from '../components/Page';
import type { LangPref } from '../shared/i18n';

function App() {
  const { t, ready, settings, update } = useSettings();
  const [resetDone, setResetDone] = useState(false);
  if (!ready) return null;

  async function showWelcomeAgain() {
    await update({ onboarded: false });
    setResetDone(true);
    // Si Chrome lo permite (gesto del usuario), abre el panel para que se vea la bienvenida.
    try {
      const win = await chrome.windows.getCurrent();
      await chrome.sidePanel.open({ windowId: win.id! });
    } catch (e) {
      console.info('[options] could not open side panel; welcome will show next time it is opened', e);
    }
  }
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
        <div>
          <button className="btn ghost" onClick={showWelcomeAgain}>{t('settings.reset')}</button>
          {resetDone && <p className="muted" role="status" style={{ marginTop: 8 }}>{t('settings.reset.done')}</p>}
        </div>
      </section>
    </Page>
  );
}
mount(<App />);
