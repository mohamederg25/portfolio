/**
 * GitHub portfolio service (browser-only, no backend).
 *
 * Contract:
 * - Reads every public repository owned by GITHUB_USERNAME (forks included).
 * - Keeps only repositories whose README contains a valid
 *   `<!-- PORTFOLIO { ... } -->` JSON metadata block.
 * - Returns only the fields declared in that README block, plus the repository
 *   link and fork flag. No stars, topics, language, dates or hand-written data.
 * - Resolves project pictures from the repository, in this order:
 *     1. an image inside an `assets/` folder (metadata path, README reference,
 *        then best image found in the repository tree),
 *     2. otherwise the repository's own README image or best repository image,
 *     3. otherwise GitHub's generated repository preview image.
 * - Caches the parsed, sorted projects in localStorage for 10 minutes.
 */

const GITHUB_USERNAME = 'mohamederg25';
const API_ROOT = 'https://api.github.com';
const API_URL = `${API_ROOT}/users/${GITHUB_USERNAME}/repos?per_page=100&sort=updated`;
const RAW_ROOT = 'https://raw.githubusercontent.com';
const CACHE_KEY = `portfolio_projects_${GITHUB_USERNAME}_v4`;
const CACHE_TTL_MS = 10 * 60 * 1000;
const FETCH_CONCURRENCY = 5;
const PORTFOLIO_BLOCK_RE = /<!--\s*PORTFOLIO\b([\s\S]*?)-->/i;
const RASTER_EXT_RE = /\.(png|jpe?g|webp|gif|avif)$/i;
const PLACEHOLDER_IMAGE_RE = /(?:ADD_YOUR|YOUR_PROJECT|PLACEHOLDER|example\.com|via\.placeholder)/i;
const README_IMAGE_RE = /!\[[^\]]*\]\(\s*(?:<([^>]+)>|([^)\s]+))(?:\s+["'][^)]*["'])?\s*\)|<img\b[^>]*?\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s>]+))[^>]*>/gi;

const BAD_TREE_DIRS = new Set([
  'node_modules', '.git', '.github', 'vendor', 'target', 'dist', 'build', '.next', '.nuxt',
  '.venv', 'venv', '__pycache__', 'coverage', '.pio', '.idea', '.vscode', 'bin', 'obj',
  'out', 'site-packages', '.cache', '.parcel-cache', '.turbo', '.output',
]);
const BAD_IMAGE_NAME_RE = /(icon|favicon|badge|shield|sprite|avatar|placeholder|spinner|loader|blank|pixel|tracking|1x1)/i;
const BAD_REMOTE_IMAGE_RE = /(img\.shields\.io|shields\.io|badgen\.net|visitor-badge|komarev|github-readme-stats|github-readme-streak-stats|readme-typing-svg|profile-trophy|capsule-render|repobeats|codecov\.io|travis-ci|circleci|\/actions\/workflows\/.*\/badge)/i;
const PREFERRED_IMAGE_DIRS = new Set([
  'docs', 'doc', 'screenshots', 'screenshot', 'assets', 'media', 'images', 'img',
  'public', 'static', 'preview',
]);
const STRONG_IMAGE_DIRS = new Set(['docs', 'doc', 'screenshots', 'screenshot', 'preview']);

/* -------------------------------------------------------------------------- */
/* Cache                                                                      */
/* -------------------------------------------------------------------------- */

function readCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    if (Date.now() - parsed.timestamp > CACHE_TTL_MS) return null;
    if (!Array.isArray(parsed.data)) return null;
    return parsed.data;
  } catch {
    return null;
  }
}

function writeCache(data) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ timestamp: Date.now(), data }));
  } catch {
    // Storage may be unavailable or full; fail silently.
  }
}

/* -------------------------------------------------------------------------- */
/* Fetch helpers                                                              */
/* -------------------------------------------------------------------------- */

function makeError(message, code) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function rateLimitError(response) {
  const reset = response.headers.get('X-RateLimit-Reset');
  const resetDate = reset ? new Date(Number(reset) * 1000) : null;
  const when = resetDate && !Number.isNaN(resetDate.getTime())
    ? ` Try again after ${resetDate.toLocaleTimeString()}.`
    : ' Try again in a few minutes.';
  return makeError(`GitHub API rate limit reached.${when}`, 'RATE_LIMIT');
}

