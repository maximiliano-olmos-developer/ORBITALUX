import { useState } from 'react';
import { mount } from '../shared/mount';
import { useSettings } from '../shared/SettingsContext';
import { Logo } from '../components/Logo';

const open = (file: string) => chrome.tabs.create({ url: chrome.runtime.getURL(file) });

function App() {
  const { t, ready } = useSettings();
  const [error, setError] = useState(false);
  if (!ready) return null;

  async function openPanel() {
    try {
      const win = await chrome.windows.getCurrent();
      await chrome.sidePanel.open({ windowId: win.id! });
      window.close();
    } catch (e) {
      console.error('[popup] open side panel failed', e);
      setError(true);
    }
  }
  return (
    <div className="popup">
      <div className="top"><Logo size={36} /><div><h2>{t('app.name')}</h2><p className="muted" style={{ fontSize: 12 }}>{t('app.tagline')}</p></div></div>
      <button className="btn" onClick={openPanel}>{t('popup.openPanel')}</button>
      {error && <p className="error" role="alert">{t('popup.error')}</p>}
      <div className="links">
        <button onClick={() => chrome.runtime.openOptionsPage()}>{t('popup.settings')}</button>
        <button onClick={() => open('account.html')}>{t('popup.account')}</button>
        <button onClick={() => open('help.html')}>{t('popup.help')}</button>
      </div>
    </div>
  );
}
mount(<App />);
