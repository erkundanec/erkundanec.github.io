'use strict';

// Interactive behaviour for the loaded components.
// loader.js calls initializeInteractions() once all components are in the DOM;
// sidebar toggle and page navigation live in loader.js.



// element toggle function
const elementToggleFunc = function (elem) { elem.classList.toggle("active"); }



/**
 * Category filter (buttons on large screens, select list on small ones).
 * Each section with a filter is handled on its own, so the project and
 * content filters do not interfere with each other.
 * Button text must match data-category values, case-insensitive.
 */
function initializeFilters(scope) {
  const select = scope.querySelector("[data-select]");
  const selectItems = scope.querySelectorAll("[data-select-item]");
  const selectValue = scope.querySelector("[data-selecct-value]");
  const filterBtn = scope.querySelectorAll("[data-filter-btn]");
  const filterItems = scope.querySelectorAll("[data-filter-item]");

  if (filterItems.length === 0) return;

  const filterFunc = function (selectedValue) {
    filterItems.forEach(item => {
      if (selectedValue === "all" || selectedValue === item.dataset.category) {
        item.classList.add("active");
      } else {
        item.classList.remove("active");
      }
    });
  }

  if (select) {
    select.addEventListener("click", function () { elementToggleFunc(this); });
  }

  selectItems.forEach(item => {
    item.addEventListener("click", function () {
      const selectedValue = this.innerText.toLowerCase();
      if (selectValue) selectValue.innerText = this.innerText;
      if (select) elementToggleFunc(select);
      filterFunc(selectedValue);
    });
  });

  let lastClickedBtn = filterBtn[0];

  filterBtn.forEach(btn => {
    btn.addEventListener("click", function () {
      const selectedValue = this.innerText.toLowerCase();
      if (selectValue) selectValue.innerText = this.innerText;
      filterFunc(selectedValue);

      lastClickedBtn?.classList.remove("active");
      this.classList.add("active");
      lastClickedBtn = this;
    });
  });
}



/**
 * Contact form: enable the send button only when every field is valid.
 */
function initializeContactForm() {
  const form = document.querySelector("[data-form]");
  const formInputs = document.querySelectorAll("[data-form-input]");
  const formBtn = document.querySelector("[data-form-btn]");

  if (!form || !formBtn) return;

  formInputs.forEach(input => {
    input.addEventListener("input", function () {
      if (form.checkValidity()) {
        formBtn.removeAttribute("disabled");
      } else {
        formBtn.setAttribute("disabled", "");
      }
    });
  });
}



/**
 * About page cards fade up once as they come into view, one after another.
 * Skipped for reduced motion; without JavaScript the cards simply show.
 */
function initializeReveal() {
  const items = document.querySelectorAll(".service-item");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (items.length === 0 || reduceMotion || !("IntersectionObserver" in window)) return;

  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("revealed");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.15 });

  items.forEach((item, i) => {
    item.style.setProperty("--reveal-delay", `${i * 80}ms`);
    item.classList.add("reveal");
    observer.observe(item);
  });
}



function initializeInteractions() {
  document.querySelectorAll("[data-page]").forEach(initializeFilters);
  initializeContactForm();
  initializeReveal();
}
