import { initSite, t, getAppCopy, getSiteConfig, withLangUrl, escapeHtml } from './i18n.js';
import { loadAllApps } from './apps-registry.js';

let allApps = [];
let activeCategory = 'all';
let searchQuery = '';

async function main() {
  await initSite();
  allApps = await loadAllApps();

  const searchInput = document.getElementById('appSearchInput');
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      searchQuery = searchInput.value.trim().toLowerCase();
      renderApps();
    });
  }

  renderAll();
  window.addEventListener('hwd:langchange', renderAll);
}

function renderAll() {
  document.querySelectorAll('a[data-lang-link]').forEach(a => {
    a.setAttribute('href', withLangUrl(a.getAttribute('data-lang-link')));
  });

  const statAppCount = document.getElementById('statAppCount');
  if (statAppCount) statAppCount.textContent = String(allApps.length);

  const statLangCount = document.getElementById('statLangCount');
  const site = getSiteConfig();
  if (statLangCount && site?.languages) statLangCount.textContent = `${site.languages.length}+`;

  renderCategories();
  renderApps();
}

function renderCategories() {
  const tabsEl = document.getElementById('categoryTabs');
  if (!tabsEl) return;

  const cats = ['all', ...new Set(allApps.map(a => a.category))];
  tabsEl.innerHTML = cats.map(cat => {
    const label = cat === 'all' ? t('categories.all', 'All') : t(`categories.${cat}`, cat);
    return `<button type="button" role="tab" aria-selected="${cat === activeCategory}" class="tab-btn ${cat === activeCategory ? 'active' : ''}" data-cat="${escapeHtml(cat)}">${escapeHtml(label)}</button>`;
  }).join('');

  tabsEl.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      activeCategory = btn.getAttribute('data-cat');
      renderCategories();
      renderApps();
    });
  });
}

function renderApps() {
  const grid = document.getElementById('appsGrid');
  if (!grid) return;

  const filtered = allApps.filter(app => {
    if (activeCategory !== 'all' && app.category !== activeCategory) return false;
    if (!searchQuery) return true;
    const copy = getAppCopy(app.slug, app);
    const hay = `${copy.name} ${copy.tagline} ${copy.description} ${app.packageId} ${app.category}`.toLowerCase();
    return hay.includes(searchQuery);
  });

  if (!filtered.length) {
    grid.innerHTML = `<div class="empty-state">${escapeHtml(t('catalog.emptyState', 'No matching applications found.'))}</div>`;
    return;
  }

  grid.innerHTML = filtered.map(app => {
    const copy = getAppCopy(app.slug, app);
    const detailUrl = withLangUrl(`app.html?id=${encodeURIComponent(app.slug)}`);
    const privacyUrl = withLangUrl(`privacy.html?app=${encodeURIComponent(app.slug)}`);
    const catLabel = t(`categories.${app.category}`, app.category);
    const langBadge = app.languagesCount ? `${app.languagesCount} langs` : '';

    return `
      <article class="app-card">
        <a class="app-card-banner" href="${escapeHtml(detailUrl)}">
          <img src="${escapeHtml(app.featureGraphic)}" alt="${escapeHtml(copy.name)} banner" loading="lazy" />
        </a>
        <div class="app-card-body">
          <div class="app-card-head">
            <img class="app-icon" src="${escapeHtml(app.icon)}" alt="${escapeHtml(copy.name)} icon" loading="lazy" />
            <div class="app-title-wrap">
              <h3 class="app-card-title"><a href="${escapeHtml(detailUrl)}">${escapeHtml(copy.name)}</a></h3>
              <div class="app-meta-badges">
                <span class="badge badge-accent">${escapeHtml(catLabel)}</span>
                ${langBadge ? `<span class="badge">${escapeHtml(langBadge)}</span>` : ''}
              </div>
            </div>
          </div>
          <p class="app-card-tagline">${escapeHtml(copy.tagline)}</p>
          <div class="app-card-actions">
            <a class="btn btn-primary" href="${escapeHtml(detailUrl)}">${escapeHtml(t('catalog.viewDetails', 'Details'))}</a>
            <a class="btn" href="${escapeHtml(app.playStoreUrl)}" target="_blank" rel="noopener">Google Play ↗</a>
            <a class="btn" href="${escapeHtml(privacyUrl)}">${escapeHtml(t('nav.privacy', 'Privacy'))}</a>
          </div>
        </div>
      </article>
    `;
  }).join('');
}

main();
