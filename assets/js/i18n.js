// Multilingual Engine (64+ Global Languages, RTL-aware, Zero External API)
let siteConfig = null;
let currentLang = 'en';
let currentDict = null;
let enDict = null;

export async function initSite() {
  initTheme();
  siteConfig = await fetchJson('data/site.json');
  enDict = await fetchJson('data/i18n/en.json');

  const urlLang = new URLSearchParams(window.location.search).get('lang');
  const savedLang = localStorage.getItem('hwd_lang');
  const detected = detectBrowserLang(siteConfig.languages);

  currentLang = resolveLang(urlLang || savedLang || detected || siteConfig.defaultLang);
  await loadLanguage(currentLang, false);

  setupLanguageModal();
  setupThemeToggle();
  return { siteConfig, currentLang, dict: currentDict };
}

export function getSiteConfig() { return siteConfig; }
export function getCurrentLang() { return currentLang; }
export function getDict() { return currentDict || enDict; }

export function t(path, fallback = '') {
  const val = getByPath(currentDict, path);
  if (val !== undefined && val !== null && val !== '') return val;
  const enVal = getByPath(enDict, path);
  return enVal !== undefined ? enVal : fallback;
}

export function getAppCopy(slug, appStruct) {
  // Priority: 1) inline appStruct.i18n[currentLang] -> 2) currentDict.apps[slug] -> 3) enDict.apps[slug]
  const inline = appStruct?.i18n?.[currentLang];
  const loc = currentDict?.apps?.[slug];
  const en = enDict?.apps?.[slug] || appStruct?.i18n?.en || {};
  return {
    name: inline?.name || loc?.name || en.name || slug,
    tagline: inline?.tagline || loc?.tagline || en.tagline || '',
    description: inline?.description || loc?.description || en.description || '',
    features: inline?.features || loc?.features || en.features || [],
    privacyNote: inline?.privacyNote || loc?.privacyNote || en.privacyNote || ''
  };
}

export function withLangUrl(url) {
  const u = new URL(url, window.location.href);
  u.searchParams.set('lang', currentLang);
  return u.pathname + u.search + u.hash;
}

export async function loadLanguage(langCode, updateUrl = true) {
  const resolved = resolveLang(langCode);
  currentLang = resolved;
  localStorage.setItem('hwd_lang', resolved);

  if (resolved === 'en') {
    currentDict = enDict;
  } else {
    try {
      currentDict = await fetchJson(`data/i18n/${resolved}.json`);
    } catch {
      currentDict = enDict;
    }
  }

  const langObj = siteConfig.languages.find(l => l.code === resolved) || siteConfig.languages[0];
  document.documentElement.lang = resolved;
  document.documentElement.dir = langObj.rtl ? 'rtl' : 'ltr';

  if (updateUrl) {
    const u = new URL(window.location.href);
    u.searchParams.set('lang', resolved);
    window.history.replaceState({}, '', u.toString());
  }

  applyStaticTranslations();
  updateLangButtonLabel(langObj);
  window.dispatchEvent(new CustomEvent('hwd:langchange', { detail: { lang: resolved } }));
}

function applyStaticTranslations() {
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    const text = t(key);
    if (text) el.textContent = text;
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const key = el.getAttribute('data-i18n-placeholder');
    const text = t(key);
    if (text) el.setAttribute('placeholder', text);
  });
}

function updateLangButtonLabel(langObj) {
  const btn = document.getElementById('langPickerBtnLabel');
  if (btn && langObj) btn.textContent = langObj.native;
}

function setupLanguageModal() {
  const openBtn = document.getElementById('langPickerBtn');
  const modal = document.getElementById('langModal');
  const closeBtn = document.getElementById('langModalClose');
  const searchInput = document.getElementById('langSearchInput');
  const grid = document.getElementById('langGrid');
  if (!openBtn || !modal || !grid) return;

  const renderGrid = (filter = '') => {
    const q = filter.trim().toLowerCase();
    const list = siteConfig.languages.filter(l =>
      !q || l.label.toLowerCase().includes(q) || l.native.toLowerCase().includes(q) || l.code.toLowerCase().includes(q)
    );
    grid.innerHTML = list.map(l => `
      <button type="button" class="lang-option ${l.code === currentLang ? 'active' : ''}" data-lang-code="${l.code}">
        <span class="lang-native">${escapeHtml(l.native)}</span>
        <span class="lang-en">${escapeHtml(l.label)} (${escapeHtml(l.code)})</span>
      </button>
    `).join('');

    grid.querySelectorAll('.lang-option').forEach(btn => {
      btn.addEventListener('click', async () => {
        await loadLanguage(btn.dataset.langCode, true);
        modal.classList.remove('open');
      });
    });
  };

  openBtn.addEventListener('click', () => {
    if (searchInput) searchInput.value = '';
    renderGrid('');
    modal.classList.add('open');
    setTimeout(() => searchInput?.focus(), 50);
  });

  closeBtn?.addEventListener('click', () => modal.classList.remove('open'));
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.remove('open');
  });
  searchInput?.addEventListener('input', (e) => renderGrid(e.target.value));
}

function initTheme() {
  const saved = localStorage.getItem('hwd_theme');
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const theme = saved || (prefersDark ? 'dark' : 'light');
  document.documentElement.setAttribute('data-theme', theme);
}

function setupThemeToggle() {
  const btn = document.getElementById('themeToggleBtn');
  if (!btn) return;
  const updateIcon = () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    btn.textContent = isDark ? '☀️' : '🌙';
  };
  updateIcon();
  btn.addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const next = isDark ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    localStorage.setItem('hwd_theme', next);
    updateIcon();
  });
}

function detectBrowserLang(languages) {
  const nav = navigator.language || 'en';
  if (languages.some(l => l.code.toLowerCase() === nav.toLowerCase())) {
    return languages.find(l => l.code.toLowerCase() === nav.toLowerCase()).code;
  }
  const base = nav.split('-')[0].toLowerCase();
  if (base === 'zh') return nav.includes('TW') ? 'zh-TW' : nav.includes('HK') ? 'zh-HK' : 'zh-CN';
  const match = languages.find(l => l.code.toLowerCase() === base);
  return match ? match.code : 'en';
}

function resolveLang(code) {
  if (!code || !siteConfig) return 'en';
  const exact = siteConfig.languages.find(l => l.code.toLowerCase() === code.toLowerCase());
  return exact ? exact.code : 'en';
}

function getByPath(obj, path) {
  return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined ? acc[part] : undefined), obj);
}

export async function fetchJson(url) {
  const res = await fetch(url, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
  return res.json();
}

export function escapeHtml(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
