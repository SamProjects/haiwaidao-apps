// High-Performance Multilingual Engine (64+ Languages, Parallel Fetch, Session Cache, RTL-aware)
const CACHE_VER = 'v3';
let siteConfig = null;
let bundledApps = null;
let currentLang = 'en';
let currentDict = null;
let enDict = null;

export async function initSite() {
  initTheme();

  const urlLang = new URLSearchParams(window.location.search).get('lang');
  const savedLang = safeGetItem('hwd_lang');
  const guessLang = urlLang || savedLang || guessBrowserLang();

  const [bundle, initialDict] = await Promise.all([
    loadBundle(),
    loadLocaleFile(guessLang).catch(() => null)
  ]);

  siteConfig = bundle.site;
  bundledApps = bundle.apps;

  currentLang = resolveLang(urlLang || savedLang || detectBrowserLang(siteConfig.languages) || siteConfig.defaultLang);

  if (initialDict && currentLang.toLowerCase() === guessLang.toLowerCase()) {
    currentDict = initialDict;
    if (currentLang === 'en') enDict = initialDict;
  } else {
    currentDict = await loadLocaleFile(currentLang).catch(() => null);
  }

  if (!currentDict) {
    enDict = enDict || await loadLocaleFile('en');
    currentDict = enDict;
  }

  applyLanguageState(false);
  setupLanguageModal();
  setupThemeToggle();
  return { siteConfig, currentLang, dict: currentDict };
}

export function getBundledApps() { return bundledApps; }
export function getSiteConfig() { return siteConfig; }
export function getCurrentLang() { return currentLang; }
export function getDict() { return currentDict || enDict; }

export function t(path, fallback = '') {
  const val = getByPath(currentDict, path);
  if (val !== undefined && val !== null && val !== '') return val;
  const enVal = enDict ? getByPath(enDict, path) : undefined;
  return enVal !== undefined ? enVal : fallback;
}

export function getAppCopy(slug, appStruct) {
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
  safeSetItem('hwd_lang', resolved);

  try {
    currentDict = await loadLocaleFile(resolved);
    if (resolved === 'en') enDict = currentDict;
  } catch {
    enDict = enDict || await loadLocaleFile('en');
    currentDict = enDict;
  }

  applyLanguageState(updateUrl);
}

export function enableDialogLightDismissFallback(dialog) {
  if (!dialog || ('closedBy' in HTMLDialogElement.prototype)) return;
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    const inside = (
      rect.top <= event.clientY &&
      event.clientY <= rect.top + rect.height &&
      rect.left <= event.clientX &&
      event.clientX <= rect.left + rect.width
    );
    if (!inside) dialog.close();
  });
}

function applyLanguageState(updateUrl) {
  const langObj = siteConfig.languages.find(l => l.code === currentLang) || siteConfig.languages[0];
  document.documentElement.lang = currentLang;
  document.documentElement.dir = langObj.rtl ? 'rtl' : 'ltr';

  if (updateUrl) {
    const u = new URL(window.location.href);
    u.searchParams.set('lang', currentLang);
    window.history.replaceState({}, '', u.toString());
  }

  applyStaticTranslations();
  updateLangButtonLabel(langObj);
  window.dispatchEvent(new CustomEvent('hwd:langchange', { detail: { lang: currentLang } }));
}

async function loadBundle() {
  const key = `hwd_bundle_${CACHE_VER}`;
  try {
    const cached = sessionStorage.getItem(key);
    if (cached) return JSON.parse(cached);
  } catch {}
  const data = await fetchJson('data/bundle.json');
  try { sessionStorage.setItem(key, JSON.stringify(data)); } catch {}
  return data;
}

async function loadLocaleFile(langCode) {
  const key = `hwd_i18n_${CACHE_VER}_${langCode}`;
  try {
    const cached = sessionStorage.getItem(key);
    if (cached) return JSON.parse(cached);
  } catch {}
  const data = await fetchJson(`data/i18n/${langCode}.json`);
  try { sessionStorage.setItem(key, JSON.stringify(data)); } catch {}
  return data;
}

