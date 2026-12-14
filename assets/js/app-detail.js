import { initSite, t, getAppCopy, withLangUrl, escapeHtml } from './i18n.js';
import { loadAppBySlug, renderAppIconHtml } from './apps-registry.js';

let currentApp = null;

async function main() {
  await initSite();
  const slug = new URLSearchParams(window.location.search).get('id');
  currentApp = slug ? await loadAppBySlug(slug) : null;

  render();
  window.addEventListener('hwd:langchange', render);
}

function render() {
  document.querySelectorAll('a[data-lang-link]').forEach(a => {
    a.setAttribute('href', withLangUrl(a.getAttribute('data-lang-link')));
  });

  const container = document.getElementById('appDetailRoot');
  if (!container) return;

  if (!currentApp) {
    document.title = `${t('detail.notFoundTitle')} — Haiwaidao Apps`;
    container.innerHTML = `
      <div class="empty-state">
        <h2>${escapeHtml(t('detail.notFoundTitle'))}</h2>
        <p>${escapeHtml(t('detail.notFoundDesc'))}</p>
        <a class="btn btn-primary" href="${withLangUrl('index.html')}">${escapeHtml(t('detail.backHome'))}</a>
      </div>
    `;
    return;
  }

  const copy = getAppCopy(currentApp.slug, currentApp);
  document.title = `${copy.name} — Haiwaidao Apps`;
  const privacyUrl = withLangUrl(`privacy.html?app=${encodeURIComponent(currentApp.slug)}`);
  const fullPrivacyUrl = new URL(`privacy.html?app=${encodeURIComponent(currentApp.slug)}`, window.location.href).toString();

  const featureBannerHtml = currentApp.featureGraphic ? `
    <div class="feature-banner">
      <img src="${escapeHtml(currentApp.featureGraphic)}" alt="${escapeHtml(copy.name)}" loading="lazy" />
    </div>
  ` : '';

  const screenshotsHtml = (currentApp.screenshots && currentApp.screenshots.length > 0) ? `
    <section class="screenshots-section">
      <div class="screenshots-track">
        ${currentApp.screenshots.map((src, idx) => `
          <div class="screenshot-item" data-lightbox-src="${escapeHtml(src)}">
            <img src="${escapeHtml(src)}" alt="${escapeHtml(copy.name)} screenshot ${idx + 1}" loading="lazy" />
          </div>
        `).join('')}
      </div>
    </section>
  ` : '';

  container.innerHTML = `
    <a class="back-link" href="${withLangUrl('index.html')}">${escapeHtml(t('detail.backHome'))}</a>

    <section class="detail-hero">
      ${renderAppIconHtml(currentApp, 'detail-icon')}
      <div class="detail-info">
        <h1>${escapeHtml(copy.name)}</h1>
        <p>${escapeHtml(copy.description)}</p>
        <div class="app-badges" style="margin-bottom: 16px;">
          <span class="badge">${escapeHtml(t(`categories.${currentApp.category}`, currentApp.category))}</span>
          <span class="badge">${escapeHtml(t('catalog.version'))}: ${escapeHtml(currentApp.version)}</span>
          <span class="badge">${escapeHtml(currentApp.packageId)}</span>
          ${currentApp.onDevice ? `<span class="badge badge-green">${escapeHtml(t('catalog.onDeviceBadge'))}</span>` : ''}
        </div>
        <div class="card-actions" style="flex-wrap:wrap;">
          ${currentApp.playStoreUrl
            ? `<a class="btn btn-primary" href="${escapeHtml(currentApp.playStoreUrl)}" target="_blank" rel="noopener">${escapeHtml(t('detail.googlePlay'))}</a>`
            : `<span class="btn" style="opacity:0.75;cursor:default;">${escapeHtml(t('detail.comingSoon'))}</span>`
          }
          <a class="btn btn-primary" href="${privacyUrl}">${escapeHtml(t('detail.openPrivacy'))}</a>
          <button type="button" class="btn" id="copyPrivacyBtn">${escapeHtml(t('detail.copyPrivacyUrl'))}</button>
        </div>
      </div>
    </section>

    ${featureBannerHtml}
    ${screenshotsHtml}

    <div class="detail-grid">
      <section class="panel">
        <h2>${escapeHtml(t('detail.featuresTitle'))}</h2>
        <ul class="feature-list">
          ${copy.features.map(f => `
            <li>
              <span class="feature-check">✓</span>
              <span>${escapeHtml(f)}</span>
            </li>
          `).join('')}
        </ul>
      </section>

      <aside class="panel">
        <h2>${escapeHtml(t('detail.privacyTitle'))}</h2>
        <p style="color:var(--text-muted);margin-top:0;">${escapeHtml(copy.privacyNote || t('detail.privacyDesc'))}</p>
        <p style="font-size:0.85rem;color:var(--text-muted);">
          <strong>${escapeHtml(t('privacy.lastUpdated'))}:</strong> ${escapeHtml(currentApp.lastUpdated)}
        </p>
        <a class="btn btn-primary" style="width:100%;" href="${privacyUrl}">${escapeHtml(t('detail.openPrivacy'))}</a>
      </aside>
    </div>
  `;

  document.getElementById('copyPrivacyBtn')?.addEventListener('click', async (e) => {
    try {
      await navigator.clipboard.writeText(fullPrivacyUrl);
      const btn = e.currentTarget;
      const orig = btn.textContent;
      btn.textContent = t('detail.copied');
      setTimeout(() => { btn.textContent = orig; }, 1800);
    } catch {}
  });

  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');
  container.querySelectorAll('[data-lightbox-src]').forEach(item => {
    item.addEventListener('click', () => {
      if (!lightbox || !lightboxImg) return;
      lightboxImg.src = item.dataset.lightboxSrc;
      lightbox.classList.add('open');
    });
  });
}

main();
