// Remove campaign tracking parameters without changing application routes or auth tokens.
(() => {
  const url = new URL(window.location.href);
  let changed = false;
  for (const name of [...url.searchParams.keys()]) {
    if (/^utm_/i.test(name)) {
      url.searchParams.delete(name);
      changed = true;
    }
  }
  if (changed) {
    window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
  }
})();
