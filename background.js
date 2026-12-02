// Chat Dates for claude.ai: shows a "!" on the extension icon when a claude.ai tab reports
// that dates can't be shown (usually because claude.ai changed), and keeps the reason for the popup.

chrome.runtime.onMessage.addListener((msg, sender) => {
  if (!msg || msg.type !== 'ccd-health' || !sender.tab) return;
  const tabId = sender.tab.id;
  const bad = msg.state !== 'ok';
  chrome.action.setBadgeText({ tabId, text: bad ? '!' : '' });
  if (bad) chrome.action.setBadgeBackgroundColor({ tabId, color: '#C2410C' });
  chrome.action.setTitle({ tabId, title: bad ? `Chat Dates: ${msg.reason}` : 'Chat Dates for claude.ai' });
  chrome.storage.session.set({ [`health:${tabId}`]: msg });
});

chrome.tabs.onRemoved.addListener((tabId) => chrome.storage.session.remove(`health:${tabId}`));
