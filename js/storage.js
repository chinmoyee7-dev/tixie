import { cloudTicketStore } from "./cloud-tickets.js";
import { currentUser } from "./supabase.js";

const databaseName = "tixie";
const ticketStore = "tickets";

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, 1);
    request.addEventListener("upgradeneeded", () => {
      request.result.createObjectStore(ticketStore, { keyPath: "id" });
    });
    request.addEventListener("success", () => resolve(request.result));
    request.addEventListener("error", () => reject(request.error));
  });
}

async function useTickets(mode, operation) {
  const database = await openDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(ticketStore, mode);
      const request = operation(transaction.objectStore(ticketStore));
      transaction.addEventListener("complete", () => resolve(request.result));
      transaction.addEventListener("abort", () => reject(transaction.error));
      transaction.addEventListener("error", () => reject(transaction.error));
    });
  } finally {
    database.close();
  }
}

function readLocalTicket(id) {
  return useTickets("readonly", (store) => store.get(id));
}

export async function listLocalTickets({ favoritesOnly = false } = {}) {
  const tickets = await useTickets("readonly", (store) => store.getAll());
  return favoritesOnly ? tickets.filter((ticket) => ticket.favorite) : tickets;
}

function saveLocalTicket(ticket) {
  return useTickets("readwrite", (store) => store.put(ticket));
}

async function setLocalFavorite(id, favorite) {
  const ticket = await useTickets("readwrite", (store) => {
    const request = store.get(id);
    request.addEventListener("success", () => {
      if (request.result) store.put({ ...request.result, favorite });
    });
    return request;
  });
  if (!ticket) throw new Error("The local ticket could not be found.");
}

export async function openTicketStore() {
  const user = await currentUser();
  if (user) return cloudTicketStore(user.id);
  return {
    isCloud: false,
    readTicket: readLocalTicket,
    listTickets: listLocalTickets,
    saveTicket: saveLocalTicket,
    setFavorite: setLocalFavorite,
    loadPhoto: (ticket) => ticket,
  };
}
