# Case study draft: Chat Dates for claude.ai

*Draft for the Level Play Digital site. Replace bracketed items before publishing.*

## The problem
claude.ai lists your chats in a sidebar, but it never tells you when you started one. If you use Claude
every day, "that conversation from early spring" turns into scrolling and guessing. The data exists:
claude.ai knows every chat's created date. It just doesn't show it.

## What we built
A free Chrome extension that adds each chat's created date to the claude.ai sidebar and to its search
results. Hover a chat for the exact time. Options let you show the last-updated date as well, move the
date beside the title, and choose a time zone.

[Screenshot: sidebar with dates]  [Screenshot: search results with dates]

## The hard part: building on a page you don't control
Adding a line of text is easy. Keeping it working on someone else's app is not. While we were building,
claude.ai switched its sidebar to a completely different structure *mid-session*. A typical extension
would have silently broken. We designed for that from the start:

- **Find content by meaning, not markup.** Chats are found by their links, not by internal class names
  that change with every release.
- **Read data by its shape, not its address.** The extension recognizes chat records in the data
  claude.ai already loads (an ID, a title, a created time), wherever that data comes from. A renamed
  endpoint doesn't break it.
- **Adapt the layout.** It detects how each row is laid out and places the date to fit. If a future
  layout would cause rows to overlap, it moves the date beside the title instead.
- **Fail safely, and say so.** If something unexpected happens repeatedly, it removes itself from the
  page, never breaks claude.ai, and shows a "!" on its icon with a plain-language reason.

## Privacy by design
No accounts, no analytics, no servers. It reads only chat IDs and dates, never message content, and
nothing leaves the browser. The code is open source: https://github.com/steemer473/chat-dates-for-claude.

## Results
- [Installs / rating after N weeks]
- Verified against [N] real chats, including chats nested in projects and pinned chats years old.
- One small permission (storage), running on claude.ai only.

## What this shows about how we work
[Two or three sentences on Level Play Digital's approach: small, sharp tools; resilience engineering;
privacy as a default. Link to Chatpendium if you're featuring it.]

**Get it free:** [Chrome Web Store link]
