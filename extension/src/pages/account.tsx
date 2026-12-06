import { mount } from '../shared/mount';
import { useSettings } from '../shared/SettingsContext';
import { Page } from '../components/Page';

function App() {
  const { t, ready } = useSettings();
  if (!ready) return null;
  return <Page title={t('account.title')}><section className="card"><p>{t('account.body')}</p></section></Page>;
}
mount(<App />);
