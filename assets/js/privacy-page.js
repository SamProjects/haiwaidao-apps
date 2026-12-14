import { initSite, t, getAppCopy, getSiteConfig, withLangUrl, escapeHtml } from './i18n.js';
import { loadAllApps } from './apps-registry.js';

let allApps = [];
let selectedSlug = '';

async function main() {
  await initSite();
  allApps = await loadAllApps();
  selectedSlug = new URLSearchParams(window.location.search).get('app') || '';

  render();
  window.addEventListener('hwd:langchange', render);
}

function render() {
  document.querySelectorAll('a[data-lang-link]').forEach(a => {
    a.setAttribute('href', withLangUrl(a.getAttribute('data-lang-link')));
  });

  const selector = document.getElementById('privacyAppSelect');
  const docEl = document.getElementById('privacyDocRoot');
  const backLink = document.getElementById('privacyBackLink');
  if (!selector || !docEl) return;

  selector.innerHTML = `
    <option value="">${escapeHtml(t('privacy.generalOption'))}</option>
    ${allApps.map(a => {
      const copy = getAppCopy(a.slug, a);
      return `<option value="${escapeHtml(a.slug)}" ${a.slug === selectedSlug ? 'selected' : ''}>${escapeHtml(copy.name)} (${escapeHtml(a.packageId)})</option>`;
    }).join('')}
  `;

  selector.onchange = () => {
    selectedSlug = selector.value;
    const u = new URL(window.location.href);
    if (selectedSlug) u.searchParams.set('app', selectedSlug);
    else u.searchParams.delete('app');
    window.history.replaceState({}, '', u.toString());
    render();
  };

  const app = allApps.find(a => a.slug === selectedSlug) || null;
  const site = getSiteConfig();

  if (backLink) {
    if (app) {
      backLink.href = withLangUrl(`app.html?id=${encodeURIComponent(app.slug)}`);
      backLink.textContent = t('privacy.backToApp');
    } else {
      backLink.href = withLangUrl('index.html');
      backLink.textContent = t('privacy.backHome');
    }
  }

  if (!app) {
    document.title = `${t('privacy.pageTitle')} — ${site.brandName}`;
    docEl.innerHTML = `
      <h1>${escapeHtml(t('privacy.generalTitle'))}</h1>
      <p>${escapeHtml(t('privacy.generalSubtitle'))}</p>
      <div class="privacy-meta-grid">
        <div class="privacy-meta-item"><strong>${escapeHtml(t('privacy.developer'))}</strong>${escapeHtml(site.developer)}</div>
        <div class="privacy-meta-item"><strong>${escapeHtml(t('privacy.contactEmail'))}</strong><a href="mailto:${escapeHtml(site.email)}">${escapeHtml(site.email)}</a></div>
        <div class="privacy-meta-item"><strong>${escapeHtml(t('privacy.lastUpdated'))}</strong>2026-12-15</div>
      </div>
      <h2>${escapeHtml(t('privacy.sections.overview'))}</h2>
      <p>${escapeHtml(t('privacy.generalBody.overview'))}</p>
      <h2>${escapeHtml(t('privacy.sections.localProcessing'))}</h2>
      <p>${escapeHtml(t('privacy.generalBody.localProcessing'))}</p>
      <h2>${escapeHtml(t('privacy.sections.dataCollection'))}</h2>
      <p>${escapeHtml(t('privacy.generalBody.dataCollection'))}</p>
      <h2>${escapeHtml(t('privacy.sections.permissions'))}</h2>
      <p>${escapeHtml(t('privacy.generalBody.permissions'))}</p>
      <h2>${escapeHtml(t('privacy.sections.userRights'))}</h2>
      <p>${escapeHtml(t('privacy.generalBody.userRights'))}</p>
      <h2>${escapeHtml(t('privacy.sections.children'))}</h2>
      <p>${escapeHtml(t('privacy.generalBody.children'))}</p>
      <h2>${escapeHtml(t('privacy.sections.changes'))}</h2>
      <p>${escapeHtml(t('privacy.generalBody.changes'))}</p>
      <h2>${escapeHtml(t('privacy.sections.contact'))}</h2>
      <p>${escapeHtml(t('privacy.generalBody.contact'))}</p>
    `;
    return;
  }

  const copy = getAppCopy(app.slug, app);
  document.title = `${copy.name} — ${t('privacy.pageTitle')}`;

  docEl.innerHTML = `
    <h1>${escapeHtml(copy.name)} — ${escapeHtml(t('privacy.pageTitle'))}</h1>
    <div class="privacy-meta-grid">
      <div class="privacy-meta-item"><strong>${escapeHtml(t('privacy.developer'))}</strong>${escapeHtml(site.developer)}</div>
      <div class="privacy-meta-item"><strong>${escapeHtml(t('privacy.packageName'))}</strong><code>${escapeHtml(app.packageId)}</code></div>
      <div class="privacy-meta-item"><strong>${escapeHtml(t('privacy.effectiveDate'))}</strong>${escapeHtml(app.effectiveDate)}</div>
      <div class="privacy-meta-item"><strong>${escapeHtml(t('privacy.lastUpdated'))}</strong>${escapeHtml(app.lastUpdated)}</div>
      <div class="privacy-meta-item"><strong>${escapeHtml(t('privacy.contactEmail'))}</strong><a href="mailto:${escapeHtml(site.email)}">${escapeHtml(site.email)}</a></div>
    </div>

    <h2>${escapeHtml(t('privacy.sections.overview'))}</h2>
    <p>${escapeHtml(copy.privacyNote || t('privacy.generalBody.overview'))}</p>

    <h2>${escapeHtml(t('privacy.sections.localProcessing'))}</h2>
    <p>${escapeHtml(t('privacy.generalBody.localProcessing'))}</p>

    <h2>${escapeHtml(t('privacy.sections.dataCollection'))}</h2>
    <p>${escapeHtml(t('privacy.generalBody.dataCollection'))}</p>
    ${app.thirdPartySdks?.length ? `
      <ul>
        ${app.thirdPartySdks.map(sdk => `<li>${escapeHtml(sdk)}</li>`).join('')}
      </ul>
    ` : ''}

    <h2>${escapeHtml(t('privacy.sections.permissions'))}</h2>
    <p>${escapeHtml(t('privacy.generalBody.permissions'))}</p>
    ${app.permissions?.length ? `
      <ul>
        ${app.permissions.map(p => `<li><code>${escapeHtml(p)}</code></li>`).join('')}
      </ul>
    ` : ''}

    <h2>${escapeHtml(t('privacy.sections.userRights'))}</h2>
    <p>${escapeHtml(t('privacy.generalBody.userRights'))}</p>

    <h2>${escapeHtml(t('privacy.sections.children'))}</h2>
    <p>${escapeHtml(t('privacy.generalBody.children'))}</p>

    <h2>${escapeHtml(t('privacy.sections.changes'))}</h2>
    <p>${escapeHtml(t('privacy.generalBody.changes'))}</p>

    <h2>${escapeHtml(t('privacy.sections.contact'))}</h2>
    <p>${escapeHtml(t('privacy.generalBody.contact'))}</p>
  `;
}

main();
