import type { ReactNode } from 'react';
import { Logo } from './Logo';
import { useSettings } from '../shared/SettingsContext';

export function Page({ title, children }: { title: string; children: ReactNode }) {
  const { t } = useSettings();
  return (
    <main className="page">
      <div className="top"><Logo size={36} /><div><h1>{title}</h1><p className="muted">{t('app.tagline')}</p></div></div>
      {children}
      <p className="notice">{t('common.notAffiliated')}</p>
    </main>
  );
}
