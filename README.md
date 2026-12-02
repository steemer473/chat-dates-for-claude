# Chat Dates for claude.ai

A free Chrome extension that shows each chat's **created date** on claude.ai:

- **Sidebar:** under each chat's title in Recents, Pinned and inside expanded projects.
- **Search results:** next to each chat in claude.ai's search (⌘K / Ctrl+K).
- **Hover** a chat for the exact time, for example `Dec 1, 2026 · 7:23 PM`.

Unofficial. Not affiliated with or endorsed by Anthropic. Made by [Level Play Digital](https://levelplaydigital.com).

## Where the dates come from

claude.ai provides each chat's `created_at` and `updated_at` to your browser. The extension gets them, in order:

1. **From data the page already loads** (`sniff.js`). It recognizes chat records by their shape (an ID, a title, a created time) in claude.ai's own JSON responses, whatever the address. It makes no extra requests.
2. **From claude.ai's chat list**, using your existing sign-in: `/api/organizations/{org}/chat_conversations?starred=true` for pinned chats, then pages of `?limit=100&offset=N`.
3. **From the single chat's record**, for the rare chat found in neither.

Nothing leaves claude.ai. Dates are cached in the extension's local storage.

## How it holds up when claude.ai changes

- **Rows** are found by their `/chat/<id>` links, not by claude.ai's internal class names.
- **The date** goes after whichever part of the row holds the title. It handles links laid out as rows (flex) or as blocks; claude.ai has used both.
- **Overlap check:** if putting the date under the title would overlap the next row, it switches to beside the title for that page.
- **Fail-safe:** after repeated errors on a page, it removes everything it added and stops.
- **Warning badge:** the toolbar icon shows **!** when chats are found but dates can't be read or placed. The popup says which.

## Install (development)

1. Open `chrome://extensions` and turn on **Developer mode**.
2. Click **Load unpacked** and choose this folder.
3. Reload claude.ai tabs. After editing files, click the extension's **reload** icon, then reload claude.ai.

## Settings

Click the toolbar icon:

- **Show dates:** on or off, applied right away.
- **Show:** created date, or created and last updated.
- **Position in the sidebar:** under the title (default) or right of the title.
- **Time zone:** automatic (your computer's zone) or any zone.

## Remove

Click **Remove** at `chrome://extensions`. Everything it stored is deleted.

## Publishing

- `store/LISTING.md`: store copy, permission justifications, privacy answers and an asset checklist.
- `store/privacy-policy.html`: host this and link it in the listing.
- `store/case-study.md`: a draft for the Level Play Digital site.
- `./package.sh`: builds `dist/chat-dates-<version>.zip` for upload.

## Files

| File | What it does |
|---|---|
| `manifest.json` | Extension definition (Manifest V3). |
| `sniff.js` | Runs in the page; passes on chat dates from claude.ai's own data. |
| `content.js` | Finds chat rows and search results, gets dates and draws them; health checks. |
| `content.css` | Styles, scoped to what the extension adds. |
| `background.js` | Sets the "!" badge and its reason. |
| `popup.html`, `popup.js` | Settings, and a status message when something's wrong. |

## License

MIT. See [LICENSE](LICENSE).
