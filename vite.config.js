import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        home: fileURLToPath(new URL("./index.html", import.meta.url)),
        auth: fileURLToPath(new URL("./auth.html", import.meta.url)),
        create: fileURLToPath(new URL("./create.html", import.meta.url)),
        ticket: fileURLToPath(new URL("./ticket.html", import.meta.url)),
        gallery: fileURLToPath(new URL("./gallery.html", import.meta.url)),
      },
    },
  },
});
