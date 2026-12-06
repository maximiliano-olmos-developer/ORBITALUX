// Falla si el manifest se sale de lo prometido en la política de privacidad.
import { readFileSync } from 'node:fs';
const path = process.argv[2] ?? 'extension/public/manifest.json';
const m = JSON.parse(readFileSync(path, 'utf8'));
const errors = [];
if (m.manifest_version !== 3) errors.push('manifest_version debe ser 3');
const perms = [...(m.permissions ?? [])].sort().join(',');
if (perms !== 'sidePanel,storage') errors.push(`permissions inesperados: ${perms}`);
if (m.host_permissions?.length) errors.push('no debe haber host_permissions (solo opcionales)');
if (m.content_scripts) errors.push('no debe haber content_scripts');
const opt = [...(m.optional_host_permissions ?? [])].sort().join(',');
if (opt !== 'https://ntrs.nasa.gov/*,https://query.wikidata.org/*') errors.push(`optional_host_permissions inesperados: ${opt}`);
if (!/script-src 'self'/.test(m.content_security_policy?.extension_pages ?? '')) errors.push('CSP debe fijar script-src \'self\'');
for (const k of ['16', '32', '48', '128']) if (!m.icons?.[k]) errors.push(`falta icono ${k}`);
if (errors.length) { console.error('MANIFEST NO VÁLIDO:\n- ' + errors.join('\n- ')); process.exit(1); }
console.log(`Manifest OK: v${m.version}, permisos=${perms}, opcionales=${opt}`);
