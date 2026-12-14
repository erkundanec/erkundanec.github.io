# GitHub Copilot Instructions for Portfolio Website

## Architecture Overview

This is a **component-based single-page portfolio website** using vanilla JavaScript with dynamic content loading. The architecture splits a monolithic HTML file into modular components for better maintainability.

### Core Architecture Pattern

- **Main Entry**: [index.html](../index.html) serves as a minimal shell with empty container divs
- **Component Loading**: [assets/js/loader.js](../assets/js/loader.js) dynamically fetches and injects HTML components at runtime
- **Event Management**: [assets/js/script.js](../assets/js/script.js) defines `initializeInteractions()` (category filters, contact form validation); loader.js calls it after the components are in the DOM. Sidebar toggle and page navigation live in loader.js.

### Component System

All UI components live in `/components/` and are loaded via `fetch()`:

```javascript
// Pattern: loader.js dynamically injects components
await loadComponent("about-container", "./components/about.html");
await loadComponent("resume-container", "./components/resume.html");
```

**Available Components** (each is a self-contained `<article>` with `data-page` attribute):

- `sidebar.html` - Profile info, social links, contact details
- `navbar.html` - Main navigation buttons
- `about.html`, `resume.html`, `project.html`, `content.html`, `blog.html` (the "Writing" section, `data-page="writing"`), `contact.html` - Content sections

**Navigation Pattern**: Button text in `navbar.html`, lowercased, must match the `data-page` value of its component. Buttons are matched by text, not by position. `index.html#resume` (any section name) opens that section directly. See `showPage()` in [loader.js](../assets/js/loader.js).

## Critical Data Attributes

This codebase relies heavily on **data attributes** for JavaScript behavior binding. Never remove or modify these without understanding their purpose:

| Attribute                                         | Purpose                                        | Location                 |
| ------------------------------------------------- | ---------------------------------------------- | ------------------------ |
| `data-page="section-name"`                        | Identifies content sections for navigation     | All component articles   |
| `data-nav-link`                                   | Navigation buttons that trigger page switching | navbar.html              |
| `data-sidebar` / `data-sidebar-btn`               | Mobile sidebar toggle functionality            | sidebar.html, index.html |
| `data-filter-item` / `data-filter-btn`            | Filtering by category, per section             | project.html, content.html |
| `data-base="../"`                                 | Path from a page to the site root              | `<body>` of pages in subfolders |
| `data-form` / `data-form-input` / `data-form-btn` | Contact form validation                        | contact.html             |

## Key Workflows

### Adding a New Section

1. Create new component in `/components/new-section.html` with structure:

   ```html
   <article class="new-section" data-page="new-section">
     <header><h2 class="h2 article-title">Title</h2></header>
     <!-- content -->
   </article>
   ```

2. Add container div in [index.html](../index.html):

   ```html
   <div id="new-section-container"></div>
   ```

3. Add the section name to the `sections` list in [loader.js](../assets/js/loader.js); it loads `components/<name>.html` into `<name>-container`.

4. Add navigation button to [components/navbar.html](../components/navbar.html):

   ```html
   <li class="navbar-item">
     <button class="navbar-link" data-nav-link>New Section</button>
   </li>
   ```

5. The button text ("New Section") **must match** the `data-page` value when lowercased for navigation to work.

### Debugging Navigation Issues

If clicking a nav button doesn't show the section:

1. Check button text in `navbar.html` matches `data-page` in the component (case-insensitive)
2. Verify the component was loaded in `loader.js`
3. Check browser console for fetch errors (404s indicate wrong path)
4. Ensure the component's `<article>` has a `data-page` attribute. Do not give it an `id` equal to a section name: `index.html#project` would then also make the browser jump to that element and scroll the page

### Testing Locally

Simply open [index.html](../index.html) in a browser with a local server (components load via fetch, which requires HTTP protocol):

```powershell
# Option 1: Python
python -m http.server 8000

# Option 2: Node.js (if http-server installed)
npx http-server -p 8000
```

Navigate to `http://localhost:8000`

## Project Conventions

### File Naming

