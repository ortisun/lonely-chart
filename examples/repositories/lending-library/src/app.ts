/** Every route of the library, registered on the router in the order they are matched. */

import type { Library } from "./library.ts";
import { Router } from "./router.ts";
import {
  addBook, cancelHold, getBook, listAvailableBooks, listBooks, listHoldsOfBook, listLoansOfBook,
  listHolds, placeHold, removeBook, repair, restore, retire, searchBooks, updateBook,
} from "./routes/books.ts";
import {
  borrow, closeDay, extend, forgive, getLoan, giveBack, health, listLoans, listOverdue, reportFound,
  reportLost, stats,
} from "./routes/loans.ts";
import {
  getCard, getFines, getMember, join, leave, listHoldsOfMember, listLoansOfMember, listMembers, pay, reinstate,
  renew, suspend, updateMember,
} from "./routes/members.ts";

export function createApp(library: Library): Router {
  const app = new Router(library);

  app.get("/health", health);
  app.get("/stats", stats);
  app.post("/days/close", closeDay);

  app.get("/books", listBooks);
  app.get("/books/available", listAvailableBooks);
  app.get("/books/search", searchBooks);
  app.post("/books", addBook);
  app.get("/books/:id", getBook);
  app.patch("/books/:id", updateBook);
  app.delete("/books/:id", removeBook);
  app.post("/books/:id/retire", retire);
  app.post("/books/:id/repair", repair);
  app.post("/books/:id/restore", restore);
  app.get("/books/:id/loans", listLoansOfBook);
  app.get("/books/:id/holds", listHoldsOfBook);
  app.post("/books/:id/holds", placeHold);
  app.delete("/books/:id/holds/:member", cancelHold);
  app.get("/holds", listHolds);

  app.get("/members", listMembers);
  app.post("/members", join);
  app.get("/members/:id", getMember);
  app.patch("/members/:id", updateMember);
  app.delete("/members/:id", leave);
  app.post("/members/:id/suspend", suspend);
  app.post("/members/:id/reinstate", reinstate);
  app.get("/members/:id/loans", listLoansOfMember);
  app.get("/members/:id/holds", listHoldsOfMember);
  app.get("/members/:id/fines", getFines);
  app.post("/members/:id/fines/pay", pay);
  app.get("/members/:id/card", getCard);
  app.post("/members/:id/card/renew", renew);

  app.get("/loans", listLoans);
  app.get("/loans/overdue", listOverdue);
  app.post("/loans", borrow);
  app.get("/loans/:id", getLoan);
  app.post("/loans/:id/return", giveBack);
  app.post("/loans/:id/renew", extend);
  app.post("/loans/:id/lost", reportLost);
  app.post("/loans/:id/found", reportFound);
  app.post("/loans/:id/forgive", forgive);

  return app;
}
