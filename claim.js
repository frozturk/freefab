(() => {
  if (window.__fab?.running) return 'already running';
  const st = (window.__fab = {
    running: true, pages: 0, seen: 0, owned: 0, added: 0, failed: 0, skippedPaid: 0,
    cursor: localStorage.getItem('fabClaimCursor') || null, last: null, error: null, done: false,
  });
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const csrf = () => document.cookie.match(/fab_csrftoken=([^;]+)/)[1];
  const req = async (url, opts) => {
    for (let i = 0; i < 8; i++) {
      let r;
      try { r = await fetch(url, { ...opts, signal: AbortSignal.timeout(30000) }); }
      catch (e) { st.last = `retry ${e.name}`; await sleep(10000); continue; }
      if (r.status === 429 || r.status >= 500) { st.last = `backoff ${r.status}`; await sleep(30000 * (i + 1)); continue; }
      return r;
    }
    throw new Error('too many retries ' + url);
  };
  (async () => {
    try {
      while (true) {
        const q = new URLSearchParams({ seller: 'Quixel Megascans', sort_by: '-createdAt' });
        if (st.cursor) q.set('cursor', st.cursor);
        const page = await (await req('/i/listings/search?' + q)).json();
        st.pages++;
        const free = page.results.filter((r) => r.startingPrice?.price === 0 && r.startingPrice.offerId);
        st.seen += page.results.length;
        st.skippedPaid += page.results.length - free.length;
        if (free.length) {
          const ids = free.map((r) => 'listing_ids=' + r.uid).join('&');
          const states = await (await req('/i/users/me/listings-states?' + ids)).json();
          const have = new Set(states.filter((s) => s.acquired).map((s) => s.uid));
          for (const it of free) {
            if (have.has(it.uid)) { st.owned++; continue; }
            const fd = new FormData();
            fd.append('offer_id', it.startingPrice.offerId);
            const r = await req(`/i/listings/${it.uid}/add-to-library`, {
              method: 'POST', body: fd, headers: { 'X-CsrfToken': csrf(), 'X-Requested-With': 'XMLHttpRequest' },
            });
            if (r.ok) st.added++;
            else {
              st.failed++;
              st.last = `${r.status} ${it.uid} ${(await r.text()).slice(0, 200)}`;
              if (r.status === 401 || r.status === 403) throw new Error('auth/forbidden: ' + st.last);
            }
            await sleep(250);
          }
        }
        st.cursor = page.cursors?.next || null;
        if (!st.cursor) { st.done = true; localStorage.removeItem('fabClaimCursor'); break; }
        localStorage.setItem('fabClaimCursor', st.cursor);
        await sleep(300);
      }
    } catch (e) {
      st.error = String(e);
    } finally {
      st.running = false;
    }
  })();
  return 'started';
})()
