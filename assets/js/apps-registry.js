import { fetchJson, getBundledApps, escapeHtml } from './i18n.js';

let cachedApps = null;

export async function loadAllApps() {
  if (cachedApps) return cachedApps;
  const bundled = getBundledApps();
  if (bundled && bundled.length) {
    cachedApps = bundled;
    return cachedApps;
  }
  const index = await fetchJson('data/apps/index.json');
  const slugs = index.apps || [];
  const results = await Promise.all(
    slugs.map(slug => fetchJson(`data/apps/${slug}.json`).catch(() => null))
  );
  cachedApps = results.filter(Boolean);
  return cachedApps;
}

export async function loadAppBySlug(slug) {
  const apps = await loadAllApps();
  return apps.find(a => a.slug === slug) || null;
}

export function renderAppIconHtml(app, extraClass = '') {
  const color = app.accentColor || '#2563eb';
  const glyph = escapeHtml(app.fallbackGlyph || app.slug.slice(0, 2).toUpperCase());
  const bg = `linear-gradient(135deg, ${color}, color-mix(in srgb, ${color} 65%, #0f172a))`;
  return `
    <div class="app-icon-wrap ${extraClass}" style="background:${bg}">
      <img src="${escapeHtml(app.icon)}" alt="${glyph}" width="58" height="58" decoding="async" onerror="this.remove();this.parentElement.textContent='${glyph}'" loading="lazy" />
    </div>
  `;
}
