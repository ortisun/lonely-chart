# The lending library

A small lending library: it lends copies of books to its members, takes them back, renews
them, holds them for the next member who asked, and fines a copy returned late or lost. It
is the second sample repository that lonely-chart reads, the one with many entry points:
40 routes over three records, registered on a router in the manner of the frameworks of
Node.js, so that the presentation of its flows must group them and keep to a budget
([design 29](../../../docs/architecture/designs/29-presentations-of-the-flows.md)).

It is TypeScript run by Node 26, which strips the types itself, with no dependency: the
server is `node:http`, the router is the file `src/router.ts`, and the tests are `node:test`.

## Run it

```bash
node --test                 # 17 tests
node src/main.ts            # http://127.0.0.1:3000, or the port of PORT
```

`make repositories`, at the root of lonely-chart, runs the tests and checks the types with
the workspace's TypeScript.

## What is in it

| File | What it holds |
|---|---|
| `src/books.ts` | The copies of books and the rule that guards each change of their status |
| `src/members.ts` | The members, their cards and their fines, and who may borrow |
| `src/loans.ts` | The loans: due days, renewals, and the fines of a late or a lost copy |
| `src/library.ts` | The records of one running library, in memory, and the day it is |
| `src/router.ts` | The router: routes registered by method and path, and the answer to an error |
| `src/app.ts` | The 40 routes, registered in the order they are matched |
| `src/routes/` | The handler of each route, by record |
| `src/server.ts` | The HTTP interface: a body of JSON in, the router's answer out |
| `test/` | The rules, the routes through the router, and the interface through HTTP |

A copy is `available`, `on-loan`, `in-repair`, `lost` or `retired`. A member is `active`,
`suspended` or `closed`. A loan is `open`, then `overdue` when a day ends past its due day,
then `returned` or `lost`. The day is a number: `POST /days/close` ends it.

## License

CC0 1.0, as the rest of lonely-chart's own content
([decision record 9](../../../docs/architecture/decisions/0009-the-product-is-open-source-under-the-mit-license.md)).
