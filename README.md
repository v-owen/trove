# Trove

**Drop anything. Trove files it for you.**

Trove is a local-first catalog for links, files, screenshots and notes. Drop a link, paste from the clipboard, drag in a file, or write a note, and Trove files it under a habitat. Standalone Trove stores the catalogue in the browser's IndexedDB. Docker Compose stores it in PostgreSQL.

Start Trove with `npm start` for browser storage, or run it with Docker Compose for a server-side catalogue.

## Run with Docker

```sh
docker compose up --build -d
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173). Compose publishes Trove on loopback and starts PostgreSQL on a private Docker network. To run alongside a local Node instance, start with `TROVE_PORT=5174 docker compose up --build -d` and open port 5174.

The `trove-db` volume holds catalogue items, file contents, and world journey totals. All browsers connected to that Trove server share the catalogue. Browser preferences such as the selected world stay in each browser. Set `TROVE_DB_PASSWORD` in `.env` before the first start to choose the database password.

To copy an existing browser catalogue, use **Export catalog** in the standalone instance and **Import catalog** in the Docker instance. The backup contains items and files. Journey totals belong to their original storage instance.

Compose passes the `LLM_*` settings listed below from the shell or the optional `.env` file. When using Docker Desktop with a model running on the host, use a URL such as `http://host.docker.internal:1234/v1`. The `trove-config` volume keeps model settings saved in the app when the container is recreated.

Run `docker compose down` to stop Trove and keep the database and settings volumes.

### Host on owen-homeserver over Tailscale

The Windows host runs Docker Desktop with Linux containers and WSL integration in Ubuntu. Tailscale must be signed in. The external SSD is exFAT, so PostgreSQL uses an ext4 filesystem inside `D:\Trove\trove-storage.ext4`. This image is provisioned at 32 GiB. Verify the drive is healthy before starting Trove:

```powershell
Get-Volume -DriveLetter D
fsutil dirty query D:
```

Add these settings to the server checkout’s `.env` before starting it. Use a unique, persistent database password.

```dotenv
TROVE_PORT=5173
TROVE_DB_DATA_DIR=/mnt/wsl/trove-ssd/postgres
TROVE_DB_PASSWORD=replace-with-a-generated-password
```

```powershell
$project = '/mnt/c/Users/owen/trove'
wsl.exe -d Ubuntu -u root -- sh "$project/deploy/mount-homeserver-storage.sh"
docker --context desktop-linux build --builder desktop-linux -t trove-trove .
wsl.exe -d Ubuntu -- docker compose --project-directory $project -f "$project/compose.yaml" -f "$project/compose.homeserver.yaml" up --no-build -d --wait
Invoke-RestMethod http://127.0.0.1:5173/api/storage
tailscale serve status
```

The storage check should report `mode: postgres`. Once `svc:trove` is defined in the Tailscale admin console, advertise the host for the service and approve it if required:

```powershell
tailscale serve --service=svc:trove --https=443 http://127.0.0.1:5173
tailscale serve status
```

Open the HTTPS URL that Serve prints from a device connected to your tailnet. Trove has one shared catalogue, so limit access with your tailnet policy if other people or devices share the network. The `TroveHomeserver` Windows task runs `deploy/start-homeserver.ps1` at Owen’s Windows sign-in. The startup script mounts the SSD image, waits for Docker Desktop, and starts Trove. The SSD needs to be connected as `D:` and Docker Desktop needs to start at sign-in.

PostgreSQL keeps uploaded file bytes, catalogue records, and journey totals inside the SSD image. Downloads are available from the Trove UI. The homeserver starts with its own catalogue. To transfer existing items and files, export them from the original Trove instance and import the backup through the homeserver URL.

---

## What it does

