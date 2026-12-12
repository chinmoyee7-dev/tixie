import { setupNavigation } from "./navigation.js";

setupNavigation();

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
