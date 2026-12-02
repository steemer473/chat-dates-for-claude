# Chrome Web Store listing: Chat Dates for claude.ai

Paste these into the Chrome Web Store developer dashboard.

## Name
Chat Dates for claude.ai

## Short description (132 characters max)
See when each claude.ai chat was created, right in the sidebar and in search results. Hover for the exact time.

## Category
Productivity → Workflow & Planning (or Tools)

## Detailed description
Ever wonder when you started a conversation? claude.ai's sidebar shows your chats, but not when you created them.

Chat Dates for claude.ai adds each chat's created date under its title, in Recents, Pinned, and inside your projects. The same date appears next to chats in claude.ai search results. Hover a chat to see the exact time.

Features
• Created date for every chat in the sidebar: Recents, Pinned, and project chats
• Dates in claude.ai search results, so you can tell old chats from new at a glance
• Hover for the exact time (for example "Dec 1, 2026 · 7:23 PM")
• Optional: show the last-updated date too
• Date under the title (keeps full titles) or beside it
• Uses your time zone automatically, or pick one
• Matches claude.ai's look in light and dark mode
• Turn it on or off any time from the toolbar icon

Private by design
• Nothing leaves your browser: no accounts, no analytics, no tracking
• Reads only chat IDs and dates, never your messages
• Open source: https://github.com/steemer473/chat-dates-for-claude

Built to keep working
claude.ai changes often. If an update ever stops the dates from appearing, the extension turns itself off for that page instead of getting in your way, and shows a "!" on its icon so you know an update is on the way.

Unofficial. Not affiliated with or endorsed by Anthropic. "Claude" is a trademark of Anthropic.

Made by Level Play Digital: https://levelplaydigital.com

## Single purpose (dashboard → Privacy practices)
Shows the created date of each claude.ai chat in the claude.ai sidebar and search results.

## Permission justifications
| Permission | Justification |
|---|---|
| `storage` | Saves the user's display settings and caches chat created dates so they appear instantly. |
| Content scripts on `https://claude.ai/*` (host access) | Needed to add the dates to the claude.ai sidebar and search results, and to read chat dates from claude.ai with the user's existing session. Runs on no other site. |

## Remote code
No, the extension uses no remote code. All JavaScript is packaged in the extension.

## Data usage (dashboard → Privacy practices)
- Data collected: **none** (nothing is transmitted off the user's device).
- Check all three certifications: not sold to third parties; not used for unrelated purposes; not used for creditworthiness or lending.

## Privacy policy URL
Host `store/privacy-policy.html` on your site, for example
`https://levelplaydigital.com/chat-dates/privacy`, and paste that URL.

## Store assets checklist
- [ ] Icon 128×128: `icons/icon128.png`
- [ ] At least one screenshot, 1280×800 (or 640×400). Use chats with nothing private in the titles,
      or a test account. Suggested shots:
      1. Sidebar with dates under titles (light mode)
      2. Hover showing the exact time
      3. Search results with dates
      4. The settings popup
      5. Dark mode
- [ ] Small promo tile 440×280 (optional, but needed for featuring)
- [ ] Website: https://levelplaydigital.com
- [ ] Support: your support email or page

## Publisher setup (one time)
1. Register at https://chrome.google.com/webstore/devconsole ($5 one-time).
2. Prefer a group publisher for Level Play Digital rather than a personal account.
3. Verify levelplaydigital.com (Account → Verified publisher) using Google Search Console,
   so the listing shows "Offered by levelplaydigital.com" with a verified mark.

## Upload
Run `./package.sh` and upload `dist/chat-dates-<version>.zip`.
