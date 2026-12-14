import { initSite, t, getAppCopy, getSiteConfig, withLangUrl, escapeHtml } from './i18n.js';
import { loadAllApps, renderAppIconHtml } from './apps-registry.js';

let allApps = [];
let activeCategory = 'all';
let searchQuery = '';

async function main() {
  await initSite();
  allApps = await loadAllApps();

  renderAll();
  setupControls();
  window.addEventListener('hwd:langchange', renderAll);
}

function setupControls() {
  const searchInput = document.getElementById('appSearchInput');
  searchInput?.addEventListener('input', (e) => {
    searchQuery = e.target.value.trim().toLowerCase();
    renderAppsGrid();
  });
}

function renderAll() {
  document.title = t('meta.title');
  updateStats();
  renderCategoryTabs();
  renderAppsGrid();
  updateNavLinks();
}

function updateStats() {
  const site = getSiteConfig();
  const appCountEl = document.getElementById('statAppCount');
  const langCountEl = document.getElementById('statLangCount');
  if (appCountEl) appCountEl.textContent = String(allApps.length);
  if (langCountEl && site) langCountEl.textContent = `${site.languages.length}+`;
}

function updateNavLinks() {
  document.querySelectorAll('a[data-lang-link]').forEach(a => {
    const base = a.getAttribute('data-lang-link');
    a.setAttribute('href', withLangUrl(base));
  });
}

function renderCategoryTabs() {
  const container = document.getElementById('categoryTabs');
  const site = getSiteConfig();
  if (!container || !site) return;

  container.innerHTML = site.categories.map(cat => `
    <button type="button" class="cat-tab ${cat === activeCategory ? 'active' : ''}" data-cat="${cat}">
      ${escapeHtml(t(`categories.${cat}`, cat))}
    </button>
  `).join('');

  container.querySelectorAll('.cat-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      activeCategory = btn.dataset.cat;
      renderCategoryTabs();
      renderAppsGrid();
    });
  });
}

function renderAppsGrid() {
  const grid = document.getElementById('appsGrid');
  if (!grid) return;

  const filtered = allApps.filter(app => {
    if (activeCategory !== 'all' && app.category !== activeCategory) return false;
    if (!searchQuery) return true;
    const copy = getAppCopy(app.slug, app);
    const hay = `${copy.name} ${copy.tagline} ${copy.description} ${app.packageId} ${app.slug}`.toLowerCase();
    return hay.includes(searchQuery);
  });

  if (filtered.length === 0) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1;">
        <h3>${escapeHtml(t('catalog.emptyTitle'))}</h3>
        <p>${escapeHtml(t('catalog.emptyDesc'))}</p>
      </div>
    `;
    return;
  }

  grid.innerHTML = filtered.map(app => {
    const copy = getAppCopy(app.slug, app);
    const detailUrl = withLangUrl(`app.html?id=${encodeURIComponent(app.slug)}`);
    const privacyUrl = withLangUrl(`privacy.html?app=${encodeURIComponent(app.slug)}`);
    return `
      <article class="app-card">
        <div class="app-card-top">
          ${renderAppIconHtml(app)}
          <div class="app-meta-head">
            <h3 class="app-title"><a href="${detailUrl}">${escapeHtml(copy.name)}</a></h3>
            <div class="app-badges">
              <span class="badge">${escapeHtml(t(`categories.${app.category}`, app.category))}</span>
              ${app.onDevice ? `<span class="badge badge-green">${escapeHtml(t('catalog.onDeviceBadge'))}</span>` : ''}
              <span class="badge">v${escapeHtml(app.version)}</span>
            </div>
          </div>
        </div>
        <p class="app-tagline">${escapeHtml(copy.tagline)}</p>
        <div class="app-card-footer">
          <span class="app-pkg" title="${escapeHtml(app.packageId)}">${escapeHtml(app.packageId)}</span>
          <div class="card-actions">
            <a class="btn" href="${privacyUrl}">${escapeHtml(t('catalog.privacyLink'))}</a>
            <a class="btn btn-primary" href="${detailUrl}">${escapeHtml(t('catalog.viewDetails'))}</a>
          </div>
        </div>
      </article>
    `;
  }).join('');
}

main();
