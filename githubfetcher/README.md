# GitHub Fetcher
<!-- PORTFOLIO
{
  "title": "GitHub Fetcher",
  "summary": "Dependency-free browser module that reads a GitHub profile's README metadata and returns a sorted, cached project list with resolved preview images.",
  "tags": ["JavaScript", "ES modules", "GitHub API", "localStorage"],
  "role": "Solo project",
  "status": "Completed"
}
-->

A small browser-only ES module that turns a GitHub profile into a live project gallery. It reads a user's public repositories, keeps the ones whose README declares a `PORTFOLIO` metadata block, resolves a preview picture, and returns plain JavaScript objects you can render any way you like.

No backend, no build step, no token, no dependencies. Requests go straight from the browser to `api.github.com` and `raw.githubusercontent.com`.

```
githubfetcher/
├── githubfetcher.js   the module
├── demo.html          a working page that uses it
└── README.md          this file
```

## Quick start

ES modules need an HTTP origin, so serve the folder instead of opening the file directly:

```powershell
cd portfolio
python -m http.server 5500
# demo:    http://127.0.0.1:5500/githubfetcher/demo.html
# example: http://127.0.0.1:5500/githubfetcher/demo.html?user=octocat
```

The demo has a username field, loading skeletons, error/empty states, image fallbacks and a **Clear cache & refetch** action. It is the shortest way to see what the module returns.

## Use it in your own page

```html
<script type="module">
  import { createGithubFetcher } from './githubfetcher.js';

  const fetcher = createGithubFetcher({ username: 'mohamederg25' });

  try {
    const projects = await fetcher.getProjects();
    console.log(projects);
  } catch (error) {
    console.error(error.code, error.message);
  }
</script>
```

### `createGithubFetcher(options)`

| Option | Default | Purpose |
| --- | --- | --- |
| `username` | required | GitHub user or organisation. Leading `@` is accepted. Invalid names throw a `TypeError` immediately. |
| `cacheKey` | `githubfetcher_<user>_v1` | `localStorage` key for the cached result. |
| `cacheTtlMs` | `600000` (10 min) | Cache lifetime. `0` disables reading and writing the cache. |
| `concurrency` | `5` | Parallel README/tree requests. |
| `marker` | `PORTFOLIO` | README block marker, if you want a different one. |
| `apiRoot` | `https://api.github.com` | API base, useful for GitHub Enterprise. |
| `rawRoot` | `https://raw.githubusercontent.com` | Raw content base. |

Returns:

```js
{
  getProjects({ force, signal }), // Promise<Project[]>
  clearCache(),                   // removes this fetcher's localStorage entry
  config: { username, apiUrl, cacheKey, cacheTtlMs, marker }
}
```

- `force: true` ignores the cache and refetches.
- `signal` is a standard `AbortSignal`, so a new search can cancel the previous one.
- `getProjects()` returns `[]` when no repository has a valid block; it never invents a card.

### `parsePortfolioBlock(readme, marker = 'PORTFOLIO')`

The README parser is exported on its own. It returns the parsed object or `null`:

```js
import { parsePortfolioBlock } from './githubfetcher.js';
const meta = parsePortfolioBlock(readmeText);
```

## README metadata contract

Add this block anywhere in a public repository's `README.md`:

````md

````

| Field | Type | Behaviour |
| --- | --- | --- |
| `title` | string | Falls back to the repository name. |
| `summary` | string | Rendered as plain text. |
| `image` | string | Repository path or absolute `http(s)` URL. Missing files are ignored. |
| `tags` | string[] | Empty values are dropped. |
| `role` | string | Free text. |
| `team` | boolean | Shows a "Team project" row. |
| `demo` | string | Only `http(s)` URLs are kept. |
| `featured` | boolean | Featured projects sort first. |
| `status` | string | Free text, e.g. `Completed`, `In progress`. |

Anything else in the JSON is ignored. Invalid JSON or a missing block means the repository is skipped. No stars, dates, languages, topics or hand-written data are added.

## How the picture is chosen

1. **`assets/` wins.** In order: the metadata `image` path if it lives under `assets/`, the first README image under `assets/`, then the best image anywhere under `assets/` in the repository tree.
2. **Otherwise the repository's own picture.** The metadata path outside `assets/`, the first README image outside `assets/`, then the best image in the tree.
3. **Last resort:** GitHub's generated preview, `https://opengraph.githubassets.com/1/<user>/<repo>`.

Ignored: non-raster files (`.svg` included), build/vendor folders (`node_modules`, `dist`, `build`, `.github`, …), names such as `icon`, `favicon`, `badge`, `avatar`, `placeholder`, files under 2 KB, external badge services (shields.io, readme-stats, …), placeholders and metadata paths that do not exist.

When scoring tree images, the module favours `screenshot`, `preview`, `poster`, `cover`, `hero`, `dashboard`, `showcase`, `demo`, files matching the repository name, larger files and png/webp/avif. It penalises `old`, `copy`, `thumb`, `dark`, `light`, numbered variants and deeply nested paths.

If a resolved picture fails to load in the browser, renderers should fall back to a text-only card. `demo.html` and the portfolio both do this.

## Caching

The parsed list is cached in `localStorage` for 10 minutes, keyed per user. `force: true` or `clearCache()` bypasses it. Editing a README or adding a repository therefore shows up on the next fetch, without redeploying the page.

## Errors

`getProjects()` rejects with an `Error` carrying a `code`:

| Code | Meaning |
| --- | --- |
| `RATE_LIMIT` | 60 requests/hour per IP exhausted; the message includes the reset time. |
| `NETWORK_ERROR` | GitHub could not be reached. |
| `NOT_FOUND` | The username does not exist. |
| `HTTP_ERROR` | Any other non-OK API response (`error.status` holds the status). |
| `BAD_RESPONSE` | The API returned something that is not a JSON array. |

Render a message plus a retry button, as `demo.html` does.

## Notes and limits

- The unauthenticated GitHub API allows **60 requests per hour per IP**. One fetch costs 1 request for the repository list, plus 1 tree request per documented project. README files and images use `raw.githubusercontent.com`, which does not count against that limit.
- The module returns data; it does not render HTML. Escape every field before inserting it into the DOM, and only allow `http(s)` URLs in links. The bundled demo and the portfolio's `plugin/Projects.js` both do this.
- Forks are included and marked with `fork: true`.
- Only the first 100 public repositories (sorted by update time) are read, which is the API's page size.
- This is a read-only, public-data client. Never put a personal access token in browser code.

## Used by the portfolio

The portfolio imports this module through a thin adapter, `../plugin/github.js`, pinned to the `mohamederg25` account and the existing cache key. The Projects section renderer lives in `../plugin/Projects.js`.

## Project metadata

<!-- PORTFOLIO
{
  "title": "GitHub Fetcher",
  "summary": "Dependency-free browser module that reads a GitHub profile's README metadata and returns a sorted, cached project list with resolved preview images.",
  "tags": ["JavaScript", "ES modules", "GitHub API", "localStorage"],
  "role": "Solo project",
  "status": "Completed"
}
-->