async function fetchApi(url, { signal, accept = 'application/vnd.github+json' } = {}) {
  const response = await fetch(url, {
    method: 'GET',
    signal,
    headers: {
      Accept: accept,
      'X-GitHub-Api-Version': '2022-11-28',
    },
  });

  if (!response.ok) {
    const remaining = response.headers.get('X-RateLimit-Remaining');
    if ((response.status === 403 || response.status === 429) && remaining === '0') {
      throw rateLimitError(response);
    }
    const error = makeError(`GitHub API request failed (${response.status}).`, 'HTTP_ERROR');
    error.status = response.status;
    throw error;
  }

  return response;
}

async function mapWithConcurrency(items, limit, worker) {
  const results = new Array(items.length);
  let nextIndex = 0;

  async function run() {
    while (nextIndex < items.length) {
      const index = nextIndex;
      nextIndex += 1;
      results[index] = await worker(items[index], index);
    }
  }

  const runners = Array.from({ length: Math.min(limit, items.length) }, run);
  await Promise.all(runners);
  return results;
}

function normalizeRepo(raw) {
  const name = typeof raw?.name === 'string' ? raw.name.trim() : '';
  return {
    id: typeof raw?.id === 'number' ? raw.id : name,
    name,
    url: typeof raw?.html_url === 'string'
      ? raw.html_url
      : `https://github.com/${GITHUB_USERNAME}/${encodeURIComponent(name)}`,
    defaultBranch: typeof raw?.default_branch === 'string' && raw.default_branch ? raw.default_branch : 'main',
    fork: Boolean(raw?.fork),
    updatedAt: typeof raw?.updated_at === 'string' ? raw.updated_at : '',
  };
}

/* -------------------------------------------------------------------------- */
/* README + metadata                                                          */
/* -------------------------------------------------------------------------- */

async function fetchReadme(repo, signal) {
  const rawUrl = `${RAW_ROOT}/${GITHUB_USERNAME}/${encodeURIComponent(repo.name)}/${encodeURIComponent(repo.defaultBranch)}/README.md`;

  try {
    const response = await fetch(rawUrl, { method: 'GET', signal, headers: { Accept: 'text/plain, */*' } });
    if (response.ok) return await response.text();
  } catch (error) {
    if (error && error.name === 'AbortError') throw error;
  }

  try {
    const response = await fetch(
      `${API_ROOT}/repos/${GITHUB_USERNAME}/${encodeURIComponent(repo.name)}/readme`,
      {
        method: 'GET',
        signal,
        headers: {
          Accept: 'application/vnd.github.raw+json',
          'X-GitHub-Api-Version': '2022-11-28',
        },
      }
    );
    if (response.ok) return await response.text();
  } catch (error) {
    if (error && error.name === 'AbortError') throw error;
  }

  return '';
}

