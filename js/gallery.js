import { mountPageHeader } from "./navigation.js";
import { listLocalTickets, openTicketStore } from "./storage.js";
import { drawTicket } from "./ticket.js";

mountPageHeader("gallery");

const favoritesOnly = new URLSearchParams(location.search).get("favorites") === "1";
const activeFilter = favoritesOnly ? "favorites" : "all";
document.querySelector(`[data-filter="${activeFilter}"]`).setAttribute("aria-current", "page");

const container = document.querySelector("#gallery-tickets");
const message = document.querySelector("#gallery-message");
const login = document.querySelector("#gallery-login");
const importButton = document.querySelector("#gallery-import");
const importMessage = document.querySelector("#import-message");
const ticketStore = openTicketStore();
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

async function addTicket(store, ticket) {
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
    await drawTicket(canvas, await store.loadPhoto(ticket));
    link.append(canvas);
  } catch {
    // The stored ticket remains reachable even if its thumbnail can't render.
  }
  link.append(title, edited);
  container.append(link);
}

async function loadGallery() {
  try {
    const store = await ticketStore;
    const visibleTickets = await store.listTickets({ favoritesOnly });
    container.replaceChildren();
    login.hidden = store.isCloud;
    if (!visibleTickets.length) {
      message.textContent = favoritesOnly ? "You haven't added any favorites yet." : "Your saved tickets will appear here.";
      return;
    }
    visibleTickets.sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
    for (const ticket of visibleTickets) await addTicket(store, ticket);
    message.textContent = "";
  } catch {
    message.textContent = "The browser couldn't load your saved tickets.";
  }
}

async function localTicketsForImport(store) {
  if (!store.isCloud) return [];
  const localTickets = await listLocalTickets();
  if (!localTickets.length) return [];
  const cloudIds = new Set((await store.listTickets()).map((ticket) => ticket.id));
  return localTickets.filter((ticket) => !cloudIds.has(ticket.id));
}

importButton.addEventListener("click", async () => {
  importButton.disabled = true;
  importMessage.textContent = "Importing tickets…";
  try {
    const store = await ticketStore;
    const pending = await localTicketsForImport(store);
    let imported = 0;
    let failed = 0;
    for (const ticket of pending) {
      try {
        if (await store.saveTicket(ticket, { importOnly: true })) imported++;
      } catch {
        failed++;
      }
    }
    importButton.hidden = failed === 0;
    importMessage.textContent = failed
      ? `Imported ${imported} of ${pending.length} tickets. Try again to import the remaining tickets.`
      : `Imported ${imported} ${imported === 1 ? "ticket" : "tickets"}.`;
    await loadGallery();
  } catch {
    importMessage.textContent = "Couldn't import your local tickets. Try again.";
  } finally {
    importButton.disabled = false;
  }
});

ticketStore.then(localTicketsForImport).then((tickets) => {
  importButton.hidden = !tickets.length;
}).catch(() => {});

loadGallery();
