import { mountPageHeader } from "./navigation.js";
import { openTicketStore } from "./storage.js";
import { drawTicket, formatTicketDate, ticketImage } from "./ticket.js";

mountPageHeader("ticket");

const id = new URLSearchParams(location.search).get("id");
const result = document.querySelector("#result-content");
const resultMessage = document.querySelector("#result-message");
const actionMessage = document.querySelector("#action-message");
const canvas = document.querySelector("#finished-ticket");
const favorite = document.querySelector("#favorite-ticket");
const ticketStore = openTicketStore();
let ticket;
let imageFile;

function downloadImage() {
  const url = URL.createObjectURL(imageFile);
  const link = document.createElement("a");
  link.href = url;
  link.download = imageFile.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function syncFavorite() {
  favorite.setAttribute("aria-pressed", String(Boolean(ticket.favorite)));
  favorite.querySelector("small").textContent = ticket.favorite ? "Remove from your favorites" : "Add to your favorites";
}

function setPanel(name) {
  for (const panel of ["share", "more"]) {
    const show = panel === name;
    document.querySelector(`#${panel}-toggle`).setAttribute("aria-expanded", String(show));
    document.querySelector(`#${panel}-panel`).hidden = !show;
  }
}

for (const name of ["share", "more"]) {
  const toggle = document.querySelector(`#${name}-toggle`);
  toggle.addEventListener("click", () => {
    setPanel(toggle.getAttribute("aria-expanded") === "true" ? "" : name);
    actionMessage.textContent = "";
  });
}

document.querySelector("#download-ticket").addEventListener("click", downloadImage);
document.querySelector("#share-download").addEventListener("click", downloadImage);
document.querySelector("#print-ticket").addEventListener("click", () => window.print());

document.querySelector("#share-image").addEventListener("click", async () => {
  const options = { files: [imageFile] };
  if (!navigator.canShare?.(options)) {
    actionMessage.textContent = "File sharing isn't available on this device. Download the image and attach it in your app.";
    return;
  }
  try {
    await navigator.share(options);
    actionMessage.textContent = "";
  } catch (error) {
    if (error.name !== "AbortError") actionMessage.textContent = "The share menu couldn't open. You can download the image instead.";
  }
});

document.querySelector("#copy-image").addEventListener("click", async () => {
  try {
    await navigator.clipboard.write([new ClipboardItem({ "image/png": imageFile })]);
    actionMessage.textContent = "Ticket image copied.";
  } catch {
    actionMessage.textContent = "This browser couldn't copy the image. Use Download to share.";
  }
});

favorite.addEventListener("click", async () => {
  const updated = { ...ticket, favorite: !ticket.favorite };
  favorite.disabled = true;
  try {
    const store = await ticketStore;
    await store.setFavorite(ticket.id, updated.favorite);
    ticket = updated;
    syncFavorite();
    actionMessage.textContent = ticket.favorite ? "Added to favorites." : "Removed from favorites.";
  } catch {
    actionMessage.textContent = "The browser couldn't update your favorites.";
  } finally {
    favorite.disabled = false;
  }
});

async function loadResult() {
  try {
    const store = await ticketStore;
    ticket = id ? await store.readTicket(id) : undefined;
    if (!ticket) {
      resultMessage.textContent = store.isCloud ? "This ticket isn't in your account." : "This ticket isn't saved in this browser.";
      return;
    }
    await drawTicket(canvas, ticket);
    imageFile = await ticketImage(canvas, ticket);
    document.querySelector("#result-title").textContent = ticket.title;
    const date = document.querySelector("#result-date");
    date.dateTime = ticket.date;
    date.textContent = formatTicketDate(ticket.date);
    document.querySelector("#customize-ticket").href = `./create.html?id=${encodeURIComponent(ticket.id)}`;
    syncFavorite();
    result.hidden = false;
    resultMessage.textContent = "";
  } catch {
    resultMessage.textContent = "The browser couldn't open this ticket.";
  }
}

loadResult();
