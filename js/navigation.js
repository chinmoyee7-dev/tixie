import menuIcon from "../assets/menu.svg";
import tixieLogo from "../assets/tixie-logo.png";
import { supabase } from "./supabase.js";

export function mountPageHeader(activePage) {
  const header = document.querySelector("[data-page-header]");
  header.innerHTML = `
    <a class="wordmark" href="./" aria-label="Tixie home">
      <img src="${tixieLogo}" width="384" height="271" alt="">
    </a>
    <button class="menu-toggle" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="site-nav" hidden>
      <img src="${menuIcon}" width="18" height="16" alt="">
    </button>
    <nav class="site-nav" id="site-nav" aria-label="Main navigation">
      <a href="./#how-it-works">How it works</a>
      <a href="./create.html">Create</a>
      <a href="./gallery.html">Gallery</a>
      <a href="./auth.html" data-account-link>Log in / Sign up</a>
    </nav>
    <a class="button back-home" href="./">Back home</a>`;
  const activeLink = header.querySelector(`a[href="./${activePage}.html"]`);
  if (activeLink) {
    activeLink.classList.add("nav-current");
    activeLink.setAttribute("aria-current", "page");
  }
  setupNavigation();
}

export function setupNavigation() {
  const menuButton = document.querySelector(".menu-toggle");
  const navigation = document.querySelector(".site-nav");
  const desktopLayout = window.matchMedia("(min-width: 760px)");
  if (supabase) {
    supabase.auth.onAuthStateChange((_event, session) => {
      for (const link of document.querySelectorAll("[data-account-link]")) {
        link.textContent = session ? "Account" : "Log in / Sign up";
      }
    });
  }

  function setMenuOpen(isOpen) {
    menuButton.setAttribute("aria-expanded", String(isOpen));
    menuButton.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
    navigation.hidden = !desktopLayout.matches && !isOpen;
  }

  document.documentElement.classList.add("has-home-controls");
  menuButton.hidden = false;
  setMenuOpen(false);
  desktopLayout.addEventListener("change", () => setMenuOpen(false));

  menuButton.addEventListener("click", () => {
    setMenuOpen(menuButton.getAttribute("aria-expanded") === "false");
  });

  navigation.addEventListener("click", (event) => {
    if (event.target.closest("a") && !desktopLayout.matches) setMenuOpen(false);
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
      setMenuOpen(false);
      menuButton.focus();
    }
  });
}