- **Drag & drop anything** — links from your address bar, files from Finder/Explorer, images, PDFs, code, zips, plain text, selections from a page.
- **Paste anywhere** — URLs become links, images become files, everything else becomes a note. (`⌘V` / `Ctrl+V`)
- **Model‑first filing** — connect any OpenAI‑compatible chat endpoint and it picks the habitat and tags. A small offline classifier takes over when no model is configured or the request fails.
- **A real catalog** — habitats, tags, favorites, search, sorting, grid/list layouts and a detail drawer with previews for images, video, audio, PDFs, text and links.
- **Editable** — rename, re‑file, tag, annotate, favorite, delete (with undo) and download.
- **Portable** — export the whole catalog (files included as data URLs) to one JSON file, and import it anywhere.
- **Local‑first** — the catalogue lives in your browser or your PostgreSQL instance. Trove uses letter tiles when link favicons are unavailable.

---

## Habitats

Every item settles into one of fifteen deep‑sea habitats. The names are playful, but each key maps to a plain, familiar bucket:

| Habitat | Holds |
| --- | --- |
| The Shipyard | Code, repos, docs and snippets |
| The Coral Garden | Design work: mockups, palettes, inspiration |
| The Sunken Gallery | Images: screenshots, photos, artwork |
| The Abyss Theater | Video: clips, streams, talks, films |
| Whale Song | Audio: tracks, podcasts, voice notes |
| The Archive | Paperwork: PDFs, notes, contracts, files |
| The Pearl Vault | Data: spreadsheets, datasets, dumps |
| The Reading Reef | Long reads: articles, papers, essays |
| The Current | News and current affairs |
| The Pod | People: posts, profiles, conversations |
| The Treasure Bazaar | Shopping: products, orders, wishlists |
| Open Water | Travel: trips, stays, routes |
| The Galley | Food: recipes, menus, orders |
| The Lighthouse | Tools: apps, dashboards, services |
| The Deep | Everything else, for now |

When something lands, a short animation shows its habitat and the progress earned in the active world. If a model re‑files it a moment later, the sidebar habitat pulses and the drawer explains why.

---

## Filing with a model

Trove speaks the OpenAI chat‑completions shape, so it works with OpenAI, OpenRouter, Groq, Together, a local Ollama or LM Studio server, and most gateways.

Open the sliders icon in the sidebar and fill in:

- **Endpoint** — the base URL, without `/chat/completions` (for example `https://api.openai.com/v1` or `http://localhost:11434/v1`).
- **Model** — for example `gpt-4o-mini`, `llama3.1` or whatever your provider exposes.
- **API key** — optional for local servers.

You can also configure it with environment variables before `npm start`:

```bash
LLM_BASE_URL=https://api.openai.com/v1 \
LLM_MODEL=gpt-4o-mini \
LLM_API_KEY=sk-... \
npm start
```

Or drop the same keys into a `.env` file in the project root — it's gitignored, so a private server address never lands in a commit:

```
# .env
LLM_BASE_URL=http://your-server:1234/v1
LLM_MODEL=qwen3.5-0.8b
```

Real environment variables take precedence over `.env`, and settings saved in the app take precedence over both.

If the model runs on another machine (a home server, say), start its server bound to the network rather than `127.0.0.1`. In LM Studio that's the **Serve on Local Network** switch; the app then reaches it at `http://your-server:1234/v1` with no API key.

The in‑app dialog writes settings to `~/.config/trove/ai.json` (or `$XDG_CONFIG_HOME/trove/ai.json`, or `$TROVE_CONFIG`) with owner‑only permissions. The key is held by the local Node process and is never sent back to the browser. Environment variables are used when no saved file exists. `LLM_TIMEOUT_MS` changes the 30‑second request timeout.

**What gets sent.** For a link: title, URL and domain. For a file: title, file name, MIME type, extension and, for text‑like files under 2.5 MB, the first 24 000 characters. For a note: title and text. The server clips text to 6 000 characters before calling the model. File blobs, images and the rest of your catalog never leave the machine.

Each item is saved immediately with the local rules, then re‑filed in the background when the model answers. The drawer shows whether the model or the local rules filed it, plus the reason and confidence. If the model is unreachable, the local filing stands and the sidebar says so.

Because the local rules already make a good guess for known hosts and file types, that guess travels with the request as a hint. A small model can lean on it instead of starting from scratch, and still override it when the content clearly says otherwise.

---

