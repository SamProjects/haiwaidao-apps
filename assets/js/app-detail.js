import { initSite, t, getAppCopy, getSiteConfig, withLangUrl, escapeHtml, enableDialogLightDismissFallback } from './i18n.js';
import { loadAllApps } from './apps-registry.js';

let allApps = [];
let currentApp = null;

async function main() {
  await initSite();
  allApps = await loadAllApps();

  const slug = new URLSearchParams(window.location.search).get('id') || '';
  currentApp = allApps.find(a => a.slug === slug) || allApps[0] || null;

  const lightbox = document.getElementById('lightboxModal');
  enableDialogLightDismissFallback(lightbox);

  render();
  window.addEventListener('hwd:langchange', render);
}

function render() {
  document.querySelectorAll('a[data-lang-link]').forEach(a => {
    a.setAttribute('href', withLangUrl(a.getAttribute('data-lang-link')));
  });

  const root = document.getElementById('appDetailRoot');
  if (!root || !currentApp) return;

  const app = currentApp;
  const copy = getAppCopy(app.slug, app);
  const site = getSiteConfig();
  const privacyUrl = withLangUrl(`privacy.html?app=${encodeURIComponent(app.slug)}`);
  const catLabel = t(`categories.${app.category}`, app.category);

  document.title = `${copy.name} — ${site.brandName}`;

  root.innerHTML = `
    <section class="app-hero-card">
      <div class="app-hero-banner">
        <img src="${escapeHtml(app.featureGraphic)}" alt="${escapeHtml(copy.name)} feature graphic" />
      </div>
      <div class="app-hero-content">
        <div class="app-hero-identity">
          <img class="app-hero-icon" src="${escapeHtml(app.icon)}" alt="${escapeHtml(copy.name)} icon" />
          <div>
            <h1>${escapeHtml(copy.name)}</h1>
            <p>${escapeHtml(copy.tagline)}</p>
            <div class="app-meta-badges">
              <span class="badge badge-accent">${escapeHtml(catLabel)}</span>
              <span class="badge">${escapeHtml(app.packageId)}</span>
              ${app.languagesCount ? `<span class="badge">${escapeHtml(app.languagesCount)} Play Store Languages</span>` : ''}
            </div>
          </div>
        </div>
        <div class="app-hero-cta">
          <a class="btn btn-primary btn-lg" href="${escapeHtml(app.playStoreUrl)}" target="_blank" rel="noopener">Google Play ↗</a>
          <a class="btn btn-lg" href="${escapeHtml(privacyUrl)}">${escapeHtml(t('nav.privacy', 'Privacy Policy'))}</a>
        </div>
      </div>
    </section>

    <div class="detail-grid">
      <div>
        ${app.screenshots?.length ? `
          <section class="detail-card">
            <h2>${escapeHtml(t('app.screenshots', 'Screenshots'))}</h2>
            <div class="screenshots-strip">
              ${app.screenshots.map((src, idx) => `
                <button type="button" class="screenshot-thumb" data-src="${escapeHtml(src)}" aria-label="View screenshot ${idx + 1}">
                  <img src="${escapeHtml(src)}" alt="${escapeHtml(copy.name)} screenshot ${idx + 1}" loading="lazy" />
                </button>
              `).join('')}
            </div>
          </section>
        ` : ''}

        <section class="detail-card">
          <h2>${escapeHtml(t('app.about', 'About this app'))}</h2>
          <div class="description-text">${escapeHtml(copy.description)}</div>
        </section>
      </div>

      <aside>
        <section class="detail-card">
          <h2>${escapeHtml(t('app.info', 'App Information'))}</h2>
          <ul class="info-list">
            <li><strong>${escapeHtml(t('privacy.developer', 'Developer'))}:</strong> ${escapeHtml(site.developer)}</li>
            <li><strong>${escapeHtml(t('privacy.packageName', 'Package'))}:</strong> <code>${escapeHtml(app.packageId)}</code></li>
            <li><strong>${escapeHtml(t('privacy.lastUpdated', 'Last Updated'))}:</strong> ${escapeHtml(app.lastUpdated)}</li>
            <li><strong>${escapeHtml(t('privacy.contactEmail', 'Support'))}:</strong> <a href="mailto:${escapeHtml(site.email)}">${escapeHtml(site.email)}</a></li>
          </ul>
        </section>

        ${app.permissions?.length ? `
          <section class="detail-card">
            <h2>${escapeHtml(t('privacy.sections.permissions', 'Permissions'))}</h2>
            <ul class="info-list">
              ${app.permissions.map(p => `<li>${escapeHtml(p)}</li>`).join('')}
            </ul>
          </section>
        ` : ''}

        ${app.thirdPartySdks?.length ? `
          <section class="detail-card">
            <h2>${escapeHtml(t('privacy.sections.dataCollection', 'Third-Party SDKs'))}</h2>
            <ul class="info-list">
              ${app.thirdPartySdks.map(sdk => `<li>${escapeHtml(sdk)}</li>`).join('')}
            </ul>
          </section>
        ` : ''}
      </aside>
    </div>
  `;

  const lightbox = document.getElementById('lightboxModal');
  const lightboxImg = document.getElementById('lightboxImg');
  root.querySelectorAll('.screenshot-thumb').forEach(btn => {
    btn.addEventListener('click', () => {
      if (!lightbox || !lightboxImg) return;
      lightboxImg.src = btn.getAttribute('data-src');
      lightbox.showModal();
    });
  });
}

main();
