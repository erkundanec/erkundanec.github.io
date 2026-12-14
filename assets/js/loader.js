// filepath: assets/js/loader.js

/**
 * Theme: the visitor's saved choice, else the device setting. Runs as soon as this
 * script loads in <head>, so the page never draws in the wrong theme first.
 */
const THEME_KEY = 'theme';

function getSavedTheme() {
  try {
    return localStorage.getItem(THEME_KEY);
  } catch (error) {
    return null;
  }
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
}

applyTheme(getSavedTheme() ||
  (window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'));

/**
 * Changes theme with the whole page in step: element transitions (such as the sidebar's
 * 0.5 s one, meant for opening on phones) are paused, and where supported the page
 * crossfades as one image.
 */
function switchTheme(theme) {
  const root = document.documentElement;
  const done = () => requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('theme-switching')));
  root.classList.add('theme-switching');

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (document.startViewTransition && !reduceMotion) {
    document.startViewTransition(() => applyTheme(theme)).finished.finally(done);
  } else {
    applyTheme(theme);
    done();
  }
}

function otherTheme() {
  return document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
}

/**
 * The button shows the theme it switches to: a sun in dark mode, a moon in light mode
 */
function updateThemeToggle() {
  const button = document.querySelector('[data-theme-toggle]');
  if (!button) return;
  const label = `Switch to ${otherTheme()} theme`;
  button.setAttribute('aria-label', label);
  button.title = label;
  button.querySelector('ion-icon')?.setAttribute('name', otherTheme() === 'light' ? 'sunny-outline' : 'moon-outline');
}

/**
 * Wires up the sidebar's theme button; the choice is remembered across pages and visits
 */
function initializeThemeToggle() {
  const button = document.querySelector('[data-theme-toggle]');
  if (!button) return;

  button.addEventListener('click', () => {
    const next = otherTheme();
    switchTheme(next);
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (error) {
      // storage blocked: the choice lasts for this page only
    }
    updateThemeToggle();
  });
  updateThemeToggle();
}

// follow the device setting until the visitor picks a theme
window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', event => {
  if (getSavedTheme()) return;
  applyTheme(event.matches ? 'light' : 'dark');
  updateThemeToggle();
});

/**
 * Path from the current page to the site root, e.g. "../" for pages/projects/x.html.
 * Set with <body data-base="../../">; defaults to "./" for index.html.
 */
function getBasePath() {
  return document.body.dataset.base || './';
}

/**
 * Components are kept in localStorage after the first visit, so later pages can show them
 * in their first frame instead of blinking while they are fetched. The server copy is still
 * fetched every time and replaces the stored one when it has changed.
 */
const COMPONENT_CACHE_PREFIX = 'component:';

function readCachedComponent(name) {
  try {
    return localStorage.getItem(COMPONENT_CACHE_PREFIX + name);
  } catch (error) {
    return null;
  }
}

function writeCachedComponent(name, html) {
  try {
    localStorage.setItem(COMPONENT_CACHE_PREFIX + name, html);
  } catch (error) {
    // storage full or blocked: the page still works, it just fetches each time
  }
}

/**
 * Fetches components/<name>.html from the server
 * @param {string} name - Component name, e.g. "sidebar"
 * @returns {Promise<string|null>} - The HTML, or null if it could not be loaded
 */
async function fetchComponent(name) {
  try {
    // no-cache: revalidate with the server so updated components show without a hard refresh
    const res = await fetch(`${getBasePath()}components/${name}.html`, { cache: 'no-cache' });
    if (!res.ok) {
      throw new Error(`HTTP error! status: ${res.status}`);
    }
    return await res.text();
  } catch (error) {
    console.error(`Failed to load component "${name}":`, error);
    return null;
  }
}

/**
 * Puts component HTML into its <name>-container element
 */
function insertComponent(name, html) {
  const container = document.getElementById(`${name}-container`);
  container.innerHTML = html;

  // Components use root-relative "./" links; point them at the root from pages lower down
  const base = getBasePath();
  if (base !== './') {
    container.querySelectorAll('[src^="./"], [href^="./"]').forEach(el => {
      const attr = el.hasAttribute('src') ? 'src' : 'href';
      el.setAttribute(attr, base + el.getAttribute(attr).slice(2));
    });
  }
}

/**
 * Initializes the sidebar toggle functionality
 */
