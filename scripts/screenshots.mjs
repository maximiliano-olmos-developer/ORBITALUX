// Capturas REALES (1280x800) de las páginas de la extensión cargada en Chromium. NO PROBADO por el autor.
// Uso: cd scripts && npm install && npx playwright install chromium && node screenshots.mjs
// Las pantallas con resultados de NTRS/Wikidata requieren conceder el permiso opcional y se capturan a mano.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
const dist = resolve('../extension/dist'); const out = resolve('../store-assets'); mkdirSync(out, { recursive: true });
const ctx = await chromium.launchPersistentContext('/tmp/orbital-profile', {
  headless: false, viewport: { width: 1280, height: 800 },
  args: [`--disable-extensions-except=${dist}`, `--load-extension=${dist}`],
});
let [sw] = ctx.serviceWorkers(); if (!sw) sw = await ctx.waitForEvent('serviceworker');
const id = new URL(sw.url()).host; console.log('ID de la extensión:', id);
const page = await ctx.newPage(); const base = `chrome-extension://${id}`;
await page.goto(`${base}/sidepanel.html`); await page.waitForTimeout(800);
await page.screenshot({ path: `${out}/01-bienvenida.png` });
await page.getByRole('button').first().click(); await page.waitForTimeout(500);
await page.screenshot({ path: `${out}/02-research.png` });
for (const [name, file] of [['03-ajustes', 'options.html'], ['04-ayuda', 'help.html']]) {
  await page.goto(`${base}/${file}`); await page.waitForTimeout(500); await page.screenshot({ path: `${out}/${name}.png` });
}
console.log('Capturas en', out); await ctx.close();
