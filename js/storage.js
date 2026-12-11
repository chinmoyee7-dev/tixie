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

export function readTicket(id) {
  return useTickets("readonly", (store) => store.get(id));
}

export function listTickets() {
  return useTickets("readonly", (store) => store.getAll());
}

export function saveTicket(ticket) {
  return useTickets("readwrite", (store) => store.put(ticket));
}
