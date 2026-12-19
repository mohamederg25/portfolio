/**
 * Portfolio adapter around ../githubfetcher/githubfetcher.js.
 *
 * The reusable fetcher lives in the `githubfetcher/` folder. This file only
 * pins it to the portfolio owner and the cache key the site has always used,
 * with caching disabled so every page load fetches fresh data,
 * so `plugin/Projects.js` keeps its `getPortfolioProjects` / `githubConfig`
 * imports unchanged.
 */
import { createGithubFetcher } from '../githubfetcher/githubfetcher.js';

const fetcher = createGithubFetcher({
  username: 'mohamederg25',
  cacheKey: 'portfolio_projects_mohamederg25_v4',
  // Always fetch fresh data on page load so new or edited repos show up.
  cacheTtlMs: 0,
});

export const getPortfolioProjects = fetcher.getProjects;
export const githubConfig = fetcher.config;
