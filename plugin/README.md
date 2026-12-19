# GitHub Projects Plugin

The Projects section of this portfolio is rendered from GitHub at runtime. There are no hardcoded project cards: a repository only appears if its public README contains a valid portfolio metadata block, and every field on its plate comes from that block.

This folder is plain browser ES modules — no React, no bundler, no `package.json`, no backend, no token.

- `plugin/github.js` — thin adapter that pins the reusable fetcher in `githubfetcher/githubfetcher.js` (fetch, metadata parsing, picture resolution, sorting, caching, error handling) to `mohamederg25`.
- `plugin/Projects.js` — renderer mounted into `#github-projects-root` (cards, loading skeletons, error + **Try again**, empty state).
- Wired by `index.html` with `<script type="module" src="plugin/Projects.js"></script>`.
- The reusable module, a standalone demo page and its own documentation live in `githubfetcher/` (`githubfetcher.js`, `demo.html`, `README.md`).

## What gets shown

1. The service reads every public repository owned by `mohamederg25`, forks included:
   `https://api.github.com/users/mohamederg25/repos?per_page=100&sort=updated`
2. For each repository it reads `README.md` (raw first, GitHub API fallback) and looks for a JSON block:

   ```md
   <!-- PORTFOLIO
   {
     "title": "Example",
     "summary": "One or two plain sentences about the project.",
     "image": "assets/poster.png",
     "tags": ["C++", "ESP32"],
     "role": "Firmware and sensors",
     "team": true,
     "demo": "https://example.dev",
     "featured": true,
     "status": "completed"
   }
   -->
   ```

3. A repository whose README has no valid block is skipped. A malformed JSON block counts as missing — nothing is guessed from repository description, topics, stars, language or dates.
4. Plates are ordered by `featured` (true first), then by repository `updated_at` (internal only — never displayed), then by title. The update date is not shown.
5. Each plate displays only:
   - README `title`, `summary`, `tags`, `role`, `team` (shown as **Team project**), `status`
   - the picture resolved from the repository (below)
   - the repository link, a `Fork` marker when the repo is a fork, and a `Live demo` link only when `demo` is a valid `http(s)` URL
   - a plate index (`01 / 05`) generated from the list position

No stars, dates, languages, GitHub topics, filters, skill bars or invented descriptions are rendered.

## Pictures

Images are resolved from the repository itself, preferring a folder named `assets`:

1. **`assets` folder** — an image declared in metadata under `assets/`, then an `assets/` image referenced in the README, then the best image found in an `assets/` folder in the repository tree.
2. **Another picture in the repository** — a valid metadata `image` path, another README image (for example a GitHub user-attachments poster), or the best raster image elsewhere in the repository tree (excluding icons, favicons, badges, build folders and tiny files).
3. **GitHub repository preview** — if the repository has no usable picture at all, the generated GitHub preview (`https://opengraph.githubassets.com/1/<user>/<repo>`) is shown as the repository's picture.

Metadata `image` values that are placeholders (`ADD_YOUR_PROJECT_POSTER_URL`, etc.) or point at missing files (`docs/screenshot.png`) are ignored. Relative paths are only accepted when the file exists in the repository tree. If a resolved picture fails to load in the browser, the plate quietly falls back to a text-only layout. For `SICAMAGRI`, the only `assets` image is the logo; a real screenshot should be committed as `assets/...` and set as `image` in its README to replace it.

## Caching and errors

- Caching is off (`cacheTtlMs: 0`), so each page load fetches fresh data from GitHub. This uses the unauthenticated API quota, so a reload after many reloads may hit the rate limit.
- Documented repositories also fetch their git tree (at most 5 concurrent requests) to validate image paths.
- Network failures, non-OK responses, unexpected payloads, 404 (user not found) and GitHub rate limits (with reset time) are turned into plain messages shown in the Projects section with a **Try again** button.
- Unauthenticated GitHub API quota is 60 requests/hour per IP. Because caching is off, every page load costs requests; if only tree requests fail, projects still render with the next available picture (README image or GitHub preview).

## Adding or updating a project

1. Make sure the repository is public. Forks are fine.
2. Add the `PORTFOLIO` block from the example above near the top of its `README.md` (before any other HTML comment is not required, but keep it unique — only the first block is read).
3. Put the picture you want in `assets/` (or another folder if the repo intentionally has no `assets/` folder) and point `image` at it, e.g. `assets/poster.png`.
4. Refresh the page. New or edited projects appear on every page load.

## Test locally

Serve this folder over HTTP (ES modules do not load from `file://`):

    python -m http.server 5500 --bind 127.0.0.1

Open `http://127.0.0.1:5500/` (or `index.html`). The page is static, so it deploys as-is to Netlify, GitHub Pages or any static host — new or edited projects appear on the next page load without a redeploy. A standalone demo of the fetcher is at `http://127.0.0.1:5500/githubfetcher/demo.html`.
