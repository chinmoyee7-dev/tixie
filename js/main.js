const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector(".site-nav");
const desktopLayout = window.matchMedia("(min-width: 760px)");
document.documentElement.classList.add("has-home-controls");
menuButton.hidden = false;

function setMenuOpen(isOpen) {
  menuButton.setAttribute("aria-expanded", String(isOpen));
  menuButton.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
  navigation.hidden = !desktopLayout.matches && !isOpen;
}

setMenuOpen(false);
desktopLayout.addEventListener("change", () => setMenuOpen(false));

menuButton.addEventListener("click", () => {
  setMenuOpen(menuButton.getAttribute("aria-expanded") === "false");
});

navigation.addEventListener("click", (event) => {
  if (event.target.closest("a") && !desktopLayout.matches) {
    setMenuOpen(false);
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
    setMenuOpen(false);
    menuButton.focus();
  }
});

const ticketList = document.querySelector(".ticket-list");
const nextTicket = document.querySelector(".next-ticket");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
nextTicket.hidden = false;

nextTicket.addEventListener("click", () => {
  const maxScroll = ticketList.scrollWidth - ticketList.clientWidth;
  const start = ticketList.firstElementChild.offsetLeft;
  const nextCard = Array.from(ticketList.children).find((card) => {
    return card.offsetLeft - start > ticketList.scrollLeft + 2;
  });
  const atEnd = ticketList.scrollLeft >= maxScroll - 2;
  const nextPosition = nextCard ? Math.min(nextCard.offsetLeft - start, maxScroll) : maxScroll;

  ticketList.scrollTo({
    left: atEnd ? 0 : nextPosition,
    behavior: reducedMotion.matches ? "instant" : "smooth",
  });
});

const featureDialog = document.querySelector(".feature-dialog");
const dialogTitle = document.querySelector("#feature-title");
const dialogDescription = document.querySelector("#feature-description");

const upcomingFeatures = {
  create: ["Create your ticket", "The ticket editor is coming next. Explore the sample tickets in the meantime."],
  gallery: ["Gallery", "The gallery will show your saved tickets once the ticket editor is ready."],
  login: ["Login / Signup", "Accounts will be available when the backend is ready."],
};

for (const button of document.querySelectorAll("[data-future]")) {
  button.addEventListener("click", () => {
    [dialogTitle.textContent, dialogDescription.textContent] = upcomingFeatures[button.dataset.future];
    featureDialog.showModal();
  });
}
