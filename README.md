# repo-buddy

A frictionless mobile companion for a private "catch-all" GitHub repository (`main` branch). Search every folder path, read Markdown and text notes, view private repo images, and capture notes or upload files from an Android phone — including straight from the Android Share Sheet.

**Live site: https://spuds0588.github.io/repo-buddy/**
**App: https://spuds0588.github.io/repo-buddy/app.html**

No backend, no build step, no dependencies: static HTML, CSS and JavaScript served by GitHub Pages.

## Setup

1. Open the live URL in Chrome on Android.
2. Create a GitHub **fine-grained personal access token** scoped to the one repository you want to use, with **Repository permissions → Contents: Read and write**. The setup screen links straight to the token page.
3. Paste `owner/repo` and the token into the app. Repo Buddy verifies access with `GET /repos/{owner}/{repo}` before saving both to this device only.
4. Use Chrome's **Install app** (or the app's menu) to install it. After the WebAPK is minted, Repo Buddy appears in the Android Share Sheet.

## Features

- **Full-path search** across the recursive tree of `main`, case-insensitive multi-term matching over every file and folder path.
- **Built-in readers** — XSS-safe Markdown renderer (headings, lists, task lists, code, quotes, links), monospace text view, and an authenticated image viewer. Private relative Markdown images are hydrated through the GitHub API, never `raw.githubusercontent.com`.
- **Quick note** with a remembered folder, timestamp filename fallback, live target-path preview and duplicate blocking.
- **Multi-file upload** with a **destination folder picker** that suggests the repository's existing folders, defaults to the top of `main` or the last folder you used, and shows the exact path each file will land at. Per-file renaming, `+ts` collision fix, sequential commits (no `409` races).
- **Web Share Target** — shared files queue for upload; shared text/title/URL pre-fills a Markdown note.
- **Permanent session** — once connected, the repository and token stay on the device indefinitely (localStorage, mirrored in IndexedDB, with persistent-storage requested). Nothing expires until you tap **Forget saved credentials**.
- **AMOLED dark theme**, bottom thumb navigation, safe-area padding, offline app-shell cache, buddy-mark app icon and favicon.

All credentials stay in the browser; the only network destination is `https://api.github.com`.

## Site structure

`index.html` is a minimalist black-and-white home page for the project, with SEO metadata, Open Graph tags, JSON-LD (SoftwareApplication, HowTo, FAQPage), `robots.txt`, `sitemap.xml` and `llms.txt` for answer engines. It links into the app and redirects installed/standalone launches straight to `app.html`. The app itself lives at `app.html`, which is what `manifest.json` launches and what the share target redirects to.

## Deploy

The repository is a complete static site. On GitHub, enable **Settings → Pages → Deploy from a branch → `main` / (root)**. Every push to `main` publishes to https://spuds0588.github.io/repo-buddy/.

Everything is referenced with relative `./` paths so the project page works from the `/repo-buddy/` subpath, and `.nojekyll` keeps Jekyll from touching the files.

## Files

```text
index.html      SEO/AEO home page (black and white, static)
app.html        complete app UI + client logic
manifest.json   PWA metadata, PNG icons, share_target
sw.js           app-shell cache + POST ./share-target interceptor
icons/          buddy icon set — 192/512, maskable 512, favicon 32/48, apple-touch 180
robots.txt      crawler rules + sitemap pointer
sitemap.xml     canonical URLs
llms.txt        plain-text summary for answer engines
ai_studio_code.txt   master developer document (PRD + implementation guide)
```

MIT licensed.