function initializeSidebar() {
  const sidebar = document.querySelector("[data-sidebar]");
  const sidebarBtn = document.querySelector("[data-sidebar-btn]");

  if (sidebar && sidebarBtn) {
    sidebarBtn.addEventListener("click", () => {
      sidebar.classList.toggle('active');
    });
  } else {
    console.warn('Sidebar elements not found');
  }
}

/**
 * Shows the page whose data-page matches the given name and marks its nav link active.
 * Nav buttons are matched by their text, so their order need not follow the containers.
 */
function showPage(name) {
  const pages = document.querySelectorAll("[data-page]");
  const navigationLinks = document.querySelectorAll("[data-nav-link]");
  let found = false;

  pages.forEach(page => {
    const isTarget = page.dataset.page === name;
    page.classList.toggle("active", isTarget);
    found = found || isTarget;
  });
  navigationLinks.forEach(link => {
    link.classList.toggle("active", link.textContent.trim().toLowerCase() === name);
  });
  return found;
}

/**
 * Initializes navigation link functionality
 */
function initializeNavigation() {
  const navigationLinks = document.querySelectorAll("[data-nav-link]");

  if (navigationLinks.length === 0) {
    console.warn('Navigation elements not found');
    return;
  }

  navigationLinks.forEach(link => {
    link.addEventListener("click", function () {
      const name = this.textContent.trim().toLowerCase();
      if (showPage(name)) {
        history.replaceState(null, '', '#' + name);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  });
}

/**
 * Navigation on detail pages, which have the menu but not the sections
 */
function initializeDetailNavigation() {
  const current = document.body.dataset.section;

  document.querySelectorAll("[data-nav-link]").forEach(link => {
    const name = link.textContent.trim().toLowerCase();
    link.classList.toggle("active", name === current);
    link.addEventListener("click", () => {
      location.href = `${getBasePath()}index.html#${name}`;
    });
  });
}

/**
 * Wires up the components once they are in the DOM. Runs again if fresher
 * components replace the stored ones, so it only touches the new elements.
 */
function initializePage(present) {
  initializeSidebar();
  initializeThemeToggle();

  if (present('navbar') && present('about')) {
    // Home page: initialize navigation after all components are loaded
    initializeNavigation();

    // Show the section named in the URL hash (e.g. index.html#project), else About
    const requested = decodeURIComponent(location.hash.slice(1)).toLowerCase();
    if (!requested || !showPage(requested)) showPage('about');
  } else if (present('navbar')) {
    // Detail page: the menu opens that section of the home page,
    // and the section this page belongs to (<body data-section="project">) is highlighted
    initializeDetailNavigation();
  }

  // Filters and contact form (script.js)
  if (typeof initializeInteractions === 'function') initializeInteractions();

  // --- CERTIFICATE SORTING ---
  const certList = document.querySelector('.cert-list');
  if (certList) {
    const certItems = Array.from(certList.children);
    certItems.sort((a, b) => {
      const dateA = new Date(a.querySelector('.cert-date')?.getAttribute('datetime') || 0);
      const dateB = new Date(b.querySelector('.cert-date')?.getAttribute('datetime') || 0);
      return dateB - dateA;
    });
    certItems.forEach(item => certList.appendChild(item));
  }
}

/**
 * Main initialization function
 */
document.addEventListener('DOMContentLoaded', async () => {
  try {
    // Detail pages only have sidebar and navbar containers, so load just the containers present
    const present = name => document.getElementById(`${name}-container`);
    const names = ['sidebar', 'navbar', 'about', 'resume', 'project', 'content', 'blog', 'contact']
      .filter(present);

    // 1. Show the stored copies straight away, if every component has one
    const stored = names.map(readCachedComponent);
    const shownFromStore = stored.every(html => html !== null);
    if (shownFromStore) {
      names.forEach((name, i) => insertComponent(name, stored[i]));
      initializePage(present);
    }

    // 2. Fetch the server copies; store them, and show them if anything changed
    const fresh = await Promise.all(names.map(fetchComponent));
    fresh.forEach((html, i) => { if (html !== null) writeCachedComponent(names[i], html); });

    const changed = fresh.some((html, i) => html !== null && html !== stored[i]);
    if (!shownFromStore || changed) {
      names.forEach((name, i) => insertComponent(name, fresh[i] ?? stored[i] ?? ''));
      initializePage(present);
    }
  } catch (error) {
    console.error('Error during page initialization:', error);
  }
});
