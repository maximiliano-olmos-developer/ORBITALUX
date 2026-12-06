import { useSettings } from '../shared/SettingsContext';

export type ModuleId = 'ai' | 'earth' | 'research' | 'missions' | 'reports';
// Build stage in which each module becomes real (see documentation/ROADMAP.md).
export const MODULE_STAGE: Record<ModuleId, number> = { research: 2, missions: 2, ai: 3, earth: 4, reports: 4 };

export function ModuleView({ id }: { id: ModuleId }) {
  const { t } = useSettings();
  return (
    <>
      <header>
        <h1>{t(`module.${id}.title`)}</h1>
        <p className="muted">{t(`module.${id}.desc`)}</p>
      </header>
      <div><span className="badge">{t('status.badge')}</span></div>
      <p className="muted">{t('status.planned', { stage: MODULE_STAGE[id] })}</p>
      <ul className="features">
        {[1, 2, 3].map((n) => <li key={n}>{t(`module.${id}.f${n}`)}</li>)}
      </ul>
    </>
  );
}
