# VeloPulse

<p align="center">
  <img src="public/assets/aistudio/Gemini_Generated_Image_b00ee650.png" alt="VeloPulse Logo" width="96" />
</p>

A fast multi-account messaging workspace inspired by Telegram, built with **React 19**, **Vite**, **Tailwind CSS v4**, and **TypeScript**.

## Features
- **20 Simultaneous Accounts (up to 30 with VeloPulse Plus):** Instant left-rail switcher with live unread badges, slot numbers (`01`–`30`), custom avatar colors/photos, and `Alt+1..9` shortcuts.
- **Full Messaging Experience:** Direct chats, groups, broadcast channels, Saved Messages, replies, edits, message pinning, forwarding across accounts, emoji reactions, image/file attachments, per-chat drafts, in-chat search, archive & mute.
- **VeloPulse Plus:** Monthly (`₹259/mo`) and Annual (`₹1,300/yr`) plans unlocking 6 paired Light/Dark accent themes, exclusive wallpapers (Aurora, Doodle, Sunset), custom bubble shapes, 30 account slots, 5 MB attachment limit, custom profile badges, and extra reactions. *(Local preview mode — no real charges.)*
- **Local Persistence & Backup:** All state persists in `localStorage` with one-click JSON export/import and demo reset.

## Local Development
```bash
npm install
npm run dev
```

## Production Build
```bash
npm run build
npm run lint
```
