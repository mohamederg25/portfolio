/**
 * Documented projects renderer (vanilla ES module, no build step).
 *
 * Renders into: <div id="github-projects-root" class="projects-list">
 * Status line into: <div id="github-projects-status" role="status">
 * Depends on: ./github.js and the Bench Sheet classes in index.html.
 *
 * Every plate shows only what the repository's README `PORTFOLIO` block
 * declares, plus its GitHub link, fork marker and README-provided picture.
 * No stars, dates, languages, topics, icons or hand-written cards.
 */
import { getPortfolioProjects, githubConfig } from './github.js';

const ROOT_ID = 'github-projects-root';
const STATUS_ID = 'github-projects-status';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeHttpUrl(value) {
  const raw = typeof value === 'string' ? value.trim() : '';
  if (!raw) return '';
  try {
    const url = new URL(raw);
    if (url.protocol === 'http:' || url.protocol === 'https:') return url.href;
  } catch { /* invalid URL */ }
  return '';
}

function pad2(number) {
  return String(number).padStart(2, '0');
}

function projectPlate(project, index, total) {
  const title = String(project.title || project.name || 'Untitled project').trim();
  const repoUrl = safeHttpUrl(project.url);
  const demoUrl = safeHttpUrl(project.demo);
  const imageUrl = safeHttpUrl(project.image);
  const tags = Array.isArray(project.tags) ? project.tags.filter(Boolean) : [];
  const status = String(project.status || '').trim();
  const role = String(project.role || '').trim();

  const metaParts = [`<span class="plate-index">${pad2(index + 1)} / ${pad2(total)}</span>`];
  if (status) metaParts.push(`<span class="plate-status">${escapeHtml(status)}</span>`);
  if (project.fork) metaParts.push('<span class="plate-fork">Fork</span>');

  const specRows = [];
  if (role) {
    specRows.push(`<div><dt>Role</dt><dd>${escapeHtml(role)}</dd></div>`);
  }
  if (project.team) {
    specRows.push('<div><dt>Team</dt><dd>Team project</dd></div>');
  }
  if (tags.length) {
    specRows.push(`<div><dt>Tags</dt><dd>${tags.map(escapeHtml).join(' · ')}</dd></div>`);
  }

  const actions = [];
  if (repoUrl) {
    actions.push(`<a class="text-link" href="${escapeHtml(repoUrl)}" target="_blank" rel="noopener noreferrer">View repository<span class="sr-only"> (opens in a new tab)</span></a>`);
  }
  if (demoUrl) {
    actions.push(`<a class="text-link" href="${escapeHtml(demoUrl)}" target="_blank" rel="noopener noreferrer">Live demo<span class="sr-only"> (opens in a new tab)</span></a>`);
  }

  const summary = String(project.summary || '').trim();
  const media = imageUrl
    ? `<figure class="plate-media"><img class="plate-image" src="${escapeHtml(imageUrl)}" alt="${escapeHtml(title)} project preview" loading="lazy" decoding="async" referrerpolicy="no-referrer" /></figure>`
    : '';

  return `
    <article class="project-plate${imageUrl ? '' : ' project-plate--text'}" data-project="${escapeHtml(project.name || '')}">
      ${media}
      <div class="plate-body">
        <p class="plate-meta">${metaParts.join('')}</p>
        <h3 class="plate-title" translate="no">${escapeHtml(title)}</h3>
        ${summary ? `<p class="plate-summary">${escapeHtml(summary)}</p>` : ''}
        ${specRows.length ? `<dl class="plate-specs">${specRows.join('')}</dl>` : ''}
        ${actions.length ? `<div class="plate-actions">${actions.join('')}</div>` : ''}
      </div>
    </article>`;
}

/** If a README-picked picture cannot load, fall back to the text-only plate. */
function bindImageFallbacks(root) {
  root.querySelectorAll('.plate-image').forEach((img) => {
    const dropMedia = () => {
      const plate = img.closest('.project-plate');
      const media = img.closest('.plate-media');
      if (media) media.remove();
      if (plate) plate.classList.add('project-plate--text');
    };

    img.addEventListener('error', dropMedia, { once: true });
    if (img.complete && img.naturalWidth === 0) dropMedia();
  });
}