function extractPortfolioMeta(readme) {
  if (!readme) return null;
  const match = String(readme).match(PORTFOLIO_BLOCK_RE);
  if (!match) return null;

  let raw = match[1].trim();
  raw = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();

  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function cleanText(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeMeta(meta, repo) {
  const demo = cleanText(meta.demo);
  return {
    title: cleanText(meta.title) || repo.name,
    summary: cleanText(meta.summary),
    image: cleanText(meta.image),
    tags: Array.isArray(meta.tags) ? meta.tags.map(cleanText).filter(Boolean) : [],
    role: cleanText(meta.role),
    team: meta.team === true,
    demo: /^https?:\/\//i.test(demo) ? demo : '',
    featured: meta.featured === true,
    status: cleanText(meta.status),
  };
}

/* -------------------------------------------------------------------------- */
/* Repository trees + image resolution                                        */
/* -------------------------------------------------------------------------- */

async function fetchRepoTree(repo, signal) {
  try {
    const url = `${API_ROOT}/repos/${GITHUB_USERNAME}/${encodeURIComponent(repo.name)}/git/trees/${encodeURIComponent(repo.defaultBranch)}?recursive=1`;
    const response = await fetchApi(url, { signal });
    const json = await response.json();
    if (!json || !Array.isArray(json.tree)) return [];

    return json.tree
      .filter((entry) => entry && entry.type === 'blob' && typeof entry.path === 'string')
      .map((entry) => ({
        path: entry.path,
        size: Number.isFinite(entry.size) ? entry.size : 0,
      }));
  } catch (error) {
    if (error && error.name === 'AbortError') throw error;
    return [];
  }
}

function safeHttpUrl(value) {
  const raw = cleanText(value);
  if (!raw) return '';
  try {
    const url = new URL(raw);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return '';
    return url.href;
  } catch {
    return '';
  }
}

function isPlaceholderImage(value) {
  const raw = cleanText(value);
  return !raw || PLACEHOLDER_IMAGE_RE.test(raw);
}

function isRasterPath(path) {
  return RASTER_EXT_RE.test(String(path || ''));
}

function normalizeRepoPath(rawPath) {
  let value = cleanText(rawPath);
  if (!value) return '';
  if (/^<.*>$/.test(value)) value = value.slice(1, -1).trim();
  value = value.split('#')[0].split('?')[0];

  try { value = decodeURIComponent(value); } catch { /* keep as-is */ }

  value = value.replace(/\\/g, '/').replace(/^\.?\//, '').replace(/^\/+/, '');

  const parts = [];
  for (const part of value.split('/')) {
    if (!part || part === '.') continue;
    if (part === '..') { parts.pop(); continue; }
    parts.push(part);
  }
  return parts.join('/');
}

function rawUrlFor(repo, repoPath) {
  const encodedPath = String(repoPath)
    .split('/')
    .filter(Boolean)
    .map(encodeURIComponent)
    .join('/');
  return `${RAW_ROOT}/${GITHUB_USERNAME}/${encodeURIComponent(repo.name)}/${encodeURIComponent(repo.defaultBranch)}/${encodedPath}`;
}

function dirSegmentsOf(path) {
  const parts = String(path || '').split('/');
  return parts.slice(0, -1).map((part) => part.toLowerCase());
}

function hasAssetsDir(path) {
  return dirSegmentsOf(path).includes('assets');
}

function hasBadTreeDir(path) {
  return dirSegmentsOf(path).some((dir) => dir.startsWith('.') || BAD_TREE_DIRS.has(dir));
}

function baseNameOf(path) {
  return String(path || '').split('/').pop() || '';
}

function scoreTreeImage(entry, repoName) {
  const lower = String(entry.path || '').toLowerCase();
  const parts = lower.split('/');
  const dirs = parts.slice(0, -1);
  const filename = parts[parts.length - 1] || '';
  const base = filename.replace(RASTER_EXT_RE, '');
  const repoKey = repoName.toLowerCase().replace(/[^a-z0-9]/g, '');
  const baseKey = base.replace(/[^a-z0-9]/g, '');

  let score = 0;
  if (dirs.some((dir) => PREFERRED_IMAGE_DIRS.has(dir))) score += 24;
  if (dirs.some((dir) => STRONG_IMAGE_DIRS.has(dir))) score += 16;
  if (/(screenshot|screen-shot|preview|poster|cover|hero|banner|dashboard|showcase|demo)/.test(base)) score += 40;
  if (/(logo|brand)/.test(base)) score += 12;
  if (base.includes(repoName.toLowerCase())) score += 24;
  else if (repoKey && baseKey.includes(repoKey)) score += 20;
  if (entry.size > 0) score += Math.min(25, Math.round(Math.log2(entry.size / 1024) * 5));
  if (/\.(png|webp|avif)$/.test(filename)) score += 6;
  if (/\.(jpe?g)$/.test(filename)) score += 3;
  if (/(^|[-_.])(old|copy|small|thumb|thumbnail|mobile|dark|light)([-_.]|$)/.test(base)) score -= 6;
  if (/\d$/.test(base)) score -= 4;
  score -= Math.max(0, parts.length - 3) * 3;
  return score;
}

function bestTreeImageForRepo(tree, repo, { assetsOnly = false } = {}) {
  let best = null;

  for (const entry of tree) {
    if (!entry || !entry.path) continue;
    if (!isRasterPath(entry.path)) continue;
    if (hasBadTreeDir(entry.path)) continue;
    if (assetsOnly && !hasAssetsDir(entry.path)) continue;
    if (BAD_IMAGE_NAME_RE.test(baseNameOf(entry.path))) continue;
    if (entry.size > 0 && entry.size < 2048) continue;

    const score = scoreTreeImage(entry, repo.name);
    if (!best || score > best.score) best = { path: entry.path, score };
  }

  return best ? rawUrlFor(repo, best.path) : '';
}

function extractReadmeImageRefs(readme) {
  const refs = [];
  if (!readme) return refs;
  const text = String(readme);
  let match;
  README_IMAGE_RE.lastIndex = 0;

  while ((match = README_IMAGE_RE.exec(text))) {
    const raw = match[1] || match[2] || match[3] || match[4] || match[5] || '';
    if (raw) refs.push(raw);
  }
  return refs;
}

function resolveReadmeRef(rawRef, repo, treeSet) {
  let value = cleanText(rawRef);
  if (!value || isPlaceholderImage(value)) return '';
  if (/^(?:data|blob|javascript|mailto|tel):/i.test(value)) return '';

  if (value.startsWith('//')) value = 'https:' + value;

  if (/^https?:\/\//i.test(value)) {
    if (BAD_REMOTE_IMAGE_RE.test(value)) return '';
    let url;
    try { url = new URL(value); } catch { return ''; }
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return '';

    const host = url.hostname.toLowerCase();
    const pathname = url.pathname.toLowerCase();
    if (pathname.endsWith('.svg')) return '';

    if (host === 'github.com') {
      return /\/user-attachments\/assets\//.test(pathname) ? url.href : '';
    }
    if (host === 'raw.githubusercontent.com' || host === 'user-images.githubusercontent.com') {
      return RASTER_EXT_RE.test(pathname) ? url.href : '';
    }
    if (host.endsWith('.githubusercontent.com')) {
      return RASTER_EXT_RE.test(pathname) ? url.href : '';
    }
    return '';
  }

  const repoPath = normalizeRepoPath(value);
  if (!repoPath || !isRasterPath(repoPath)) return '';
  if (!treeSet.has(repoPath)) return '';

  return rawUrlFor(repo, repoPath);
}

function resolveMetaImage(raw, repo, treeSet) {
  const value = cleanText(raw);
  if (!value || isPlaceholderImage(value)) return { url: '', repoPath: '' };
  if (/^(?:data|blob|javascript|mailto|tel):/i.test(value)) return { url: '', repoPath: '' };

  if (value.startsWith('//')) {
    return { url: safeHttpUrl('https:' + value), repoPath: '' };
  }
  if (/^https?:\/\//i.test(value)) {
    return { url: safeHttpUrl(value), repoPath: '' };
  }

  const repoPath = normalizeRepoPath(value);
  if (!repoPath || !isRasterPath(repoPath)) return { url: '', repoPath: '' };
  if (!treeSet.has(repoPath)) return { url: '', repoPath: '' };

  return { url: rawUrlFor(repo, repoPath), repoPath };
}

function repoPreviewImage(repo) {
  return `https://opengraph.githubassets.com/1/${GITHUB_USERNAME}/${encodeURIComponent(repo.name)}`;
}

function resolveProjectImage(repo, meta, readme, tree) {
  const treeSet = new Set(tree.map((entry) => entry.path));
  const metaImage = resolveMetaImage(meta.image, repo, treeSet);

  const readmeAssets = [];
  const readmeOthers = [];
  for (const raw of extractReadmeImageRefs(readme)) {
    const resolved = resolveReadmeRef(raw, repo, treeSet);
    if (!resolved) continue;

    const isAbsolute = /^(?:https?:)?\/\//i.test(cleanText(raw));
    const repoPath = isAbsolute ? '' : normalizeRepoPath(raw);
    if (repoPath && hasAssetsDir(repoPath)) readmeAssets.push({ url: resolved, repoPath });
    else readmeOthers.push({ url: resolved, repoPath });
  }

  // 1. Prefer an image from a repository folder named `assets`.
  if (metaImage.url && metaImage.repoPath && hasAssetsDir(metaImage.repoPath)) return metaImage.url;
  if (readmeAssets.length) return readmeAssets[0].url;
  const bestAsset = bestTreeImageForRepo(tree, repo, { assetsOnly: true });
  if (bestAsset) return bestAsset;

  // 2. No assets image: use the repository's own picture (README/metadata or tree).
  if (metaImage.url) return metaImage.url;
  if (readmeOthers.length) return readmeOthers[0].url;
  const bestRepoImage = bestTreeImageForRepo(tree, repo);
  if (bestRepoImage) return bestRepoImage;

  // 3. Last resort: GitHub's generated preview picture for the repository.
  return repoPreviewImage(repo);
}

/* -------------------------------------------------------------------------- */
/* Public API                                                                 */
/* -------------------------------------------------------------------------- */

/**
 * Fetch documented portfolio projects from GitHub.
 * @param {{ force?: boolean, signal?: AbortSignal }} options
 * @returns {Promise<Array<object>>}
 */
export async function getPortfolioProjects(options = {}) {
  const { force = false, signal } = options;

  if (!force) {
    const cached = readCache();
    if (cached) return cached;
  }

  let response;
  try {
    response = await fetch(API_URL, {
      method: 'GET',
      signal,
      headers: {
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
      },
    });
  } catch (error) {
    if (error && error.name === 'AbortError') throw error;
    throw makeError('Could not reach GitHub. Check your connection and try again.', 'NETWORK_ERROR');
  }

  if (!response.ok) {
    const remaining = response.headers.get('X-RateLimit-Remaining');
    if ((response.status === 403 || response.status === 429) && remaining === '0') {
      throw rateLimitError(response);
    }
    if (response.status === 404) {
      throw makeError(`GitHub user "${GITHUB_USERNAME}" was not found.`, 'NOT_FOUND');
    }
    throw makeError(`GitHub API request failed (${response.status}).`, 'HTTP_ERROR');
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw makeError('Unexpected GitHub API response.', 'BAD_RESPONSE');
  }
  if (!Array.isArray(data)) {
    throw makeError('Unexpected GitHub API response.', 'BAD_RESPONSE');
  }

  const repos = data.map(normalizeRepo).filter((repo) => repo.name);

  // Every public repo gets its README checked, forks included.
  const readmes = await mapWithConcurrency(repos, FETCH_CONCURRENCY, (repo) => fetchReadme(repo, signal));

  const documented = [];
  repos.forEach((repo, index) => {
    const meta = extractPortfolioMeta(readmes[index]);
    if (!meta) return;
    documented.push({
      repo,
      meta: normalizeMeta(meta, repo),
      readme: readmes[index] || '',
    });
  });

  // Repository trees are only needed for documented projects (image resolution).
  const trees = await mapWithConcurrency(documented, FETCH_CONCURRENCY, (item) => fetchRepoTree(item.repo, signal));

  const projects = documented.map((item, index) => {
    const { repo, meta, readme } = item;
    return {
      id: repo.id,
      name: repo.name,
      url: repo.url,
      fork: repo.fork,
      title: meta.title,
      summary: meta.summary,
      image: resolveProjectImage(repo, meta, readme, trees[index] || []),
      tags: meta.tags,
      role: meta.role,
      team: meta.team,
      demo: meta.demo,
      featured: meta.featured,
      status: meta.status,
      updatedAt: repo.updatedAt,
    };
  });

  projects.sort((a, b) => {
    const featuredDelta = Number(b.featured) - Number(a.featured);
    if (featuredDelta !== 0) return featuredDelta;
    const timeA = a.updatedAt ? Date.parse(a.updatedAt) : 0;
    const timeB = b.updatedAt ? Date.parse(b.updatedAt) : 0;
    const safeA = Number.isNaN(timeA) ? 0 : timeA;
    const safeB = Number.isNaN(timeB) ? 0 : timeB;
    if (safeB !== safeA) return safeB - safeA;
    return String(a.title).localeCompare(String(b.title));
  });

  writeCache(projects);
  return projects;
}

export const githubConfig = {
  username: GITHUB_USERNAME,
  apiUrl: API_URL,
  cacheKey: CACHE_KEY,
  cacheTtlMs: CACHE_TTL_MS,
};
