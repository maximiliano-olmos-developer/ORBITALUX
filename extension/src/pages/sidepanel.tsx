import { useState } from 'react';
import { mount } from '../shared/mount';
import { useSettings } from '../shared/SettingsContext';
import { Logo } from '../components/Logo';
import { ModuleView, type ModuleId } from '../components/ModuleView';
import { ResearchView } from '../components/ResearchView';
import { MissionsView } from '../components/MissionsView';
import { ReportsView } from '../components/ReportsView';
import { IconMissions, IconReports, IconResearch, IconSettings } from '../components/Icons';

const NAV: { id: ModuleId; icon: () => JSX.Element }[] = [
  { id: 'research', icon: IconResearch }, { id: 'missions', icon: IconMissions }, { id: 'reports', icon: IconReports },
  // 'ai' and 'earth' are not shipped in the first release (see documentation/ROADMAP.md).
];

function Welcome() {
  const { t, update } = useSettings();
  return (
    <section className="content welcome">
      <Logo size={120} spin />
      <h1>{t('welcome.title')}</h1>
      <p>{t('welcome.body')}</p>
      <p className="muted">{t('welcome.privacy')}</p>
      <button className="btn" onClick={() => update({ onboarded: true })}>{t('welcome.cta')}</button>
      <p className="notice">{t('common.notAffiliated')}</p>
    </section>
  );
}

function App() {
  const { t, ready, settings } = useSettings();
  const [active, setActive] = useState<ModuleId>('research');
  if (!ready) return null;
  if (!settings.onboarded) return <div className="shell" style={{ gridTemplateColumns: '1fr' }}><Welcome /></div>;
  return (
    <div className="shell">
      <nav className="rail" aria-label="Orbital Intelligence">
        <div className="brand"><Logo size={34} /></div>
        {NAV.map(({ id, icon: Icon }) => (
          <button key={id} aria-current={active === id ? 'page' : undefined} onClick={() => setActive(id)}>
            <Icon /><span>{t(`nav.${id}`)}</span>
          </button>
        ))}
        <div className="spacer" />
        <button onClick={() => chrome.runtime.openOptionsPage()}><IconSettings /><span>{t('popup.settings')}</span></button>
      </nav>
      <main className="content">
        {active === 'research' ? <ResearchView /> : active === 'missions' ? <MissionsView /> : active === 'reports' ? <ReportsView /> : <ModuleView id={active} />}
        <p className="notice">{t('common.notAffiliated')}</p>
      </main>
    </div>
  );
}
mount(<App />);
