// Runs before the stylesheets so a dark page never flashes light. A separate file because the CSP forbids
// inline scripts. Keep STORAGE_KEY equal to COLOR_MODE_STORAGE_KEY in src/config/app-config.ts (a test checks it).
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
})();
