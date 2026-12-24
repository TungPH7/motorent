// Runs before the stylesheets so a dark page never flashes light, and a holiday theme never flashes red.
// A separate file because the CSP forbids inline scripts. Keep the two keys equal to
// COLOR_MODE_STORAGE_KEY and ACTIVE_THEME_STORAGE_KEY in src/config/app-config.ts (a test checks it).
// <ActiveTheme /> corrects the remembered theme once the api answers.
(function () {
  var STORAGE_KEY = 'motorent-admin:mode';
  var mode = null;
  try {
    mode = window.localStorage.getItem(STORAGE_KEY);
  } catch (_error) {
    mode = null;
  }
  if (mode !== 'light' && mode !== 'dark') {
    mode =
      window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
        ? 'dark'
        : 'light';
  }
  document.documentElement.dataset.mode = mode;
  var theme = null;
  try {
    theme = window.localStorage.getItem('motorent-admin:theme');
  } catch (_error) {
    theme = null;
  }
  if (theme !== null && /^[a-z-]+$/.test(theme)) {
    document.documentElement.setAttribute('data-theme', theme);
  }
})();
