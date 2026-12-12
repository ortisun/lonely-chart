/** Starts the platform on the port of `PORT`, or 3000. */

import { createPaymentServer } from "./server.ts";

const port = Number(process.env.PORT ?? 3000);
createPaymentServer().listen(port, "127.0.0.1", () => {
  console.log(`The payment platform listens on http://127.0.0.1:${port}`);
});
