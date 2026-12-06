import { useEffect, useState } from 'react';
import { useSettings } from '../shared/SettingsContext';
import { listFavorites, type Favorite } from '../shared/favorites';
import { buildReport, MAX_REPORT_ITEMS, toCSV, toHtml, toJSON, type Report } from '../reports/report';

function slug(s: string): string { return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'report'; }
function download(name: string, mime: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: `${mime};charset=utf-8` }));
  const a = document.createElement('a'); a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function ReportsView() {
  const { t } = useSettings();
  const [favs, setFavs] = useState<Favorite[] | null>(null);
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => { listFavorites().then(setFavs); }, []);
  if (favs === null) return null;

  function toggle(id: string) {
    setPicked((prev) => { const n = new Set(prev); if (n.has(id)) n.delete(id); else if (n.size < MAX_REPORT_ITEMS) n.add(id); return n; });
  }
  function make(): Report | null {
    setError('');
    if (!title.trim()) { setError(t('reports.err.title')); return null; }
    const items = favs!.filter((f) => picked.has(f.id));
    if (items.length === 0) { setError(t('reports.err.none')); return null; }
    return buildReport({ title, items, notes, createdAt: new Date() });
  }
  function exportAs(kind: 'json' | 'csv' | 'print') {
    const r = make(); if (!r) return;
    const base = `${slug(r.title)}-${r.createdAt.slice(0, 10)}`;
    if (kind === 'json') download(`${base}.json`, 'application/json', toJSON(r));
    else if (kind === 'csv') download(`${base}.csv`, 'text/csv', toCSV(r));
    else window.open(URL.createObjectURL(new Blob([toHtml(r)], { type: 'text/html;charset=utf-8' })), '_blank', 'noopener');
  }

  return (
    <>
      <header><h1>{t('module.reports.title')}</h1><p className="muted">{t('reports.intro')}</p></header>
      {favs.length === 0 ? <p className="muted">{t('reports.empty')}</p> : (
        <>
          <label>{t('reports.title.label')}<input value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} /></label>
          <p className="muted">{t('reports.select', { n: picked.size })}</p>
          <ul className="results">
            {favs.map((f) => (
              <li key={f.id}>
                <label><input type="checkbox" checked={picked.has(f.id)} onChange={() => toggle(f.id)} /> {f.title}
                  <span className="muted"> · {f.published ?? 'n.d.'}</span></label>
              </li>
            ))}
          </ul>
          <label>{t('reports.notes.label')}<textarea rows={3} maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
          {error && <p role="alert" className="error">{error}</p>}
          <div className="row">
            <button className="btn" onClick={() => exportAs('json')}>{t('reports.export.json')}</button>
            <button className="btn" onClick={() => exportAs('csv')}>{t('reports.export.csv')}</button>
            <button className="btn" onClick={() => exportAs('print')}>{t('reports.export.print')}</button>
          </div>
          <p className="muted">{t('reports.pdfHint')}</p>
        </>
      )}
      <p className="muted">{t('reports.disclaimer')}</p>
    </>
  );
}
