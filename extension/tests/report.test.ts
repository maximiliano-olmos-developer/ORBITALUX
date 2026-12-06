import { expect, test } from 'vitest';
import { buildReport, csvCell, formatCitation, toCSV, toHtml, toJSON } from '../src/reports/report';

const mk = (o: Record<string, unknown>) => ({
  id: '1', title: 'T', abstract: 'A', authors: [] as string[], published: null as string | null, type: 'Report', center: null as string | null,
  url: 'https://ntrs.nasa.gov/citations/1', source: 'NASA NTRS' as const, publicUse: true, hasDocument: false, ...o,
});
const now = new Date('2026-12-06T10:00:00Z');
const items = [
  mk({ id: '10', title: '=HYPERLINK("x")', authors: ['A', 'B', 'C', 'D'], published: '2019-05-02', center: 'JPL', abstract: '<script>alert(1)</script>' }),
  mk({ id: '11', title: 'Plain, with comma', published: '2015-01-01' }),
];

test('buildReport: summary, dates and citation', () => {
  const r = buildReport({ title: ' My report ', items, createdAt: now, notes: 'n' });
  expect(r.title).toBe('My report');
  expect(r.createdAt).toBe('2026-12-06T10:00:00.000Z');
  expect([r.summary.dateFrom, r.summary.dateTo, r.summary.count]).toEqual(['2015-01-01', '2019-05-02', 2]);
  expect(r.summary.byCenter.Unknown).toBe(1);
  expect(formatCitation(items[0])).toBe('A, B, C et al. (2019). =HYPERLINK("x"). Report, JPL. NASA NTRS, record 10.');
});

test('exports: JSON, CSV (formula guard) and HTML (escaping)', () => {
  const r = buildReport({ title: 'x', items, createdAt: now });
  expect(JSON.parse(toJSON(r)).results).toHaveLength(2);
  const csv = toCSV(r);
  expect(csv.startsWith('\uFEFFn,id,title')).toBe(true);
  expect(csv).toContain(`"'=HYPERLINK(""x"")"`);
  expect(csv).toContain('"Plain, with comma"');
  expect(csvCell('+1')).toBe("'+1");
  expect(csvCell('a\nb')).toBe('a b');
  const html = toHtml(r);
  expect(html).not.toContain('<script>');
  expect(html).toContain('&lt;script&gt;');
});

test('validation and unsafe links', () => {
  expect(() => buildReport({ title: '', items, createdAt: now })).toThrow();
  expect(() => buildReport({ title: 'x', items: [], createdAt: now })).toThrow();
  expect(() => buildReport({ title: 'x', items: Array(101).fill(items[0]), createdAt: now })).toThrow();
  const bad = toHtml(buildReport({ title: 'x', items: [mk({ url: 'javascript:alert(1)' })], createdAt: now }));
  expect(bad).toContain('href="#"');
});
