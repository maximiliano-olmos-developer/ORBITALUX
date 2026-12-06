import { useEffect, useRef, useState } from 'react';
import { useSettings } from '../shared/SettingsContext';
import { hasNtrsAccess, requestNtrsAccess } from '../shared/permissions';
import { addFavorite, FAVORITES_LIMIT, listFavorites, removeFavorite, type Favorite } from '../shared/favorites';
import { PAGE_SIZE, searchNtrs, SourceError, type ResearchItem } from '../sources/ntrs';

type Tab = 'results' | 'saved' | 'compare';
type Status = 'idle' | 'loading' | 'ok' | 'error';
const MAX_COMPARE = 3;

export function ResearchView() {
  const { t } = useSettings();
  const [tab, setTab] = useState<Tab>('results');
  const [access, setAccess] = useState<boolean | null>(null);
  const [denied, setDenied] = useState(false);
  const [q, setQ] = useState('');
  const [yearFrom, setYearFrom] = useState('');
  const [yearTo, setYearTo] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [errMsg, setErrMsg] = useState('');
  const [items, setItems] = useState<ResearchItem[]>([]);
  const [total, setTotal] = useState(0);
  const [favs, setFavs] = useState<Favorite[]>([]);
  const [compare, setCompare] = useState<ResearchItem[]>([]);
  const [notice, setNotice] = useState('');
  const lastQuery = useRef({ q: '', yearFrom: '', yearTo: '' });

  useEffect(() => { hasNtrsAccess().then(setAccess); listFavorites().then(setFavs); }, []);

  async function allow() {
    const ok = await requestNtrsAccess();
    setAccess(ok); setDenied(!ok);
  }

  function describe(e: unknown): string {
    if (e instanceof SourceError) return t(`research.err.${e.kind}`, { status: e.status ?? '' });
    console.error('[research]', e);
    return t('research.err.network');
  }

  async function run(append: boolean) {
    const base = append ? lastQuery.current : { q, yearFrom, yearTo };
    if (!base.q.trim()) return;
    lastQuery.current = base;
    setStatus('loading'); setErrMsg('');
    try {
      const r = await searchNtrs({
        q: base.q, yearFrom: Number(base.yearFrom) || undefined, yearTo: Number(base.yearTo) || undefined,
        from: append ? items.length : 0,
      });
      setItems(append ? [...items, ...r.items] : r.items);
      setTotal(r.total); setStatus('ok'); setTab('results');
    } catch (e) { setErrMsg(describe(e)); setStatus('error'); }
  }

  async function toggleSave(item: ResearchItem) {
    setNotice('');
    if (favs.some((f) => f.id === item.id)) await removeFavorite(item.id);
    else if (!(await addFavorite(item))) setNotice(t('research.saved.limit', { limit: FAVORITES_LIMIT }));
    setFavs(await listFavorites());
  }
  function toggleCompare(item: ResearchItem) {
    setNotice('');
    if (compare.some((c) => c.id === item.id)) return setCompare(compare.filter((c) => c.id !== item.id));
    if (compare.length >= MAX_COMPARE) return setNotice(t('research.compare.limit'));
    setCompare([...compare, item]);
  }

  if (access === null) return null;
  if (!access) {
    return (
      <>
        <header><h1>{t('module.research.title')}</h1><p className="muted">{t('module.research.desc')}</p></header>
        <section className="card">
          <h2>{t('research.perm.title')}</h2>
          <p className="muted">{t('research.perm.body')}</p>
          {denied && <p className="error" role="alert">{t('research.perm.denied')}</p>}
          <div><button className="btn" onClick={allow}>{t('research.perm.button')}</button></div>
        </section>
      </>
    );
  }

  const card = (item: ResearchItem) => (
    <Card key={item.id} item={item} saved={favs.some((f) => f.id === item.id)} comparing={compare.some((c) => c.id === item.id)}
      onSave={() => toggleSave(item)} onCompare={() => toggleCompare(item)} />
  );

  return (
    <>
      <header><h1>{t('module.research.title')}</h1></header>
      <form className="search" onSubmit={(e) => { e.preventDefault(); run(false); }}>
        <label htmlFor="rq">{t('research.search.label')}</label>
        <input id="rq" type="search" value={q} placeholder={t('research.search.placeholder')} onChange={(e) => setQ(e.target.value)} />
        <div className="years">
          <input aria-label={t('research.yearFrom')} placeholder={t('research.yearFrom')} inputMode="numeric" maxLength={4} value={yearFrom} onChange={(e) => setYearFrom(e.target.value.replace(/\D/g, ''))} />
          <input aria-label={t('research.yearTo')} placeholder={t('research.yearTo')} inputMode="numeric" maxLength={4} value={yearTo} onChange={(e) => setYearTo(e.target.value.replace(/\D/g, ''))} />
          <button className="btn" type="submit" disabled={status === 'loading' || !q.trim()}>{t('research.search.button')}</button>
        </div>
      </form>
      <div className="tabs" role="tablist">
        {(['results', 'saved', 'compare'] as Tab[]).map((k) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>
            {t(`research.tab.${k}`, { count: k === 'saved' ? favs.length : compare.length })}
          </button>
        ))}
      </div>
      {notice && <p className="error" role="alert">{notice}</p>}

      {tab === 'results' && (
        <>
          {status === 'idle' && <p className="muted">{t('research.idle')}</p>}
          {status === 'error' && <p className="error" role="alert">{errMsg}</p>}
          {status === 'ok' && items.length === 0 && <p className="muted">{t('research.empty')}</p>}
          {items.length > 0 && <p className="muted" aria-live="polite">{t('research.total', { total, shown: items.length })}</p>}
          {items.map(card)}
          {status === 'loading' && <p className="muted" aria-live="polite">{t('research.loading')}</p>}
          {status !== 'loading' && items.length > 0 && items.length < total && items.length % PAGE_SIZE === 0 && (
            <div><button className="btn ghost" onClick={() => run(true)}>{t('research.loadMore')}</button></div>
          )}
        </>
      )}
      {tab === 'saved' && (favs.length === 0 ? <p className="muted">{t('research.saved.empty')}</p> : favs.map(card))}
      {tab === 'compare' && (compare.length === 0 ? <p className="muted">{t('research.compare.empty')}</p> : <CompareTable items={compare} onRemove={toggleCompare} />)}
      <p className="notice">{t('research.attribution')}</p>
    </>
  );
}

