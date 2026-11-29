# AGENTS.md — Repo Buddy

Guidelines for coding agents modifying `repo-buddy`.

## Project Overview
`repo-buddy` is a lightweight, zero-build Android Chrome PWA for searching, reading, and adding files on the `main` branch of a user-configured GitHub repository via GitHub's REST API and a client-side Fine-Grained PAT.

## Tech Stack & Principles
- **Stack:** Vanilla HTML, CSS, and ES2020+ JavaScript (`app.html` app shell, `index.html` static home page, `manifest.json`, `sw.js`). Zero runtime dependencies, zero build tools, no `npm`/`node_modules`.
- **YAGNI Strictly Enforced:** Do not add frameworks, TypeScript compilation, OAuth backends, multi-branch UI, file editing/deletion, full-text indexing, or iOS workarounds unless explicitly requested.
- **Keep It Concise:** Prefer clean, single-line helpers and direct DOM/Fetch primitives over premature abstractions.
- **Visual Theme:** Hardcoded AMOLED dark theme (`#000000` background, `#ffffff` text, `#38bdf8` accent). Maintain >=44px touch targets and `16px` input font sizes for mobile ergonomics.

## Hard Architectural Invariants (Do Not Break)
1. **GitHub Pages Subpath Safety:** Never use root-leading paths (`/sw.js`, `/manifest.json`, `/share-target`). Always use relative `./` paths and resolve against `self.location.href` inside `sw.js`.
2. **Storage Namespacing:** All `github.io` sites share an origin. Prefix every `localStorage` key (`repobuddy_`), Cache name (`repobuddy-`), and IndexedDB database (`repobuddy-`).
3. **WebAPK Requirements:** `manifest.json` must retain valid `192x192` and `512x512` PNG icons (`icons/icon-192.png`, `icons/icon-512.png`) plus the maskable `icons/icon-maskable-512.png`. `start_url` is `./app.html`; the favicon is `icons/favicon-32.png` (the buddy mark, never text initials). Removing PNG icons breaks Chrome Android WebAPK minting and disables the Android Share Sheet integration.
4. **Share Target Redirect:** `sw.js` must redirect `POST ./share-target` using an **absolute URL** (`new URL('./app.html?shared=1', self.location.href).href`) with HTTP `303`.
5. **Sequential Commits Only:** Multi-file uploads must `await` each `PUT /contents/...` call sequentially. Parallel `PUT` calls cause `409 Conflict` errors on `main`.
6. **Private Media Reads:** Never point `<img>` tags at `raw.githubusercontent.com`. Fetch via GitHub API with `Accept: application/vnd.github.raw+json` + `Authorization` header, convert to `Blob` Object URLs, and revoke them via `URL.revokeObjectURL()` on viewer close.
7. **Large File Base64:** Always chunk `Uint8Array` conversion (`0x8000` slices) when generating base64 to prevent call-stack overflow on mobile photos.
8. **Permanent Session:** Never add session timers, idle logout, or re-auth prompts. Credentials stay in `localStorage` and are mirrored to IndexedDB (`repobuddy-session-db` / `kv`) so the session survives restarts; `navigator.storage.persist()` is requested. Only “Forget saved credentials” clears them.

## Security Rules
- **No Secrets in Repo:** Never commit PATs, tokens, or private target repo names. All credentials live solely in client storage on the user's device (`localStorage` + the IndexedDB session mirror).
- **Mask Tokens in Logs:** Always pass tokens through `maskPat()` before logging.
- **XSS-Safe Markdown:** Always extract code blocks/spans first and escape HTML entities (`& < > " '`) before rendering Markdown links, formatting, or images. Block `javascript:` and `data:` link schemes.

## Logging Standard
- Prefix all window logs with `[RepoBuddy]` and Service Worker logs with `[RepoBuddy:SW]`.
- Log API methods, endpoints, HTTP statuses, `x-ratelimit-remaining`, SW lifecycle events, and share-target file metadata (names/sizes/MIME types only—never log PATs or private file contents).

## Verification Checklist Before Finishing Edits
- [ ] All URLs in `app.html`, `index.html`, `manifest.json`, and `sw.js` are relative (`./...`).
- [ ] No external CDN scripts or CSS libraries were introduced.
- [ ] No hardcoded repository names or PATs exist anywhere in the codebase.
- [ ] `sw.js` does not cache `https://api.github.com` requests.
- [ ] Every newly created `blob:` URL is tracked and revoked when leaving the viewer.
- [ ] All modified files are provided in full or with exact, unambiguous diffs as requested.
