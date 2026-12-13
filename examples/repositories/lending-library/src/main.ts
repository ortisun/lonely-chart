/** Starts the library on the port of PORT, or 3000. */

import { createLibraryServer } from "./server.ts";

const port = Number(process.env.PORT ?? 3000);
createLibraryServer().listen(port, "127.0.0.1", () => {
  console.log(`The library answers at http://127.0.0.1:${port}`);
});