function Card({ item, saved, comparing, onSave, onCompare }: { item: ResearchItem; saved: boolean; comparing: boolean; onSave: () => void; onCompare: () => void }) {
  const { t } = useSettings();
  return (
    <article className="result">
      <h3><a href={item.url} target="_blank" rel="noopener noreferrer">{item.title}</a></h3>
      <p className="meta">
        {item.type && <span>{item.type}</span>}
        <span>{item.published ?? t('research.noDate')}</span>
        {item.center && <span>{item.center}</span>}
      </p>
      {item.authors.length > 0 && <p className="muted authors">{item.authors.slice(0, 4).join(', ')}{item.authors.length > 4 ? ' et al.' : ''}</p>}
      <details>
        <summary>{t('research.compare.field.abstract')}</summary>
        <p className="muted">{item.abstract || t('research.noAbstract')}</p>
      </details>
      <p className="muted use">{item.publicUse ? t('research.use.public') : t('research.use.check')}</p>
      <div className="actions">
        <button className="btn ghost" onClick={onSave} aria-pressed={saved}>{saved ? t('research.saved') : t('research.save')}</button>
        <button className="btn ghost" onClick={onCompare} aria-pressed={comparing}>{comparing ? t('research.compare.remove') : t('research.compare.add')}</button>
        <a href={item.url} target="_blank" rel="noopener noreferrer">{t('research.open')}</a>
      </div>
    </article>
  );
}

function CompareTable({ items, onRemove }: { items: ResearchItem[]; onRemove: (i: ResearchItem) => void }) {
  const { t } = useSettings();
  const rows: [string, (i: ResearchItem) => string][] = [
    ['type', (i) => i.type || '-'],
    ['date', (i) => i.published ?? t('research.noDate')],
    ['center', (i) => i.center ?? '-'],
    ['authors', (i) => i.authors.join(', ') || '-'],
    ['abstract', (i) => i.abstract || t('research.noAbstract')],
    ['use', (i) => (i.publicUse ? t('research.use.public') : t('research.use.check'))],
  ];
  return (
    <div className="scroll">
      <table className="compare">
        <thead><tr><th />{items.map((i) => (
          <th key={i.id}><a href={i.url} target="_blank" rel="noopener noreferrer">{i.title}</a>
            <button className="linkbtn" onClick={() => onRemove(i)}>{t('research.compare.remove')}</button></th>
        ))}</tr></thead>
        <tbody>{rows.map(([k, get]) => (
          <tr key={k}><th scope="row">{t(`research.compare.field.${k}`)}</th>{items.map((i) => <td key={i.id}>{get(i)}</td>)}</tr>
        ))}</tbody>
      </table>
    </div>
  );
}