- Components: kebab-case HTML files in `/components/`
- Assets: organized in `/assets/{css,js,images}/`
- Detail pages: case studies in `pages/projects/`, plus older detail and teaching pages in the root (e.g. `machine-learning.html`) and `pages/visualTrading.html`. They load the same sidebar and menu (`#sidebar-container`, `#navbar-container`) from the components. `<body data-section="project">` (or `content`) sets which menu item is highlighted, and menu clicks open that section of index.html. Case studies carry their own Open Graph tags and a `<slug>-og.png` preview image (LinkedIn does not accept SVG). Pages in subfolders set `<body data-base="../">` (or `../../`) so loader.js can find components and fix the components' `./` links.

### CSS Architecture

- Single stylesheet: [assets/css/style.css](../assets/css/style.css) 
- Uses CSS custom properties (`:root` variables) for theming
- Mobile-first responsive design with breakpoints

### JavaScript Patterns

- No frameworks - vanilla ES6+ JavaScript
- Event delegation via data attributes
- Async component loading with `async/await`
- State management through CSS classes (`.active` toggles visibility)

## Common Modifications

### Updating Profile Information

Edit [components/sidebar.html](../components/sidebar.html) - name, title, social links, contact details.

### Adding Projects

Add new `<li>` with `data-filter-item` and `data-category` to [components/project.html](../components/project.html). Categories: `"knowledge graphs"`, `"llm systems"`, `"document ai"`, `"machine learning"`, `"finance and trading"`; each needs a matching filter button and select item.

Case-study pages live in `pages/projects/<slug>.html` with a diagram in `assets/images/projects/<slug>.svg`; copy an existing one as the template. Add new pages to [sitemap.xml](../sitemap.xml).

### Adding Content/Teaching Materials

Similar to projects, add items to [components/content.html](../components/content.html) with `data-filter-item` and `data-category="teaching"`. Content section uses the same filtering system as projects.

### Light and dark themes

`loader.js` sets `<html data-theme="light|dark">` before the page draws: the visitor's saved choice (localStorage `theme`), else dark, the site's default. Dark values are the `:root` variables; light values are a second set under `:root[data-theme="light"]` at the end of style.css. Use the variables for any colour (`--link`, `--navbar-bg`, `--white-2` for headings, `--light-gray` for text), never a literal, or it will not follow the theme. The toggle is the `[data-theme-toggle]` button in `components/sidebar.html`, grouped with the contacts arrow in `.sidebar-corner`.

### Modifying Styles

All styles in [assets/css/style.css](../assets/css/style.css). Use existing CSS variables for consistency:

- Colors: `--onyx`, `--orange-yellow-crayola`, `--white-1`, etc.
- Typography: `--fs-1` through `--fs-8`, `--fw-300` through `--fw-600`

### Analytics

- Google Tag Manager (GTM-TNQ669G7) snippet in [index.html](../index.html). The Universal Analytics tag was removed (UA stopped collecting data in 2023).
- Link-preview tags (Open Graph, Twitter card) are in the index.html `<head>`; the image is `assets/images/og-profile.png` (1200x630).

## External Dependencies

- **Ionicons v5.5.2**: Icon library loaded via CDN
- **Font Awesome 5.15.4**: Additional icons (graduation cap, RSS)
- **Google Fonts**: Poppins font family
- **No build tools**: Pure client-side rendering, no npm/webpack/bundlers

## Important Notes

- **Navigation dependency**: button text, lowercased, must match the section's `data-page` value
- **Component loading order matters**: sidebar and navbar load first, then the sections, then navigation and `initializeInteractions()`. Code in script.js must not touch component elements at load time, because they are not in the DOM yet
- **Active state**: the section named in the URL hash is shown, otherwise About
- **Links inside text**: the CSS reset makes every `<a>` a block; use `class="inline-link"` for links within a sentence
- **Filtering pattern reuse**: The same data-attribute-based filtering pattern is used in both `project.html` and `content.html` components - when adding filters, ensure button text matches category values (case-insensitive)
- **Profile info lives in one place**: every page loads `components/sidebar.html`, so edit only that file
