# Trove

**Drop anything. Trove files it for you.**

Trove is a local-first catalog for links, files, screenshots and notes. Drag something onto the page — or paste it — and Trove reads the clues, picks a collection, and saves it. Everything lives in your browser's IndexedDB, so there is no account, server database or upload.

```bash
npm start
# → http://localhost:5173
```

No dependencies, no build step. Just Node 18+.

## What it does

- **Drag & drop anything** — links from the address bar, files from Finder/Explorer, images, PDFs, code, zips, plain text, selections from a page.
- **Paste anywhere** — URLs become links, images become files, everything else becomes a note. (`⌘V` / `Ctrl+V`)
- **Auto-filing** — a small offline classifier sorts by host, file extension and content keywords.
- **A real catalog** — collections, tags, favorites, search, sorting, grid/list layouts and a detail drawer with previews for images, video, audio, PDFs, text and links.
- **Editable** — rename, re-file, tag, annotate, favorite, delete (with undo) and download.
- **Portable** — export the whole catalog (files included as data URLs) to one JSON file, and import it anywhere.
- **Local-first** — data stays in this browser, on this machine. Only link favicons are fetched from Google's favicon service; the app still works offline with letter tiles.

## Auto-filing, briefly

The classifier in `js/classify.js` runs in this order:

1. **Known hosts.** `github.com` → Code, `airbnb.com` → Travel, `arxiv.org` → Reading (tagged research/paper), etc.
2. **Path overrides.** Google Sheets → Data, Google Maps → Travel, GitHub issues → Code.
3. **Host/path heuristics.** `news.` and `/blog/` and `/recipe/` are useful clues for unknown sites.
4. **File extensions and MIME types.** `.psd` → Design, `.csv` → Data, `.pdf` → Documents, fonts → Design, and so on.
5. **Content keywords.** Notes and text files are scanned for recipe language, code syntax, travel plans, order confirmations, design notes and more.

Each item records *why* it was filed ("Matched github.com · a code host") and shows that reason in the detail drawer. If the guess is wrong, change the collection in one click; Trove remembers that you re-filed it.

Suggestions for new rules are easy to add: `HOST_RULES`, `PATH_HINTS`, `TEXT_RULES` and `EXT_CATEGORY` at the top of `js/classify.js`.

## Shortcuts

| Key | Action |
| --- | --- |
| `⌘K` / `Ctrl K` or `/` | Focus search |
| `N` | New note |
| `L` | Add link |
| `Esc` | Close drawer / search / sidebar |
| `Enter` on a card | Open detail drawer |

## Notes

- Stored in IndexedDB under the `trove` database (`items` + `blobs`). Clearing site data in your browser removes the catalog.
- Drag a **link** from your browser's address bar, not just text — Trove reads the `text/uri-list` and anchor title.
- A `.json` export can be imported from the upload icon in the sidebar. Imported files get fresh IDs so nothing is overwritten.
- This is a static app served by a tiny Node static server (`server.js`). Anything that serves this folder works.

## Files

```
index.html        app shell + SVG icon sprite
styles.css        design system, layout, components
js/app.js         UI, drag/drop/paste, drawer, import/export
js/classify.js    the offline filing brain
js/db.js          IndexedDB wrapper
server.js         zero-dependency static server
```
