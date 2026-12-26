// A browser may take the graphics context away from a page: phones do it to pages in the background, a driver when it restarts.
// Nearly everything this map draws with was baked on the GPU and is gone then, so the page starts afresh and returns to the
// view it had. If it happens again soon after, it goes on with the simpler graphics; if even that does not hold, it says so.
const KEY = 'campus-context', SOON = 90e3;
const read = () => { try { return JSON.parse(sessionStorage.getItem(KEY)) || {}; } catch { return {}; } };
const write = (s) => { try { sessionStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode */ } };

/** What the page left behind when it lost its context: `view` to return to (once), `simple`: use the simpler graphics. */
export function keptView() {
  const { view = null, at = 0, losses = 0 } = read();
  if (view) write({ at, losses });
  return { view, simple: losses > 1 && Date.now() - at < 30 * 60e3 };
}

/** `view()`: state to return to; `stop()`: called at once; `fail(message)`: the context keeps getting lost. */
export function watchContext(canvas, { view, stop, fail }) {
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    const { at = 0, losses = 0 } = read(), n = Date.now() - at < SOON ? losses + 1 : 1;
    write({ at: Date.now(), losses: n, view: view() });
    stop();
    if (n > 2) { fail('浏览器一再收回了显卡资源。请关掉一些标签页，再重新打开本页。'); return; }
    const again = () => { if (!document.hidden) location.reload(); };
    document.addEventListener('visibilitychange', again);
    setTimeout(again, 600);
  });
}