export async function fetchJson(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${path}`);
  return res.json();
}

function guessBrowserLang() {
  const raw = (navigator.language || 'en').trim();
  const lower = raw.toLowerCase();
  if (lower === 'zh-tw' || lower === 'zh-hk' || lower === 'zh-hant') return 'zh-TW';
  if (lower.startsWith('zh')) return 'zh-CN';
  return lower.split('-')[0] || 'en';
}

function detectBrowserLang(languages) {
  const prefs = navigator.languages || [navigator.language || 'en'];
  for (const p of prefs) {
    const low = p.toLowerCase();
    const exact = languages.find(l => l.code.toLowerCase() === low);
    if (exact) return exact.code;
    if (low.startsWith('zh-tw') || low.startsWith('zh-hk') || low.startsWith('zh-hant')) return 'zh-TW';
    if (low.startsWith('zh')) return 'zh-CN';
    const base = low.split('-')[0];
    const match = languages.find(l => l.code.toLowerCase() === base);
    if (match) return match.code;
  }
  return 'en';
}

function resolveLang(code) {
  if (!code || !siteConfig?.languages) return 'en';
  const low = code.toLowerCase();
  const exact = siteConfig.languages.find(l => l.code.toLowerCase() === low);
  if (exact) return exact.code;
  const base = low.split('-')[0];
  const prefix = siteConfig.languages.find(l => l.code.toLowerCase() === base);
  return prefix ? prefix.code : siteConfig.defaultLang || 'en';
}

function applyStaticTranslations() {
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    const txt = t(key);
    if (txt) el.textContent = txt;
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
    const key = el.getAttribute('data-i18n-placeholder');
    const txt = t(key);
    if (txt) el.setAttribute('placeholder', txt);
  });
}

function updateLangButtonLabel(langObj) {
  const lbl = document.getElementById('langPickerBtnLabel');
  if (lbl && langObj) lbl.textContent = langObj.native || langObj.label || langObj.name || langObj.code;
}

function setupLanguageModal() {
  const btn = document.getElementById('langPickerBtn');
  const dialog = document.getElementById('langModal');
  const closeBtn = document.getElementById('langModalClose');
  const searchInput = document.getElementById('langSearchInput');
  const grid = document.getElementById('langGrid');
  if (!btn || !dialog || !grid) return;

  enableDialogLightDismissFallback(dialog);

  const renderGrid = (query = '') => {
    const q = query.trim().toLowerCase();
    const list = siteConfig.languages.filter(l => {
      const label = (l.label || l.name || '').toLowerCase();
      const native = (l.native || '').toLowerCase();
      const code = (l.code || '').toLowerCase();
      return !q || label.includes(q) || native.includes(q) || code.includes(q);
    });
    grid.innerHTML = list.map(l => `
      <button type="button" class="lang-option ${l.code === currentLang ? 'active' : ''}" data-lang="${escapeHtml(l.code)}">
        <div>${escapeHtml(l.native || l.label || l.code)}</div>
        <small style="color:var(--text-muted);font-size:0.76rem;">${escapeHtml(l.label || l.name || '')} · ${escapeHtml(l.code)}</small>
      </button>
    `).join('');

    grid.querySelectorAll('.lang-option').forEach(opt => {
      opt.addEventListener('click', async () => {
        const code = opt.getAttribute('data-lang');
        dialog.close();
        await loadLanguage(code, true);
      });
    });
  };

  btn.addEventListener('click', () => {
    if (searchInput) searchInput.value = '';
    renderGrid('');
    dialog.showModal();
    searchInput?.focus();
  });

  closeBtn?.addEventListener('click', () => dialog.close());
  searchInput?.addEventListener('input', () => renderGrid(searchInput.value));
}

/* Modern two-state color-scheme toggle backed by <meta name="color-scheme"> */
function getSystemScheme() {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getEffectiveScheme() {
  const stored = safeGetItem('color-scheme');
  if (stored === 'light' || stored === 'dark') return stored;
  return getSystemScheme();
}

function applySchemeMeta(stored) {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) meta.content = (stored === 'light' || stored === 'dark') ? stored : 'light dark';
  const btn = document.getElementById('themeToggleBtn');
  if (btn) btn.textContent = getEffectiveScheme() === 'dark' ? '☀️' : '🌙';
}

function initTheme() {
  applySchemeMeta(safeGetItem('color-scheme'));
  window.addEventListener('storage', (e) => {
    if (e.key === 'color-scheme') applySchemeMeta(e.newValue);
  });
}

function setupThemeToggle() {
  const btn = document.getElementById('themeToggleBtn');
  if (!btn) return;
  applySchemeMeta(safeGetItem('color-scheme'));
  btn.addEventListener('click', () => {
    const target = getEffectiveScheme() === 'dark' ? 'light' : 'dark';
    if (target === getSystemScheme()) {
      safeRemoveItem('color-scheme');
      applySchemeMeta(null);
    } else {
      safeSetItem('color-scheme', target);
      applySchemeMeta(target);
    }
  });
}

function safeGetItem(k) { try { return localStorage.getItem(k); } catch { return null; } }
function safeSetItem(k, v) { try { localStorage.setItem(k, v); } catch {} }
function safeRemoveItem(k) { try { localStorage.removeItem(k); } catch {} }

function getByPath(obj, path) {
  if (!obj || !path) return undefined;
  return path.split('.').reduce((acc, k) => (acc && acc[k] !== undefined ? acc[k] : undefined), obj);
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
