const DEFAULTS = { enabled: true, show: 'created', layout: 'below', timeZone: '' };

chrome.storage.sync.get(DEFAULTS).then((s) => {
  const enabled = document.getElementById('enabled');
  enabled.checked = s.enabled;
  enabled.addEventListener('change', () => chrome.storage.sync.set({ enabled: enabled.checked }));

  for (const name of ['show', 'layout']) {
    for (const input of document.querySelectorAll(`input[name="${name}"]`)) {
      input.checked = input.value === s[name];
      input.addEventListener('change', () => chrome.storage.sync.set({ [name]: input.value }));
    }
  }

  const tz = document.getElementById('timeZone');
  const local = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const zones = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : [];
  tz.append(new Option(`Automatic (${local})`, ''));
  for (const z of zones) tz.append(new Option(z.replace(/_/g, ' '), z));
  tz.value = s.timeZone;
  tz.addEventListener('change', () => chrome.storage.sync.set({ timeZone: tz.value }));
});

// Show why dates aren't appearing on the current tab, if they aren't.
chrome.tabs.query({ active: true, currentWindow: true }).then(async ([tab]) => {
  if (!tab) return;
  const key = `health:${tab.id}`;
  const { [key]: h } = await chrome.storage.session.get(key);
  if (h && h.state !== 'ok') {
    const el = document.getElementById('status');
    el.textContent = `${h.reason} Try reloading the page; if it persists, check for an update.`;
    el.className = 'status bad';
  }
});
