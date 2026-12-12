import { mountPageHeader } from "./navigation.js";
import { openTicketStore } from "./storage.js";
import { formatTicketDate, readPhoto, renderBarcode, themeFor } from "./ticket.js";

mountPageHeader("create");

const form = document.querySelector("#editor");
const message = document.querySelector("#editor-message");
const preview = document.querySelector("#photo-preview");
const photoPanel = document.querySelector(".photo-panel");
const photoLabel = document.querySelector("#photo-label");
const summary = document.querySelector("#photo-summary");
const ticketLayout = document.querySelector(".editor-ticket");
const barcode = document.querySelector(".preview-barcode");
const submit = form.querySelector('[type="submit"]');
const photoInput = form.elements.namedItem("photo");
const ticketStore = openTicketStore();
const draftId = crypto.randomUUID();

let photo;
let previewUrl;
let photoRequest = 0;
let existingTicket;

function showPhoto(file) {
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  photo = file;
  previewUrl = URL.createObjectURL(file);
  preview.src = previewUrl;
  preview.hidden = false;
  photoPanel.dataset.filled = "";
  photoLabel.textContent = "Change photo";
}

async function choosePhoto(file) {
  if (!file) return;
  const request = ++photoRequest;
  message.textContent = "";
  if (!file.type.startsWith("image/") || file.size > 20 * 1024 * 1024) {
    message.textContent = "Choose an image file up to 20 MB.";
    submit.disabled = false;
    return;
  }

  submit.disabled = true;
  try {
    await readPhoto(file);
    if (request === photoRequest) showPhoto(file);
  } catch {
    if (request === photoRequest) message.textContent = "This photo could not be opened. Try a JPEG, PNG, or WebP image.";
  } finally {
    if (request === photoRequest) submit.disabled = false;
  }
}

function updatePreview() {
  const data = new FormData(form);
  const date = formatTicketDate(data.get("date"));
  const location = data.get("location").trim();
  summary.textContent = [date || "Date", location || "Location"].join(" · ");
  ticketLayout.dataset.theme = themeFor(data.get("mood"), data.get("theme"));
  const number = data.get("number").trim();
  const validNumber = /^[a-z0-9-]{1,20}$/i.test(number);
  barcode.toggleAttribute("hidden", !validNumber);
  if (validNumber) renderBarcode(barcode, number, 36);
}

photoInput.addEventListener("change", () => {
  const [file] = photoInput.files;
  photoInput.value = "";
  choosePhoto(file);
});
form.addEventListener("input", (event) => {
  if (event.target.name !== "note") updatePreview();
});
for (const eventName of ["dragenter", "dragover"]) {
  photoPanel.addEventListener(eventName, (event) => {
    event.preventDefault();
    photoPanel.dataset.dragging = "";
  });
}
photoPanel.addEventListener("dragleave", (event) => {
  if (!photoPanel.contains(event.relatedTarget)) delete photoPanel.dataset.dragging;
});
photoPanel.addEventListener("drop", (event) => {
  event.preventDefault();
  delete photoPanel.dataset.dragging;
  choosePhoto(event.dataTransfer.files[0]);
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = new FormData(form);
  data.delete("photo");
  const { note, ...fields } = Object.fromEntries(Array.from(data, ([key, value]) => [key, value.trim()]));
  if (!photo) {
    message.textContent = "Choose a photo to generate your ticket.";
    photoInput.focus();
    return;
  }
  if (Object.values(fields).some((value) => !value)) {
    message.textContent = "Fill in each ticket field before generating.";
    return;
  }

  message.textContent = "Saving your ticket…";
  submit.disabled = true;
  const ticket = {
    ...existingTicket,
    ...fields,
    note,
    id: existingTicket?.id ?? draftId,
    photo,
    updatedAt: new Date().toISOString(),
  };
  try {
    const store = await ticketStore;
    await store.saveTicket(ticket, { photoChanged: Boolean(existingTicket && photo !== existingTicket.photo) });
    window.location.assign(`./ticket.html?id=${encodeURIComponent(ticket.id)}`);
  } catch {
    message.textContent = "The ticket couldn't be saved. Check your connection or available storage, then try again.";
    submit.disabled = false;
  }
});

async function loadExistingTicket() {
  const id = new URLSearchParams(location.search).get("id");
  if (id) {
    form.inert = true;
    message.textContent = "Loading your ticket…";
  }
  try {
    const store = await ticketStore;
    if (!id) return;
    existingTicket = await store.readTicket(id);
    if (!existingTicket) {
      message.textContent = "That ticket isn't available in this gallery. You can create a new one here.";
      return;
    }
    for (const name of ["title", "location", "date", "mood", "seat", "number", "theme"]) {
      form.elements.namedItem(name).value = existingTicket[name];
    }
    form.elements.namedItem("note").value = existingTicket.note ?? "";
    showPhoto(existingTicket.photo);
    updatePreview();
    document.querySelector(".page-heading h1").textContent = "Customize your ticket";
    submit.textContent = "Save ticket";
    message.textContent = "";
  } catch {
    message.textContent = "The ticket editor couldn't connect to storage. Reload and try again.";
  } finally {
    form.inert = false;
  }
}

loadExistingTicket();