function renderLoading(root, statusEl) {
  root.setAttribute('aria-busy', 'true');
  root.innerHTML = Array.from({ length: 3 }, () => `
    <div class="project-skeleton" aria-hidden="true">
      <div class="skeleton-media"></div>
      <div class="skeleton-body">
        <div class="skeleton-line skeleton-line--meta"></div>
        <div class="skeleton-line skeleton-line--title"></div>
        <div class="skeleton-line skeleton-line--wide"></div>
        <div class="skeleton-line skeleton-line--mid"></div>
      </div>
    </div>`).join('');

  if (statusEl) {
    statusEl.innerHTML = '<p>Reading public repositories and README metadata from GitHub.</p>';
  }
}

function renderError(root, statusEl, message) {
  root.setAttribute('aria-busy', 'false');
  root.innerHTML = `
    <div class="project-state" role="alert">
      <p class="project-state-copy"><strong>Couldn't load the projects.</strong> ${escapeHtml(message)}</p>
      <button id="gh-retry-btn" class="btn" type="button">Try again</button>
    </div>`;

  if (statusEl) statusEl.innerHTML = '';

  const retry = root.querySelector('#gh-retry-btn');
  if (retry) {
    retry.addEventListener('click', () => {
      loadAndRender(root, statusEl, { force: true });
    });
  }
}

function renderEmpty(root, statusEl) {
  root.setAttribute('aria-busy', 'false');
  const profileUrl = `https://github.com/${encodeURIComponent(githubConfig.username)}`;
  root.innerHTML = `
    <div class="project-state">
      <p class="project-state-copy"><strong>No documented repositories yet.</strong> A public repository appears here once its README contains a valid <code>&lt;!-- PORTFOLIO { ... } --&gt;</code> metadata block.</p>
      <a class="btn" href="${escapeHtml(profileUrl)}" target="_blank" rel="noopener noreferrer">Open GitHub profile<span class="sr-only"> (opens in a new tab)</span></a>
    </div>`;

  if (statusEl) statusEl.innerHTML = '';
}

function renderProjects(root, statusEl, projects) {
  root.setAttribute('aria-busy', 'false');
  root.innerHTML = projects.map((project, index) => projectPlate(project, index, projects.length)).join('');
  bindImageFallbacks(root);

  if (statusEl) {
    const count = projects.length;
    statusEl.innerHTML = `<p>${count} documented ${count === 1 ? 'project' : 'projects'} pulled from <a href="https://github.com/${escapeHtml(githubConfig.username)}" target="_blank" rel="noopener noreferrer">github.com/${escapeHtml(githubConfig.username)}<span class="sr-only"> (opens in a new tab)</span></a>. Metadata and pictures come from each repository; the list refreshes on page load.</p>`;
  }
}

let activeController = null;

async function loadAndRender(root, statusEl, { force = false } = {}) {
  if (activeController) activeController.abort();
  const controller = new AbortController();
  activeController = controller;

  renderLoading(root, statusEl);

  try {
    const projects = await getPortfolioProjects({ force, signal: controller.signal });
    if (controller.signal.aborted) return;

    if (!Array.isArray(projects) || projects.length === 0) {
      renderEmpty(root, statusEl);
      return;
    }
    renderProjects(root, statusEl, projects);
  } catch (error) {
    if (error && error.name === 'AbortError') return;
    console.error('[portfolio] GitHub projects load failed:', error);
    const message = error && error.message
      ? error.message
      : 'Something went wrong while contacting GitHub. Please try again later.';
    renderError(root, statusEl, message);
  } finally {
    if (activeController === controller) activeController = null;
  }
}

export function initGithubProjects() {
  const root = document.getElementById(ROOT_ID);
  if (!root) return; // Projects section is not on this page.
  const statusEl = document.getElementById(STATUS_ID);
  loadAndRender(root, statusEl);
}

// Auto-init when loaded as a module script.
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initGithubProjects);
} else {
  initGithubProjects();
}
