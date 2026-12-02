// Chat Dates for claude.ai: page-side listener (runs in the page's own context).
//
// Watches the JSON that claude.ai already loads for itself and passes on any chat records it
// contains (id, created and updated times). Matching is by the shape of the data, not by the
// address it came from, so a renamed endpoint keeps working. Responses are only read from a
// copy; the page always gets the original, untouched.

(() => {
  'use strict';
  if (window.__ccdSniff) return;
  window.__ccdSniff = true;

  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const MAX_BYTES = 3 * 1024 * 1024;

  function pick(o, keys) {
    for (const k of keys) if (o[k] != null) return o[k];
    return undefined;
  }

  function collect(node, out, depth) {
    if (!node || typeof node !== 'object' || depth > 5 || out.length > 5000) return;
    if (Array.isArray(node)) {
      for (let i = 0; i < node.length && i < 5000; i++) collect(node[i], out, depth + 1);
      return;
    }
    const id = pick(node, ['uuid', 'conversation_uuid', 'id']);
    const created = pick(node, ['created_at', 'createdAt', 'create_time']);
    // A chat has a name or title; a message (which also has an id and a time) has a sender.
    if (typeof id === 'string' && UUID.test(id) && created != null
        && ('name' in node || 'title' in node) && !('sender' in node) && !('role' in node)) {
      out.push({ id, c: created, u: pick(node, ['updated_at', 'updatedAt', 'update_time']) });
    }
    for (const k in node) {
      const v = node[k];
      if (v && typeof v === 'object') collect(v, out, depth + 1);
    }
  }

  async function inspect(res) {
    try {
      if (!res || !res.ok) return;
      const url = new URL(res.url, location.href);
      if (url.origin !== location.origin || !url.pathname.startsWith('/api/')) return;
      const type = res.headers.get('content-type') || '';
      if (!type.includes('json')) return;
      const len = Number(res.headers.get('content-length') || 0);
      if (len > MAX_BYTES) return;
      const data = await res.clone().json();
      const out = [];
      collect(data, out, 0);
      if (out.length) window.postMessage({ __ccd: 1, items: out }, location.origin);
    } catch {
      /* never let the listener affect the page */
    }
  }

  const original = window.fetch;
  window.fetch = function (...args) {
    const p = original.apply(this, args);
    p.then(inspect, () => {});
    return p;
  };
})();
