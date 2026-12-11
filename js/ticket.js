import JsBarcode from "jsbarcode";

const moodThemes = {
  Nostalgic: "pink",
  Romantic: "purple",
  Calm: "blue",
  Proud: "amber",
  Joyful: "green",
};

export function themeFor(mood, chosenTheme) {
  return chosenTheme === "auto" ? moodThemes[mood] : chosenTheme;
}

export function formatTicketDate(date) {
  if (!date) return "";
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit", month: "short", year: "numeric", timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

export function renderBarcode(element, number, height) {
  JsBarcode(element, number, {
    format: "CODE128",
    displayValue: false,
    lineColor: "#231416",
    background: "transparent",
    margin: 8,
    width: 2,
    height,
  });
}

export async function readPhoto(photo) {
  const image = new Image();
  const url = URL.createObjectURL(photo);
  try {
    image.src = url;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function drawTicket(canvas, ticket, { transparentBackground = false } = {}) {
  const [photo] = await Promise.all([
    readPhoto(ticket.photo),
    document.fonts.load('600 62px "Clash Display"'),
    document.fonts.load('400 24px "Space Mono"'),
  ]);
  const ctx = canvas.getContext("2d");
  const { width, height } = canvas;
  const photoWidth = 866;
  const scale = Math.max(photoWidth / photo.naturalWidth, height / photo.naturalHeight);
  const scaledWidth = photo.naturalWidth * scale;
  const scaledHeight = photo.naturalHeight * scale;

  ctx.clearRect(0, 0, width, height);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, width, height, 25);
  ctx.clip();

  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, photoWidth, height);
  ctx.clip();
  ctx.drawImage(photo, (photoWidth - scaledWidth) / 2, (height - scaledHeight) / 2, scaledWidth, scaledHeight);

  const shade = ctx.createLinearGradient(0, 0, 0, height);
  shade.addColorStop(0, "rgb(0 0 0 / 58%)");
  shade.addColorStop(0.35, "rgb(0 0 0 / 0%)");
  shade.addColorStop(0.58, "rgb(0 0 0 / 0%)");
  shade.addColorStop(1, "rgb(0 0 0 / 85%)");
  if (transparentBackground) ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, photoWidth, height);
  ctx.restore();

  if (!transparentBackground) {
    const theme = themeFor(ticket.mood, ticket.theme);
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue(`--theme-${theme}`).trim();
    ctx.fillRect(photoWidth, 0, width - photoWidth, height);
  }
  ctx.fillStyle = "#fff";
  ctx.font = '19px "Space Mono", monospace';
  ctx.letterSpacing = "0.19px";
  ctx.fillText("ADMIT ONE MEMORY", 34, 48);
  if (ticket.note) ctx.fillText(ticket.note, 34, 79, photoWidth - 68);
  ctx.fillText(`${formatTicketDate(ticket.date).toUpperCase()} · ${ticket.location.toUpperCase()}`, 34, 499, photoWidth - 68);
  ctx.font = '600 62px "Clash Display", sans-serif';
  ctx.letterSpacing = "0.62px";
  ctx.fillText(ticket.title.toUpperCase(), 34, 449, photoWidth - 68);

  ctx.fillStyle = "#351719";
  const edge = photoWidth + 28;
  ctx.font = '24px "Space Mono", monospace';
  ctx.letterSpacing = "0.24px";
  ctx.fillText("MEMORY TICKET", edge, 50);
  ctx.font = '15px "Space Mono", monospace';
  ctx.letterSpacing = "0.15px";
  ctx.fillText("VALID FOREVER · NO EXPIRY", edge, 82);
  ctx.fillRect(edge, 101, 275, 1);

  const fields = [
    ["DATE", formatTicketDate(ticket.date)],
    ["LOCATION", ticket.location],
    ["MOOD", ticket.mood],
    ["SEAT", ticket.seat],
    ["TICKET NO.", ticket.number],
  ];
  for (const [index, [label, value]] of fields.entries()) {
    ctx.font = '14px "Space Mono", monospace';
    ctx.letterSpacing = "0.14px";
    ctx.fillText(label, edge, 135 + index * 65);
    ctx.font = '23px "Space Mono", monospace';
    ctx.letterSpacing = "0.23px";
    ctx.fillText(value.toUpperCase(), edge, 164 + index * 65, 275);
  }
  const barcode = document.createElement("canvas");
  renderBarcode(barcode, ticket.number, 44);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(barcode, edge, 468, 275, 52);
  ctx.restore();

  ctx.save();
  ctx.globalCompositeOperation = "destination-out";
  for (const y of [0, height]) {
    ctx.beginPath();
    ctx.arc(photoWidth, y, 23, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  const summary = `${ticket.title}, ${ticket.location}, ${formatTicketDate(ticket.date)}, ${ticket.mood}, seat ${ticket.seat}, ticket ${ticket.number}`;
  canvas.setAttribute("aria-label", ticket.note ? `${summary}. ${ticket.note}` : summary);
}

export async function ticketImage(preview, ticket) {
  const canvas = document.createElement("canvas");
  canvas.width = preview.width;
  canvas.height = preview.height;
  await drawTicket(canvas, ticket, { transparentBackground: true });

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("The ticket image could not be created."));
        return;
      }
      const filename = ticket.title.trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
      resolve(new File([blob], `${filename || "tixie-ticket"}.png`, { type: "image/png" }));
    }, "image/png");
  });
}
