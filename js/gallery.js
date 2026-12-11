import { mountPageHeader } from "./navigation.js";
import { listTickets } from "./storage.js";
import { drawTicket } from "./ticket.js";

mountPageHeader("gallery");

const favoritesOnly = new URLSearchParams(location.search).get("favorites") === "1";
const activeFilter = favoritesOnly ? "favorites" : "all";
document.querySelector(`[data-filter="${activeFilter}"]`).setAttribute("aria-current", "page");

const container = document.querySelector("#gallery-tickets");
const message = document.querySelector("#gallery-message");
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

async function addTicket(ticket) {
  const link = document.createElement("a");
  link.className = "gallery-item";
  link.href = `./ticket.html?id=${encodeURIComponent(ticket.id)}`;

  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 550;
  canvas.setAttribute("aria-hidden", "true");

  const title = document.createElement("strong");
  title.textContent = ticket.title;

  const edited = document.createElement("time");
  edited.dateTime = ticket.updatedAt;
  edited.textContent = `Edited ${dateFormat.format(new Date(ticket.updatedAt))}`;

  try {
    await drawTicket(canvas, ticket);
    link.append(canvas);
  } catch {
    // The stored ticket remains reachable even if its thumbnail can't render.
  }
  link.append(title, edited);
  container.append(link);
}

async function loadGallery() {
  try {
    const tickets = await listTickets();
    const visibleTickets = favoritesOnly ? tickets.filter((ticket) => ticket.favorite) : tickets;
    if (!visibleTickets.length) {
      message.textContent = favoritesOnly ? "You haven't added any favorites yet." : "Your saved tickets will appear here.";
      return;
    }
    visibleTickets.sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
    for (const ticket of visibleTickets) await addTicket(ticket);
    message.textContent = "";
  } catch {
    message.textContent = "The browser couldn't load your saved tickets.";
  }
}

loadGallery();
