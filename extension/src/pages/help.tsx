import { mount } from '../shared/mount';
import { useSettings } from '../shared/SettingsContext';
import { Page } from '../components/Page';

function App() {
  const { t, ready } = useSettings();
  if (!ready) return null;
  return (
    <Page title={t('help.title')}>
      {[1, 2, 3, 4].map((n) => (
        <section className="card" key={n}><h2>{t(`help.s${n}.title`)}</h2><p className="muted">{t(`help.s${n}.body`)}</p></section>
      ))}
    </Page>
  );
}
mount(<App />);
