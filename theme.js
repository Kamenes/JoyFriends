(() => {
  'use strict';

  let appearance = 'light';
  try {
    const saved = localStorage.getItem('joy-friends-state-v10');
    const state = saved ? JSON.parse(saved) : null;
    if (state?.settings?.appearance === 'dark') appearance = 'dark';
  } catch {
    // Keep the dependable light default when storage is unavailable or malformed.
  }

  document.documentElement.dataset.theme = appearance;
  document.querySelector('meta[name="theme-color"]')?.setAttribute(
    'content',
    appearance === 'dark' ? '#101512' : '#f3f4ee',
  );
})();
