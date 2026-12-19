# Mohamed Erguez — Portfolio

Personal portfolio site for Mohamed Erguez: Embedded Systems & IoT (core), Software Engineering & Infrastructure (bridge), and Applied AI & Data (learning extension).

## Run locally

The site is plain static HTML, CSS and ES modules — no build step.

```powershell
cd portfolio
python -m http.server 5500
# open http://127.0.0.1:5500/
```

## Structure

| Path | Purpose |
| --- | --- |
| `index.html` | Page markup and inline Bench Sheet stylesheet (light/dark tokens). |
| `portfolio.js` | Theme toggle + persistence, mobile menu, Focus reveal, active nav. |
| `githubfetcher/` | Reusable GitHub project fetcher module, standalone demo page and its README (metadata contract + usage). |
| `plugin/github.js` | Thin adapter: pins `githubfetcher/githubfetcher.js` to `mohamederg25` and the existing cache key. |
| `plugin/Projects.js` | Renders project cards, skeletons, error and empty states. |
| `plugin/README.md` | Plugin wiring, `PORTFOLIO` metadata contract, picture precedence, cache notes. |
| `badges/` | Earned badge emblem and badge notes (IBM SkillsBuild — Getting Started with Generative AI). |
| `assets/` | Local image assets. |
| `PROFILE_README.md` | Profile text for the special GitHub profile repo `mohamederg25/mohamederg25`. |
| `netlify.toml` | Netlify publish root (`.`) and basic headers. |
| `DESIGN.md` | Design contract for the Bench Sheet direction. |

## Projects

The Projects section reads `<!-- PORTFOLIO { ... } -->` metadata blocks from each public repository README on GitHub. To add or edit a project, update its README; no site redeploy is needed. See `plugin/README.md`.

## Deploy

Netlify: import this repository, leave the build command empty and set the publish directory to `.` (or drag the folder into Netlify Drop).

## GitHub profile README

`PROFILE_README.md` is not linked from the site. To show it on your GitHub profile, create a public repository named `mohamederg25` and copy this file there as `README.md`.
