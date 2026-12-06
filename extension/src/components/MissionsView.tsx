import { useEffect, useMemo, useState } from 'react';
import { useSettings } from '../shared/SettingsContext';
import { hasWikidataAccess, requestWikidataAccess } from '../shared/permissions';
import { SourceError } from '../sources/errors';
import { inferStatus, RESULT_LIMIT, searchMissions, type Mission, type MissionStatus } from '../sources/missions';

type Filter = 'all' | MissionStatus;
type State = 'idle' | 'loading' | 'ok' | 'error';
const FILTERS: Filter[] = ['all', 'planned', 'launched', 'ended', 'unknown'];

export function MissionsView() {
  const { t } = useSettings();
  const [access, setAccess] = useState<boolean | null>(null);
  const [denied, setDenied] = useState(false);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [state, setState] = useState<State>('idle');
  const [err, setErr] = useState('');
  const [missions, setMissions] = useState<Mission[]>([]);

  useEffect(() => { hasWikidataAccess().then(setAccess); }, []);
  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const withStatus = useMemo(() => missions.map((m) => ({ m, status: inferStatus(m, today) })), [missions, today]);
  const shown = withStatus.filter((x) => filter === 'all' || x.status === filter);

  async function allow() { const ok = await requestWikidataAccess(); setAccess(ok); setDenied(!ok); }
  async function run() {
    setState('loading'); setErr('');
    try { setMissions(await searchMissions(q)); setState('ok'); }
    catch (e) {
      if (e instanceof SourceError) setErr(t(`missions.err.${e.kind}`, { status: e.status ?? '' }));
      else { console.error('[missions]', e); setErr(t('missions.err.network')); }
      setState('error');
    }
  }

  if (access === null) return null;
  if (!access) {
    return (
      <>
        <header><h1>{t('module.missions.title')}</h1><p className="muted">{t('module.missions.desc')}</p></header>
        <section className="card">
          <h2>{t('missions.perm.title')}</h2>
          <p className="muted">{t('missions.perm.body')}</p>
          {denied && <p className="error" role="alert">{t('missions.perm.denied')}</p>}
          <div><button className="btn" onClick={allow}>{t('missions.perm.button')}</button></div>
        </section>
      </>
    );
  }
  return (
    <>
      <header><h1>{t('module.missions.title')}</h1></header>
      <form className="search" onSubmit={(e) => { e.preventDefault(); run(); }}>
        <label htmlFor="mq">{t('missions.search.label')}</label>
        <div className="years" style={{ gridTemplateColumns: '1fr auto' }}>
          <input id="mq" type="search" value={q} placeholder={t('missions.search.placeholder')} onChange={(e) => setQ(e.target.value)} />
          <button className="btn" type="submit" disabled={state === 'loading' || q.trim().length < 2}>{t('missions.search.button')}</button>
        </div>
        <label htmlFor="mf">{t('missions.filter.label')}</label>
        <select id="mf" value={filter} onChange={(e) => setFilter(e.target.value as Filter)}>
          {FILTERS.map((f) => <option key={f} value={f}>{t(`missions.filter.${f}`)}</option>)}
        </select>
      </form>
      {state === 'idle' && <p className="muted">{t('missions.idle')}</p>}
      {state === 'loading' && <p className="muted" aria-live="polite">{t('missions.loading')}</p>}
      {state === 'error' && <p className="error" role="alert">{err}</p>}
      {state === 'ok' && missions.length === 0 && <p className="muted">{t('missions.empty')}</p>}
      {state === 'ok' && missions.length > 0 && shown.length === 0 && <p className="muted">{t('missions.emptyFiltered', { total: missions.length })}</p>}
      {shown.length > 0 && <p className="muted" aria-live="polite">{t('missions.count', { shown: shown.length, total: missions.length, limit: RESULT_LIMIT })}</p>}
      {shown.map(({ m, status }) => <MissionCard key={m.id} m={m} status={status} />)}
      <p className="notice">{t('missions.caveat')}</p>
      <p className="notice">{t('missions.attribution')}</p>
    </>
  );
}

function MissionCard({ m, status }: { m: Mission; status: MissionStatus }) {
  const { t } = useSettings();
  const nr = t('missions.notRecorded');
  return (
    <article className="result">
      <h3><a href={m.url} target="_blank" rel="noopener noreferrer">{m.name}</a></h3>
      <p><span className={`pill ${status}`}>{t(`missions.status.${status}`)}</span></p>
      <p className="muted">{m.description || t('missions.noDescription')}</p>
      <dl className="facts">
        <dt>{t('missions.launch')}</dt><dd>{m.launchDate ?? nr}</dd>
        <dt>{t('missions.end')}</dt><dd>{m.endDate ?? nr}</dd>
        <dt>{t('missions.operator')}</dt><dd>{m.operators.join(', ') || nr}</dd>
        <dt>{t('missions.destination')}</dt><dd>{m.destinations.join(', ') || nr}</dd>
      </dl>
      <div className="actions"><a href={m.url} target="_blank" rel="noopener noreferrer">{t('missions.open')}</a></div>
    </article>
  );
}
