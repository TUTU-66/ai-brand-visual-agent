(() => {
  const url = new URL(location.href);
  const key = 'island-entered';
  function remember() {
    try { localStorage.setItem(key, 'yes'); } catch {}
    try { sessionStorage.setItem(key, 'yes'); } catch {}
  }
  if (url.searchParams.get('island') === 'enter') { remember(); return; }
  try { if (localStorage.getItem(key) === 'yes') return; } catch {}
  // Migrate an already-entered tab without making the person repeat the guide.
  try { if (sessionStorage.getItem(key) === 'yes') { remember(); return; } } catch {}
  // Preserve explicit destinations and account return parameters.
  if (url.search || url.hash) return;
  location.replace(new URL('guide-scroll-trial/index.html', location.href));
})();