## Local filing, briefly

The classifier in `js/classify.js` runs in this order:

1. **Known hosts.** `github.com` → The Shipyard, `airbnb.com` → Open Water, `arxiv.org` → The Reading Reef (tagged research/paper), etc.
2. **Path overrides.** Google Sheets → The Pearl Vault, Google Maps → Open Water, GitHub issues → The Shipyard.
3. **Host/path heuristics.** `news.` and `/blog/` and `/recipe/` are useful clues for unknown sites.
4. **File extensions and MIME types.** `.psd` → The Coral Garden, `.csv` → The Pearl Vault, `.pdf` → The Archive, fonts → The Coral Garden, and so on.
5. **Content keywords.** Notes and text files are scanned for recipe language, code syntax, travel plans, order confirmations, design notes and more.

Each item records *why* it was filed ("Matched github.com · a code host") and shows that reason in the detail drawer. If the guess is wrong, change the habitat in one click; Trove remembers that you re‑filed it.

Suggestions for new rules are easy to add: `HOST_RULES`, `PATH_HINTS`, `TEXT_RULES` and `EXT_CATEGORY` at the top of `js/classify.js`.

---

## Shortcuts

| Key | Action |
| --- | --- |
| `⌘K` / `Ctrl K` or `/` | Focus search |
| `N` | New note |
| `L` | Add link |
| `Esc` | Close drawer / search / sidebar |
| `Enter` on a card | Open detail drawer |

---

## Notes

- Stored in IndexedDB under the `trove` database (`items` + `blobs`). Clearing site data in your browser removes the catalog.
- Drag a **link** from your browser's address bar, not just text — Trove reads the `text/uri-list` and anchor title.
- A `.json` export can be imported from the upload icon in the sidebar. Imported files get fresh IDs so nothing is overwritten.
- The app shell is static, but the optional model proxy lives in `server.js`. Serve the folder with any static host to run with local rules only; use `npm start` for the full model integration.

---

## Files

```
index.html        app shell + SVG icon sprite
styles.css        design system, layout, components
js/app.js         UI, drag/drop/paste, drawer, import/export
js/classify.js    the offline filing brain
js/ai.js          browser client for the local model proxy
js/db.js          browser IndexedDB storage
js/storage.js     browser and server storage client
server/postgres.js PostgreSQL catalogue storage
server.js         static server + OpenAI-compatible proxy (/api/config, /api/models, /api/classify)
```

---

## Development

- The app uses vanilla JavaScript modules. PostgreSQL mode uses the `pg` driver.
- `server.js` proxies `/api/config`, `/api/models` and `/api/classify` to an OpenAI‑compatible endpoint (LM Studio, Ollama, etc.).
- Models are loaded in LM Studio; the 0.8B Qwen variant is the recommended fast default.
- The `.env` file (gitignored) holds the base URL and model name. In‑app settings persist to `~/.config/trove/ai.json`.
- Use **Change world** at the bottom of the sidebar to switch between Deep Sea, Time Atlas, Neon Snake, Block World, Arcade, Deep Space and Cozy Farm. Each has a light and dark palette. Trove remembers your selection in this browser.
- Each world has a short sound when an item is filed. Use the speaker button in the sidebar to mute or enable filing sounds.
- Each newly filed item advances the active world's journey. Links and notes earn the base reward. File rewards increase with uploaded bytes in hundredths of the base reward, from 1× to a maximum of 5× at 100 MiB. A 12 MiB PDF earns 300 Arcade points, 300 Time Atlas years, or 750 Deep Space kilometres. **How scoring works** shows example sizes for the active world. Batches add up the individual rewards.
- The journey meter shows what’s left to earn and lists each milestone’s target. Each world has its own landing effect, with a larger burst when a filing reaches a milestone. Totals continue to grow after the final milestone.
- Journey totals are saved per world and survive catalogue edits and deletions. The file-size scale applies to new filings. Imports and sample entries use catalogue storage without awarding journey progress.

---

## License

MIT — use it, modify it, share it. Keep personal server info out of GitHub commits; `.env` is gitignored for a reason.
