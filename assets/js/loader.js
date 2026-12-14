// filepath: assets/js/loader.js
/**
 * Path from the current page to the site root, e.g. "../" for pages/projects/x.html.
 * Set with <body data-base="../../">; defaults to "./" for index.html.
 */
function getBasePath() {
  return document.body.dataset.base || './';
}

/**
 * Loads an HTML component into a specified container element
 * @param {string} elementId - The ID of the container element
 * @param {string} componentPath - The path to the component HTML file, relative to the site root
 * @returns {Promise<boolean>} - Returns true if loaded successfully, false otherwise
 */
async function loadComponent(elementId, componentPath) {
  try {
    const container = document.getElementById(elementId);
    if (!container) {
      console.error(`Container element with ID "${elementId}" not found`);
      return false;
    }
    
    const base = getBasePath();
    // no-cache: revalidate with the server so updated components show without a hard refresh
    const res = await fetch(base + componentPath.replace(/^\.\//, ''), { cache: 'no-cache' });
    if (!res.ok) {
      throw new Error(`HTTP error! status: ${res.status}`);
    }
    
    const html = await res.text();
    container.innerHTML = html;

    // Components use root-relative "./" links; point them at the root from pages lower down
    if (base !== './') {
      container.querySelectorAll('[src^="./"], [href^="./"]').forEach(el => {
        const attr = el.hasAttribute('src') ? 'src' : 'href';
        el.setAttribute(attr, base + el.getAttribute(attr).slice(2));
      });
    }
    return true;
  } catch (error) {
    console.error(`Failed to load component from ${componentPath}:`, error);
    return false;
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
 * Main initialization function
 */
document.addEventListener('DOMContentLoaded', async () => {
  try {
    // Detail pages only have a sidebar container, so load just the containers present
    const present = name => document.getElementById(`${name}-container`);

    // Load sidebar and navbar first
    await Promise.all(['sidebar', 'navbar']
      .filter(present)
      .map(name => loadComponent(`${name}-container`, `./components/${name}.html`)));

    // Initialize sidebar functionality after loading
    initializeSidebar();

    // Load other components in parallel for better performance
    const sections = ['about', 'resume', 'project', 'content', 'blog', 'contact'];
    await Promise.all(sections
      .filter(present)
      .map(name => loadComponent(`${name}-container`, `./components/${name}.html`)));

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
  } catch (error) {
    console.error('Error during page initialization:', error);
  }
});