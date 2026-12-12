import { supabase } from "./supabase.js";

const bucketName = "tixie-photos";
const ticketColumns = "id,title,note,location,ticket_date,mood,theme,seat,ticket_number,favorite,photo_path,updated_at";

function fromRow(row) {
  return {
    id: row.id,
    title: row.title,
    note: row.note,
    location: row.location,
    date: row.ticket_date,
    mood: row.mood,
    theme: row.theme,
    seat: row.seat,
    number: row.ticket_number,
    favorite: row.favorite,
    photoPath: row.photo_path,
    updatedAt: row.updated_at,
  };
}

export function cloudTicketStore(ownerId) {
  const photos = supabase.storage.from(bucketName);
  const tickets = () => supabase.from("tickets");
  const byId = (id) => tickets().select(ticketColumns).eq("owner_id", ownerId).eq("id", id).maybeSingle();

  async function loadPhoto(ticket) {
    const { data, error } = await photos.download(ticket.photoPath);
    if (error) throw error;
    return { ...ticket, photo: data };
  }

  async function readTicket(id) {
    const { data, error } = await byId(id);
    if (error) throw error;
    return data ? loadPhoto(fromRow(data)) : undefined;
  }

  async function listTickets({ favoritesOnly = false } = {}) {
    const items = [];
    const pageSize = 100;
    for (let offset = 0; ; offset += pageSize) {
      let query = tickets().select(ticketColumns).eq("owner_id", ownerId);
      if (favoritesOnly) query = query.eq("favorite", true);
      const { data, error } = await query
        .order("updated_at", { ascending: false })
        .order("id")
        .range(offset, offset + pageSize - 1);
      if (error) throw error;
      items.push(...data.map(fromRow));
      if (data.length < pageSize) return items;
    }
  }

  async function saveTicket(ticket, { importOnly = false, photoChanged = false } = {}) {
    const current = await byId(ticket.id);
    if (current.error) throw current.error;
    if (importOnly && current.data) return false;

    const oldPath = current.data?.photo_path;
    if (ticket.photoPath && ticket.photoPath !== oldPath) {
      throw new Error("This ticket's photo changed on another device. Reopen it and try again.");
    }

    const needsUpload = !oldPath || photoChanged;
    const photoPath = needsUpload ? `${ownerId}/${ticket.id}/${crypto.randomUUID()}` : oldPath;
    if (needsUpload) {
      const { error } = await photos.upload(photoPath, ticket.photo, {
        contentType: ticket.photo.type,
        cacheControl: "0",
      });
      if (error) throw error;
    }

    const fields = {
      title: ticket.title,
      note: ticket.note ?? "",
      location: ticket.location,
      ticket_date: ticket.date,
      mood: ticket.mood,
      theme: ticket.theme,
      seat: ticket.seat,
      ticket_number: ticket.number,
      photo_path: photoPath,
      updated_at: ticket.updatedAt,
    };
    const write = current.data
      ? tickets().update(fields).eq("owner_id", ownerId).eq("id", ticket.id).eq("photo_path", oldPath)
      : tickets().insert({ ...fields, id: ticket.id, owner_id: ownerId, favorite: Boolean(ticket.favorite) });
    const { data, error } = await write.select("id").maybeSingle();

    if (error || !data) {
      if (needsUpload) {
        // Check which object the row references before cleaning up after a failed request.
        const latest = await byId(ticket.id);
        if (!latest.error && latest.data?.photo_path === photoPath) {
          if (oldPath) await photos.remove([oldPath]);
          return true;
        }
        if (!latest.error) {
          await photos.remove([photoPath]);
          if (importOnly && latest.data) return false;
        }
      }
      throw error || new Error("This ticket changed on another device. Reopen it and try again.");
    }
    if (oldPath && needsUpload) await photos.remove([oldPath]);
    return true;
  }

  async function setFavorite(id, favorite) {
    const { data, error } = await tickets()
      .update({ favorite })
      .eq("owner_id", ownerId)
      .eq("id", id)
      .select("id")
      .maybeSingle();
    if (error || !data) throw error || new Error("The ticket could not be found.");
  }

  return { isCloud: true, loadPhoto, readTicket, listTickets, saveTicket, setFavorite };
}
