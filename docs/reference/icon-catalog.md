---
title: "The icon catalog"
type: reference
area: reference
date: 2026-12-12
summary: "Every icon of lonely-chart/icons, the technology icons of Tabler Icons: its identifier, its title and the tags the drawer finds it by."
---

# The icon catalog

This page lists every icon of the asset set `lonely-chart/icons`: the outline icons of
[Tabler Icons](https://tabler.io/icons) 3.57.0, under the MIT license, in its technology
categories, with the files of a type and of code of its category Document. The list is complete: `make assets` compares its rows with the set's manifest, in
the same order, grouped by Tabler's category and then by name. How a document places an icon,
and the rules every set follows, are in [the asset sets](assets.md).

## How to read an entry

Each row gives the identifier a document writes after the alias of the set, as
`asset: icons.database`; the title, which is what a screen reader says and the drawer shows;
and the tags, the words the drawer's search finds the icon by. The first tag is the category of
Tabler the icon comes from.

```yaml
imports:
  - {assets: lonely-chart/icons, version: 0.1.0}
views:
  - id: board
    kind: canvas
    appearances:
      - {id: db, asset: icons.database, at: [100, 100], size: [96, 96], text: Orders}
```

## The icons

<!-- The rows of lonely-chart/icons, written by tools/import_tabler_icons.py. -->

### lonely-chart/icons 0.1.0

| Id | Title | Tags |
|---|---|---|
| `a-b` | A b | development, ab-test, split-test, experiment, variant, comparison, compare, testing, optimization, versus, a, b |
| `ai` | AI | development, artificial-intelligence, machine-learning, ml, smart, llm, chatbot, letters, text, gpt, ai |
| `ai-agent` | AI agent | development, artificial-intelligence, assistant, chatbot, bot, robot, automation, agentic, llm, machine-learning, virtual-assistant |
| `ai-agents` | AI agents | development, artificial-intelligence, assistants, chatbots, bots, robots, multi-agent, team, automation, agentic, llm |
| `ai-gateway` | AI gateway | development, artificial-intelligence, api, proxy, llm, router, integration, access, endpoint, connection, gateway |
| `alt` | Alt | development, alternative, alternate, option-key, keyboard, key, variant, modifier |
| `api` | API | development, interface, rest, endpoint, developer, integration, programming, code, webhook, sdk, api |
| `api-app` | API app | development, application, interface, developer, platform, integration, programming, sdk, api, app |
| `api-app-off` | API app off | development, application, interface, developer, platform, integration, disabled, inactive, api, app, off |
| `api-book` | API book | development, api-docs, documentation, reference, developer, guide, manual, programming, interface, api |
| `api-off` | API off | development, interface, rest, endpoint, developer, integration, programming, code, webhook, sdk, disabled, inactive, api, off |
| `apps` | Apps | development, applications, grid, launcher, menu, dashboard, app-drawer, modules, widgets, apps |
| `apps-off` | Apps off | development, applications, grid, launcher, menu, dashboard, disabled, inactive, apps, off |
| `assembly` | Assembly | development, component, module, part, build, manufacturing, package, piece, assembly |
| `assembly-off` | Assembly off | development, component, module, part, build, manufacturing, package, piece, disabled, inactive, assembly, off |
| `asset` | Asset | development, assets, resource, component, node, network, module, library, asset |
| `auth-2fa` | Auth 2FA | development, two-factor, mfa, authentication, verification, otp, security, login, password, one-time-password, auth, 2fa |
| `bot-id` | Bot ID | development, robot, identity, authentication, verification, credentials, account, bot-verification, identification |
| `braces-if` | Braces if | development, braces, curly-brackets, if, condition, conditional, statement, code, programming, logic, syntax |
| `brain-circuit` | Brain circuit | development, brain, circuit, ai, artificial-intelligence, neural-network, machine-learning, mind, technology, smart |
| `bug` | Bug | development, bug, debug, error, issue, insect, beetle, problem, fix, software, defect |
| `bug-off` | Bug off | development, bug, debug, error, issue, insect, beetle, disabled, off, unavailable, inactive, fixed, bug-free, no-bugs |
| `canary` | Canary | development, canary, bird, canary-release, deployment, testing, rollout, early-warning, beta, feature-flag |
| `code-ai` | Code AI | development, ai, ai-code, copilot, code-assistant, autocomplete, code-generation, llm, programming, developer, sparkle, code |
| `code-variable` | Code variable | development, variable, var, function, placeholder, parameter, token, code, programming, developer, braces |
| `code-variable-minus` | Code variable minus | development, variable, minus, remove, delete-variable, placeholder, parameter, code, programming |
| `code-variable-plus` | Code variable plus | development, variable, plus, add, add-variable, insert, placeholder, parameter, code, programming |
| `codeblock` | Codeblock | development, code-block, snippet, code, syntax, highlight, source, editor, markdown, pre, programming, developer |
| `connection` | Connection | development, connection, network, link, connected, integration, connect, nodes, graph, relationship |
| `firewall-check` | Firewall check | development, firewall, security, protected, secure, network, verified, shield, safe, brick-wall, cybersecurity |
| `firewall-flame` | Firewall flame | development, firewall, security, network, fire, protection, brick-wall, block, cybersecurity, threat, attack |
| `image-generation` | Image generation | development, ai, image-generation, text-to-image, generate, picture, photo, art, ai-art, generative, dall-e, midjourney |
| `logs` | Logs | development, logs, log, records, history, journal, entries, audit, console, report |
| `mcp` | Mcp | development, programming, coding, program, code, configuration, api, software, technical, developer, interface, opensource, mcp, model, context, protocol |
| `microfrontends` | Microfrontends | development, micro-frontends, frontend, architecture, modules, modular, components, web-app, split |
| `middleware` | Middleware | development, integration, api, bridge, layer, connector, pipeline, service, backend |
| `model-ai` | Model AI | development, ai-model, machine-learning, ml, artificial-intelligence, neural-network, llm, cube, deep-learning, model, ai |
| `package-export` | Package export | development, export, box, parcel, shipping, send, dispatch, outbound, arrow, package |
| `package-import` | Package import | development, import, box, parcel, shipping, receive, delivery, inbound, arrow, package |
| `packages` | Packages | development, boxes, parcels, delivery, shipping, products, stack, inventory, warehouse, packages |
| `pipeline` | Pipeline | development, ci-cd, ci, cd, workflow, deploy, deployment, devops, automation, build, stages, process, pipeline |
| `play-bug` | Play bug | development, debug, run-debug, bug, start, play, debugger, testing, error |
| `play-bugs` | Play bugs | development, debug, run-tests, bugs, start, play, debugger, testing, errors |
| `prompt` | Prompt | development, terminal, command-line, cli, shell, console, bash, cmd, command, chevron, prompt |
| `queue-pop-in` | Queue pop in | development, queue, enqueue, push, insert, add, data-structure, fifo, stack, pop, in |
| `queue-pop-out` | Queue pop out | development, queue, dequeue, pop, remove, extract, data-structure, fifo, stack, out |
| `robot-user` | Robot user | development, robot, user, bot, ai, agent, assistant, avatar, chatbot, android, automation |
| `scan-traces` | Scan traces | development, tracing, scan, trace, debug, inspect, monitor, observability |
| `sdk` | Sdk | development, software-development-kit, library, api, programming, code, sdk |
| `seo` | Seo | development, search-engine-optimization, search, ranking, google, web, marketing, seo |
| `serverless` | Serverless | development, lambda, functions, faas, cloud, backend, deploy, compute, scalable |
| `sitemap` | Sitemap | development, site-map, hierarchy, tree, structure, org-chart, diagram, navigation, website |
| `sitemap-minus` | Sitemap minus | development, site-map, hierarchy, tree, structure, org-chart, diagram, navigation, website, remove, subtract, delete, minus, less, reduce |
| `sitemap-off` | Sitemap off | development, site-map, hierarchy, tree, structure, org-chart, diagram, navigation, disabled, unavailable, inactive, hidden, sitemap, off |
| `sitemap-plus` | Sitemap plus | development, site-map, hierarchy, tree, structure, org-chart, diagram, navigation, website, add, new, create, plus, insert, more |
| `source-code` | Source code | development, code, html, brackets, programming, source |
| `terminal` | Terminal | development, console, command-line, cli, shell, prompt, bash, cmd, command, code, terminal |
| `terminal-2` | Terminal 2 | development, console, command-line, cli, shell, prompt, bash, cmd, command, window, code, terminal |
| `thinking-high` | Thinking high | development, reasoning, thinking, ai, brain, effort, high, intelligence, mind, level |
| `thinking-low` | Thinking low | development, reasoning, thinking, ai, brain, effort, low, intelligence, mind, level |
| `thinking-medium` | Thinking medium | development, reasoning, thinking, ai, brain, effort, medium, intelligence, mind, level |
| `timeline-event` | Timeline event | development, timeline, event, milestone, history, roadmap, schedule, events, chronology |
| `timeline-event-exclamation` | Timeline event exclamation | development, timeline, event, milestone, warning, alert, error, attention, events, exclamation |
| `timeline-event-minus` | Timeline event minus | development, timeline, event, milestone, remove, subtract, delete, events, chronology, minus |
| `timeline-event-plus` | Timeline event plus | development, timeline, event, milestone, add, create, new, events, chronology, plus |
| `timeline-event-text` | Timeline event text | development, timeline, event, milestone, note, comment, description, text, events |
| `timeline-event-x` | Timeline event x | development, timeline, event, milestone, remove, delete, cancel, close, events |
| `user-key` | User key | development, person, account, profile, avatar, member, key, password, login, credentials, access, authentication, permissions, user |
| `versions` | Versions | development, versions, version-history, revisions, copies, variants, history, backup, releases |
| `versions-off` | Versions off | development, versions, version-history, revisions, disabled, inactive, backup, releases, revisions-off, off |
| `webhook` | Webhook | development, webhook, api, integration, callback, http, event, trigger, automation |
| `webhook-off` | Webhook off | development, webhook, api, integration, callback, disabled, inactive, webhooks, automation, off |
| `zero-config` | Zero config | development, zero-config, no-config, configuration, setup, default, automatic, out-of-the-box, zero-configuration |
| `zsh` | Zsh | development, zsh, z-shell, shell, terminal, command-line, cli, console, prompt, bash, unix, macos, linux |
| `column-insert-left` | Column insert left | database, insert-column, add-column, column, left, table, spreadsheet, grid, cells, before, insert |
| `column-insert-right` | Column insert right | database, insert-column, add-column, column, right, table, spreadsheet, grid, cells, after, insert |
| `column-remove` | Column remove | database, remove-column, delete-column, column, table, spreadsheet, grid, cells, x |
| `database` | Database | database, db, data, storage, sql, server, records, table, backend, disk |
| `database-bolt` | Database bolt | database, db, data, storage, sql, server, records, table, backend, disk, lightning, flash, energy, fast, power, bolt |
| `database-cancel` | Database cancel | database, db, data, storage, sql, server, records, table, backend, disk, forbidden, stop, cancel, abort, blocked, denied |
| `database-check` | Database check | database, db, data, storage, sql, server, records, table, backend, disk, check, done, success, confirmed, approved, verified |
| `database-code` | Database code | database, db, data, storage, sql, server, records, table, backend, disk, developer, programming, code, embed, coding, script |
| `database-cog` | Database cog | database, cog, settings, gear, configuration, preferences, db, data, storage, sql, server |
| `database-dollar` | Database dollar | database, dollar, money, price, payment, cost, finance, db, data, storage, sql, server |
| `database-down` | Database down | database, db, data, storage, sql, server, records, table, backend, disk, arrow-down, download, decrease, lower, down |
| `database-edit` | Database edit | database, edit, pencil, modify, update, rename, db, data, storage, sql, server |
| `database-exclamation` | Database exclamation | database, exclamation, warning, alert, error, attention, important, db, data, storage, sql, server |
| `database-export` | Database export | database, export, backup, dump, download, db, data, storage, sql |
| `database-heart` | Database heart | database, heart, favorite, like, love, db, data, storage, sql, server |
| `database-import` | Database import | database, import, restore, upload, load, db, data, storage, sql |
| `database-leak` | Database leak | database, leak, breach, data-leak, exposed, security, db, data, storage |
| `database-minus` | Database minus | database, minus, remove, subtract, less, db, data, storage, sql, server |
| `database-off` | Database off | database, off, disabled, offline, disconnected, db, data, storage |
| `database-pause` | Database pause | database, db, data, storage, sql, server, records, table, backend, disk, hold, paused, wait, suspend, pause, break |
| `database-pin` | Database pin | database, db, data, storage, sql, server, records, table, backend, disk, location, marker, place, map-pin, pinned, pin, gps |
| `database-plus` | Database plus | database, plus, add, new, create, db, data, storage, sql, server |
| `database-question` | Database question | database, db, data, storage, sql, server, records, table, backend, disk, help, unknown, faq, support, ask, question |
| `database-search` | Database search | database, search, find, magnifier, lookup, db, data, storage, sql, server |
| `database-share` | Database share | database, share, send, export, social, db, data, storage, sql, server |
| `database-star` | Database star | database, star, favorite, bookmark, rating, featured, db, data, storage, sql, server |
| `database-up` | Database up | database, db, data, storage, sql, server, records, table, backend, disk, arrow-up, upload, increase, raise, up |
| `database-x` | Database x | database, x, close, remove, delete, cancel, error, failed, db, data, storage, sql, server |
| `relation-many-to-many` | Relation many to many | database, many-to-many, erd, entity, relationship, model, data, sql, relation, many, to |
| `relation-one-to-many` | Relation one to many | database, one-to-many, erd, entity, relationship, model, data, sql, relation, one, many |
| `relation-one-to-one` | Relation one to one | database, one-to-one, erd, entity, relationship, model, data, sql, relation, one, to |
| `row-insert-bottom` | Row insert bottom | database, table, row, add-row, insert, below, spreadsheet, excel, grid, bottom |
| `row-insert-top` | Row insert top | database, table, row, add-row, insert, above, spreadsheet, excel, grid, top |
| `row-remove` | Row remove | database, table, row, delete-row, remove, spreadsheet, excel, grid |
| `schema` | Schema | database, database-schema, diagram, data, model, tables, structure, erd, schema |
| `schema-off` | Schema off | database, database-schema, diagram, data, model, tables, structure, erd, disabled, unavailable, inactive, hidden, schema, off |
| `table` | Table | database, spreadsheet, grid, data, rows, columns, sheet, excel, cells, table |
| `table-alias` | Table alias | database, table, alias, sql, data, spreadsheet, rename, excel, sheet |
| `table-bolt` | Table bolt | database, spreadsheet, grid, data, rows, columns, sheet, excel, cells, table, lightning, flash, energy, fast, power, bolt |
| `table-cancel` | Table cancel | database, spreadsheet, grid, data, rows, columns, sheet, excel, cells, table, forbidden, stop, cancel, abort, blocked, denied |
| `table-check` | Table check | database, spreadsheet, grid, data, rows, columns, sheet, excel, cells, table, check, done, success, confirmed, approved, verified |
| `table-code` | Table code | database, spreadsheet, grid, data, rows, columns, sheet, excel, cells, table, developer, programming, code, embed, coding, script |
| `table-cog` | Table cog | database, spreadsheet, grid, data, rows, columns, sheet, excel, cells, table, settings, cog, gear, configure, preferences, options |
| `table-column` | Table column | database, column, spreadsheet, grid, data, table, excel, cells, sheet, tabular |
| `table-dollar` | Table dollar | database, spreadsheet, grid, data, rows, columns, sheet, excel, cells, table, money, payment, price, cost, usd, finance, currency, dollar |
| `table-down` | Table down | database, table, download, arrow-down, sort, descending, spreadsheet, data, excel, sheet, down |
| `table-exclamation` | Table exclamation | database, spreadsheet, grid, data, rows, columns, sheet, excel, cells, table, warning, alert, error, attention, important, exclamation |
| `table-export` | Table export | database, table, export, download, spreadsheet, csv, excel, data, sheet, tabular |
| `table-heart` | Table heart | database, table, favorite, love, like, spreadsheet, data, excel, sheet, tabular, heart |
| `table-import` | Table import | database, table, import, upload, spreadsheet, csv, excel, data, sheet, tabular |
| `table-minus` | Table minus | database, table, remove, delete, subtract, spreadsheet, row, column, data, minus |
| `table-off` | Table off | database, table, spreadsheet, grid, data, disabled, inactive, excel, sheet, tabular, off |
| `table-options` | Table options | database, table, settings, options, configure, customize, spreadsheet, data, excel, sheet |
| `table-pause` | Table pause | database, spreadsheet, grid, data, rows, columns, sheet, excel, cells, table, hold, paused, wait, suspend, pause, break |
| `table-pin` | Table pin | database, spreadsheet, grid, data, rows, columns, sheet, excel, cells, table, location, marker, place, map-pin, pinned, pin, gps |
| `table-plus` | Table plus | database, table, add, insert, new, row, column, spreadsheet, data, plus |
| `table-question` | Table question | database, spreadsheet, grid, data, rows, columns, sheet, excel, cells, table, help, unknown, faq, support, ask, question |
| `table-row` | Table row | database, row, spreadsheet, grid, data, table, excel, cells, sheet, tabular |
| `table-search` | Table search | database, spreadsheet, grid, data, rows, columns, sheet, excel, cells, table, find, lookup, magnifier, search, zoom, magnifying-glass |
| `table-share` | Table share | database, table, share, send, collaborate, spreadsheet, data, excel, sheet, tabular |
| `table-shortcut` | Table shortcut | database, table, shortcut, link, sql, data, spreadsheet, excel, sheet |
| `table-spark` | Table spark | database, table, ai, sparkle, magic, auto, spreadsheet, data, smart, spark |
| `table-star` | Table star | database, spreadsheet, grid, data, rows, columns, sheet, excel, cells, table, favorite, rating, bookmark, featured, starred, star |
| `table-up` | Table up | database, spreadsheet, grid, data, rows, columns, sheet, excel, cells, table, arrow-up, upload, increase, raise, up |
| `table-x` | Table x | database, spreadsheet, grid, data, rows, columns, sheet, excel, cells, table, remove, delete, close, cancel, error, clear, x |
| `binary` | Binary | computers, code, zero, one, computer, data, bits, programming, binary |
| `binary-off` | Binary off | computers, code, zero, one, computer, data, bits, programming, disabled, binary, off |
| `binary-tree` | Binary tree | computers, hierarchy, structure, algorithm, data-structure, nodes, org-chart, graph, branching, binary, tree |
| `binary-tree-2` | Binary tree 2 | computers, hierarchy, structure, algorithm, data-structure, nodes, org-chart, graph, branching, binary, tree |
| `cloud-computing` | Cloud computing | computers, cloud-computing, server, network, hosting, data-center, saas, online, infrastructure, cloud, computing |
| `cloud-data-connection` | Cloud data connection | computers, cloud, network, connection, data, server, hosting, infrastructure, api, online, sync |
| `error-404` | Error 404 | computers, 404, error, not-found, page-not-found, missing, broken-link, http, web, status |
| `error-404-off` | Error 404 off | computers, 404, error, not-found, page-not-found, missing, broken-link, disabled, inactive, unavailable, slash, turn-off, http, web, off |
| `http-connect` | HTTP connect | computers, connect, tunnel, proxy, connection, http, api, request, method, rest, endpoint, web |
| `http-connect-off` | HTTP connect off | computers, connect, tunnel, http, api, request, method, rest, endpoint, web, disabled, off-state, unavailable, none |
| `http-delete` | HTTP delete | computers, delete, remove, destroy, crud, http, api, request, method, rest, endpoint, web |
| `http-delete-off` | HTTP delete off | computers, delete, remove, http, api, request, method, rest, endpoint, web, disabled, off-state, unavailable, none |
| `http-get` | HTTP get | computers, get, fetch, read, retrieve, download, crud, http, api, request, method, rest, endpoint, web |
| `http-get-off` | HTTP get off | computers, get, fetch, http, api, request, method, rest, endpoint, web, disabled, off-state, unavailable, none |
| `http-head` | HTTP head | computers, head, headers, metadata, http, api, request, method, rest, endpoint, web |
| `http-head-off` | HTTP head off | computers, head, headers, http, api, request, method, rest, endpoint, web, disabled, off-state, unavailable, none |
| `http-options` | HTTP options | computers, options, cors, preflight, allowed-methods, http, api, request, method, rest, endpoint, web |
| `http-options-off` | HTTP options off | computers, options, cors, http, api, request, method, rest, endpoint, web, disabled, off-state, unavailable, none |
| `http-patch` | HTTP patch | computers, patch, update, partial, modify, crud, http, api, request, method, rest, endpoint, web |
| `http-patch-off` | HTTP patch off | computers, patch, update, http, api, request, method, rest, endpoint, web, disabled, off-state, unavailable, none |
| `http-post` | HTTP post | computers, post, create, submit, send, crud, form, http, api, request, method, rest, endpoint, web |
| `http-post-off` | HTTP post off | computers, post, create, http, api, request, method, rest, endpoint, web, disabled, off-state, unavailable, none |
| `http-put` | HTTP put | computers, put, update, replace, upsert, crud, http, api, request, method, rest, endpoint, web |
| `http-put-off` | HTTP put off | computers, put, update, http, api, request, method, rest, endpoint, web, disabled, off-state, unavailable, none |
| `http-que` | HTTP que | computers, query, search, safe-method, http, api, request, method, rest, endpoint, web |
| `http-que-off` | HTTP que off | computers, query, search, http, api, request, method, rest, endpoint, web, disabled, off-state, unavailable, none |
| `http-trace` | HTTP trace | computers, trace, debug, loopback, diagnostic, http, api, request, method, rest, endpoint, web |
| `http-trace-off` | HTTP trace off | computers, trace, debug, http, api, request, method, rest, endpoint, web, disabled, off-state, unavailable, none |
| `load-balancer` | Load balancer | computers, load-balancer, server, network, traffic, distribution, scaling, cloud, infrastructure, routing |
| `network` | Network | computers, internet, connection, globe, web, world-wide, lan, wifi, online, communication, network |
| `network-off` | Network off | computers, internet, connection, offline, no-internet, disconnected, disabled, slash, network, off |
| `topology-bus` | Topology bus | computers, topology, network, bus, linear, nodes, connection, diagram, infrastructure, lan |
| `topology-complex` | Topology complex | computers, topology, network, mesh, complex, nodes, connection, diagram, infrastructure, lan |
| `topology-full` | Topology full | computers, topology, network, mesh, full-mesh, nodes, connection, diagram, infrastructure, lan, full |
| `topology-full-hierarchy` | Topology full hierarchy | computers, topology, network, hierarchy, tree, nodes, connection, diagram, infrastructure, lan, full |
| `topology-ring` | Topology ring | computers, topology, network, ring, circular, nodes, connection, diagram, infrastructure, lan |
| `topology-ring-2` | Topology ring 2 | computers, topology, network, ring, circular, nodes, connection, diagram, infrastructure, lan |
| `topology-ring-3` | Topology ring 3 | computers, topology, network, ring, circular, nodes, connection, diagram, infrastructure, lan |
| `topology-star` | Topology star | computers, topology, network, star, hub, nodes, connection, diagram, infrastructure, lan |
| `topology-star-2` | Topology star 2 | computers, topology, network, star, hub, nodes, connection, diagram, infrastructure, lan |
| `topology-star-3` | Topology star 3 | computers, topology, network, star, hub, nodes, connection, diagram, infrastructure, lan |
| `topology-star-ring` | Topology star ring | computers, topology, network, star, ring, hybrid, nodes, connection, diagram, infrastructure, lan |
| `topology-star-ring-2` | Topology star ring 2 | computers, topology, network, star, ring, hybrid, nodes, connection, diagram, infrastructure, lan |
| `topology-star-ring-3` | Topology star ring 3 | computers, topology, network, star, ring, hybrid, nodes, connection, diagram, infrastructure, lan |
| `access-point` | Access point | devices, wifi, wireless, router, hotspot, network, internet, signal, hardware, connectivity, access, point |
| `access-point-off` | Access point off | devices, wifi, wireless, router, hotspot, network, internet, signal, hardware, connectivity, disabled, no-signal, offline, disconnected, access, point, off |
| `air-conditioning` | Air conditioning | devices, ac, air-conditioner, aircon, cooling, cold, climate, hvac, temperature, home, appliance, air, conditioning |
| `air-conditioning-disabled` | Air conditioning disabled | devices, ac, air-conditioner, aircon, cooling, cold, climate, hvac, temperature, home, appliance, off, inactive, air, conditioning, disabled |
| `airpods-l` | Airpods l | devices, earbuds, earphones, headphones, left, wireless, audio, apple, bluetooth, music, airpods |
| `airpods-r` | Airpods r | devices, earbuds, earphones, headphones, right, wireless, audio, apple, bluetooth, music, airpods |
| `alarm-smoke` | Alarm smoke | devices, smoke-detector, fire-alarm, detector, sensor, fire, safety, emergency, warning |
| `antenna` | Antenna | devices, signal, broadcast, tv, radio, network, transmission, tower, wireless, reception, antenna |
| `antenna-bars-1` | Antenna bars 1 | devices, signal-strength, signal, cellular, reception, mobile, network, wireless, connection, none, weak, antenna, bars |
| `antenna-bars-2` | Antenna bars 2 | devices, signal-strength, signal, cellular, reception, mobile, network, wireless, connection, weak, low, antenna, bars |
| `antenna-bars-3` | Antenna bars 3 | devices, signal-strength, signal, cellular, reception, mobile, network, wireless, connection, medium, antenna, bars |
| `antenna-bars-4` | Antenna bars 4 | devices, signal-strength, signal, cellular, reception, mobile, network, wireless, connection, good, strong, antenna, bars |
| `antenna-bars-5` | Antenna bars 5 | devices, signal-strength, signal, cellular, reception, mobile, network, wireless, connection, full, excellent, strong, antenna, bars |
| `antenna-bars-off` | Antenna bars off | devices, signal-strength, signal, cellular, reception, mobile, network, wireless, connection, no-signal, disabled, offline, antenna, bars, off |
| `antenna-off` | Antenna off | devices, signal, broadcast, tv, radio, network, transmission, tower, wireless, reception, no-signal, disabled, offline, antenna, off |
| `battery` | Battery | devices, power, energy, charge, level, phone, mobile, empty, battery |
| `battery-1` | Battery 1 | devices, power, energy, charge, level, phone, mobile, low, battery |
| `battery-2` | Battery 2 | devices, power, energy, charge, level, phone, mobile, medium, half, battery |
| `battery-3` | Battery 3 | devices, power, energy, charge, level, phone, mobile, high, battery |
| `battery-4` | Battery 4 | devices, power, energy, charge, level, phone, mobile, full, charged, battery |
| `battery-charging` | Battery charging | devices, power, energy, charge, level, phone, mobile, plug-in, recharge, battery, charging |
| `battery-charging-2` | Battery charging 2 | devices, power, energy, charge, level, phone, mobile, plug-in, recharge, battery, charging |
| `battery-eco` | Battery eco | devices, power, energy, charge, level, phone, mobile, power-saving, low-power-mode, green, battery, eco |
| `battery-exclamation` | Battery exclamation | devices, power, energy, charge, level, phone, mobile, low-battery, warning, alert, error, battery, exclamation |
| `battery-off` | Battery off | devices, power, energy, charge, level, phone, mobile, dead, disabled, no-battery, battery, off |
| `battery-spark` | Battery spark | devices, power, energy, charge, level, phone, mobile, ai, smart, magic, sparkle, battery, spark |
| `battery-vertical` | Battery vertical | devices, power, energy, charge, level, phone, mobile, empty, battery, vertical |
| `battery-vertical-1` | Battery vertical 1 | devices, power, energy, charge, level, phone, mobile, low, battery, vertical |
| `battery-vertical-2` | Battery vertical 2 | devices, power, energy, charge, level, phone, mobile, medium, half, battery, vertical |
| `battery-vertical-3` | Battery vertical 3 | devices, power, energy, charge, level, phone, mobile, high, battery, vertical |
| `battery-vertical-4` | Battery vertical 4 | devices, power, energy, charge, level, phone, mobile, full, charged, battery, vertical |
| `battery-vertical-charging` | Battery vertical charging | devices, power, energy, charge, level, phone, mobile, plug-in, recharge, battery, vertical, charging |
| `battery-vertical-charging-2` | Battery vertical charging 2 | devices, power, energy, charge, level, phone, mobile, plug-in, recharge, battery, vertical, charging |
| `battery-vertical-eco` | Battery vertical eco | devices, power, energy, charge, level, phone, mobile, power-saving, low-power-mode, green, battery, vertical, eco |
| `battery-vertical-exclamation` | Battery vertical exclamation | devices, power, energy, charge, level, phone, mobile, low-battery, warning, alert, error, battery, vertical, exclamation |
| `battery-vertical-off` | Battery vertical off | devices, power, energy, charge, level, phone, mobile, dead, disabled, no-battery, battery, vertical, off |
| `blender` | Blender | devices, mixer, kitchen, appliance, smoothie, juice, cooking, kitchen-appliance, food-processor |
| `bluetooth` | Bluetooth | devices, wireless, connection, pairing, headphones, bt, wireless-connection, bluetooth-on, audio, pair, bluetooth |
| `bluetooth-connected` | Bluetooth connected | devices, wireless, connection, pairing, headphones, paired, pairing-complete, bluetooth, connected |
| `bluetooth-off` | Bluetooth off | devices, wireless, connection, pairing, headphones, disabled, disconnected, bluetooth, off |
| `bluetooth-x` | Bluetooth x | devices, wireless, connection, pairing, headphones, error, disconnected, failed, bluetooth |
| `broadcast` | Broadcast | devices, broadcast, signal, antenna, radio, transmission, podcast, live, wireless, streaming |
| `broadcast-off` | Broadcast off | devices, broadcast, signal, antenna, radio, transmission, podcast, live, disabled, off, unavailable, inactive, offline, no-signal |
| `browser` | Browser | devices, browser, window, web, internet, webpage, website, tab, app |
| `browser-check` | Browser check | devices, browser, window, web, internet, webpage, website, tab, check, done, success, confirmed, approved, verified, app |
| `browser-maximize` | Browser maximize | devices, browser, window, web, internet, webpage, website, tab, maximize, fullscreen, expand, enlarge, app |
| `browser-minus` | Browser minus | devices, browser, window, web, internet, webpage, website, tab, minimize, minus, remove, close-tab, app |
| `browser-off` | Browser off | devices, browser, window, web, internet, webpage, website, tab, disabled, off, unavailable, inactive, offline, app |
| `browser-plus` | Browser plus | devices, browser, window, web, internet, webpage, website, tab, add, new, create, plus, new-tab, new-window, app |
| `browser-share` | Browser share | devices, browser, window, web, internet, webpage, website, tab, share, send, forward, export, link, app |
| `browser-x` | Browser x | devices, browser, window, web, internet, webpage, website, tab, close, remove, delete, cancel, dismiss, close-tab, error, app |
| `calculator` | Calculator | devices, calculator, math, calculate, calculation, accounting, arithmetic, numbers, finance |
| `calculator-off` | Calculator off | devices, calculator, math, calculate, calculation, accounting, arithmetic, disabled, off, unavailable, inactive |
| `cardboards` | Cardboards | devices, cardboard, vr, virtual-reality, headset, goggles, google-cardboard, glasses, metaverse, cardboards |
| `cardboards-off` | Cardboards off | devices, cardboard, vr, virtual-reality, headset, goggles, disabled, off, unavailable, inactive, cardboards |
| `cell-signal-1` | Cell signal 1 | devices, signal, cell-signal, mobile-signal, reception, bars, network, cellular, weak, low, strength, phone, cell |
| `cell-signal-2` | Cell signal 2 | devices, signal, cell-signal, mobile-signal, reception, bars, network, cellular, weak, strength, phone, cell |
| `cell-signal-3` | Cell signal 3 | devices, signal, cell-signal, mobile-signal, reception, bars, network, cellular, medium, strength, phone, cell |
| `cell-signal-4` | Cell signal 4 | devices, signal, cell-signal, mobile-signal, reception, bars, network, cellular, good, strength, phone, cell |
| `cell-signal-5` | Cell signal 5 | devices, signal, cell-signal, mobile-signal, reception, bars, network, cellular, full, strong, excellent, strength, phone, cell |
| `cell-signal-off` | Cell signal off | devices, signal, cell-signal, mobile-signal, reception, bars, network, cellular, disabled, off, unavailable, inactive, no-signal, no-service, offline, strength, phone, cell |
| `cpu` | CPU | devices, cpu, processor, chip, microchip, hardware, computer, semiconductor, core, integrated-circuit |
| `cpu-2` | CPU 2 | devices, cpu, processor, chip, microchip, hardware, computer, semiconductor, core, integrated-circuit |
| `cpu-off` | CPU off | devices, cpu, processor, chip, microchip, hardware, computer, off, disabled |
| `device-3d-camera` | Device 3D camera | devices, 3d-camera, depth-camera, 3d-scanner, scanner, lidar, sensor, camera, device, hardware, 3d |
| `device-3d-lens` | Device 3D lens | devices, 3d-lens, lens, depth, 3d, camera, optics, sensor, device, hardware |
| `device-airpods` | Device airpods | devices, airpods, earbuds, earphones, headphones, wireless, apple, audio, music, bluetooth, device |
| `device-airpods-case` | Device airpods case | devices, airpods-case, airpods, earbuds, case, charging-case, apple, wireless, audio, bluetooth, device |
| `device-airtag` | Device airtag | devices, airtag, tracker, tag, find-my, locate, apple, bluetooth, lost-item, gps, device |
| `device-analytics` | Device analytics | devices, analytics, monitor, stats, statistics, chart, dashboard, reports, screen, computer, data, device |
| `device-audio-tape` | Device audio tape | devices, audio-tape, cassette, tape, mixtape, retro, music, audio, recording, record, device |
| `device-camera-phone` | Device camera phone | devices, camera-phone, smartphone, phone, mobile, camera, photo, selfie, device |
| `device-cctv` | Device cctv | devices, cctv, security-camera, surveillance, camera, monitoring, video, security, cam, device |
| `device-cctv-off` | Device cctv off | devices, cctv, security-camera, surveillance, camera, monitoring, video, off, disabled, device |
| `device-computer-camera` | Device computer camera | devices, webcam, web-camera, camera, video-call, video-conference, meeting, computer, device |
| `device-computer-camera-2` | Device computer camera 2 | devices, webcam, web-camera, camera, video-call, video-conference, meeting, computer, device |
| `device-computer-camera-off` | Device computer camera off | devices, webcam, web-camera, camera, video-off, camera-off, video-call, meeting, off, disabled, device, computer |
| `device-desktop` | Device desktop | devices, desktop, monitor, computer, screen, pc, display, workstation, device, imac |
| `device-desktop-analytics` | Device desktop analytics | devices, analytics, stats, dashboard, chart, reports, desktop, monitor, computer, screen, device |
| `device-desktop-bolt` | Device desktop bolt | devices, bolt, lightning, flash, power, charging, energy, fast, desktop, monitor, computer, screen, pc |
| `device-desktop-cancel` | Device desktop cancel | devices, cancel, stop, abort, blocked, forbidden, desktop, monitor, computer, screen, pc |
| `device-desktop-check` | Device desktop check | devices, check, done, success, confirmed, approved, tick, ok, verified, desktop, monitor, computer, screen, pc |
| `device-desktop-code` | Device desktop code | devices, code, programming, developer, coding, script, desktop, monitor, computer, screen, pc |
| `device-desktop-cog` | Device desktop cog | devices, cog, settings, gear, configuration, preferences, desktop, monitor, computer, screen, pc |
| `device-desktop-dollar` | Device desktop dollar | devices, dollar, money, price, payment, cost, finance, desktop, monitor, computer, screen, pc |
| `device-desktop-down` | Device desktop down | devices, down, download, arrow-down, decrease, desktop, monitor, computer, screen, pc |
| `device-desktop-exclamation` | Device desktop exclamation | devices, exclamation, warning, alert, error, attention, important, desktop, monitor, computer, screen, pc |
| `device-desktop-flame` | Device desktop flame | devices, desktop, monitor, computer, screen, pc, display, workstation, device, imac, flame, fire, hot, burn, heat, trending |
| `device-desktop-heart` | Device desktop heart | devices, heart, favorite, like, love, desktop, monitor, computer, screen, pc |
| `device-desktop-key` | Device desktop key | devices, desktop, monitor, computer, screen, pc, display, workstation, device, imac, key, password, access, login, security, unlock, auth |
| `device-desktop-minus` | Device desktop minus | devices, minus, remove, subtract, less, desktop, monitor, computer, screen, pc |
| `device-desktop-off` | Device desktop off | devices, desktop, monitor, computer, screen, pc, display, off, disabled, no-screen, device |
| `device-desktop-pause` | Device desktop pause | devices, pause, paused, wait, hold, desktop, monitor, computer, screen, pc |
| `device-desktop-pin` | Device desktop pin | devices, pin, location, marker, place, desktop, monitor, computer, screen, pc |
| `device-desktop-plus` | Device desktop plus | devices, plus, add, new, create, desktop, monitor, computer, screen, pc |
| `device-desktop-question` | Device desktop question | devices, question, help, faq, unknown, support, desktop, monitor, computer, screen, pc |
| `device-desktop-search` | Device desktop search | devices, search, find, magnifier, lookup, desktop, monitor, computer, screen, pc |
| `device-desktop-share` | Device desktop share | devices, share, send, export, social, desktop, monitor, computer, screen, pc |
| `device-desktop-spark` | Device desktop spark | devices, desktop, monitor, computer, screen, pc, display, workstation, device, imac, spark, sparkle, magic, shine |
| `device-desktop-star` | Device desktop star | devices, star, favorite, bookmark, rating, featured, desktop, monitor, computer, screen, pc |
| `device-desktop-up` | Device desktop up | devices, up, upload, arrow-up, increase, desktop, monitor, computer, screen, pc |
| `device-desktop-x` | Device desktop x | devices, x, close, remove, delete, cancel, error, failed, desktop, monitor, computer, screen, pc |
| `device-floppy` | Device floppy | devices, floppy, floppy-disk, save, disk, diskette, storage, file, retro, device |
| `device-gamepad` | Device gamepad | devices, gamepad, controller, game-controller, gaming, joystick, joypad, console, play, video-game, device |
| `device-gamepad-2` | Device gamepad 2 | devices, gamepad, controller, game-controller, gaming, joystick, joypad, console, play, video-game, device |
| `device-gamepad-3` | Device gamepad 3 | devices, gamepad, controller, game-controller, gaming, joystick, d-pad, console, play, video-game, device |
| `device-heart-monitor` | Device heart monitor | devices, heart-monitor, ecg, ekg, heart-rate, pulse, vital-signs, hospital, medical, health, device, heart, monitor |
| `device-imac` | Device iMac | devices, imac, mac, apple, computer, desktop, monitor, all-in-one, screen, pc, device |
| `device-imac-bolt` | Device iMac bolt | devices, bolt, lightning, flash, power, charging, energy, fast, imac, mac, apple, computer, desktop, monitor |
| `device-imac-cancel` | Device iMac cancel | devices, cancel, stop, abort, blocked, forbidden, imac, mac, apple, computer, desktop, monitor |
| `device-imac-check` | Device iMac check | devices, check, done, success, confirmed, approved, tick, ok, verified, imac, mac, apple, computer, desktop, monitor |
| `device-imac-code` | Device iMac code | devices, code, programming, developer, coding, script, imac, mac, apple, computer, desktop, monitor |
| `device-imac-cog` | Device iMac cog | devices, cog, settings, gear, configuration, preferences, imac, mac, apple, computer, desktop, monitor |
| `device-imac-dollar` | Device iMac dollar | devices, dollar, money, price, payment, cost, finance, imac, mac, apple, computer, desktop, monitor |
| `device-imac-down` | Device iMac down | devices, down, download, arrow-down, decrease, imac, mac, apple, computer, desktop, monitor |
| `device-imac-exclamation` | Device iMac exclamation | devices, exclamation, warning, alert, error, attention, important, imac, mac, apple, computer, desktop, monitor |
| `device-imac-flame` | Device iMac flame | devices, imac, mac, apple, computer, desktop, monitor, all-in-one, screen, pc, device, flame, fire, hot, burn, heat, trending |
| `device-imac-heart` | Device iMac heart | devices, heart, favorite, like, love, imac, mac, apple, computer, desktop, monitor |
| `device-imac-key` | Device iMac key | devices, imac, mac, apple, computer, desktop, monitor, all-in-one, screen, pc, device, key, password, access, login, security, unlock, auth |
| `device-imac-minus` | Device iMac minus | devices, minus, remove, subtract, less, imac, mac, apple, computer, desktop, monitor |
| `device-imac-off` | Device iMac off | devices, imac, mac, apple, computer, desktop, monitor, screen, off, disabled, device |
| `device-imac-pause` | Device iMac pause | devices, pause, paused, wait, hold, imac, mac, apple, computer, desktop, monitor |
| `device-imac-pin` | Device iMac pin | devices, pin, location, marker, place, imac, mac, apple, computer, desktop, monitor |
| `device-imac-plus` | Device iMac plus | devices, plus, add, new, create, imac, mac, apple, computer, desktop, monitor |
| `device-imac-question` | Device iMac question | devices, question, help, faq, unknown, support, imac, mac, apple, computer, desktop, monitor |
| `device-imac-search` | Device iMac search | devices, search, find, magnifier, lookup, imac, mac, apple, computer, desktop, monitor |
| `device-imac-share` | Device iMac share | devices, share, send, export, social, imac, mac, apple, computer, desktop, monitor |
| `device-imac-spark` | Device iMac spark | devices, imac, mac, apple, computer, desktop, monitor, all-in-one, screen, pc, device, spark, sparkle, magic, shine |
| `device-imac-star` | Device iMac star | devices, star, favorite, bookmark, rating, featured, imac, mac, apple, computer, desktop, monitor |
| `device-imac-up` | Device iMac up | devices, up, upload, arrow-up, increase, imac, mac, apple, computer, desktop, monitor |
| `device-imac-x` | Device iMac x | devices, x, close, remove, delete, cancel, error, failed, imac, mac, apple, computer, desktop, monitor |
| `device-ipad` | Device iPad | devices, ipad, tablet, apple, ios, mobile, device, portrait, touchscreen |
| `device-ipad-bolt` | Device iPad bolt | devices, bolt, lightning, flash, power, charging, energy, fast, ipad, tablet, apple, ios, mobile |
| `device-ipad-cancel` | Device iPad cancel | devices, cancel, stop, abort, blocked, forbidden, ipad, tablet, apple, ios, mobile, device |
| `device-ipad-check` | Device iPad check | devices, check, done, success, confirmed, approved, tick, ok, verified, ipad, tablet, apple, ios, mobile |
| `device-ipad-code` | Device iPad code | devices, code, programming, developer, coding, script, ipad, tablet, apple, ios, mobile |
| `device-ipad-cog` | Device iPad cog | devices, cog, settings, gear, configuration, preferences, ipad, tablet, apple, ios, mobile |
| `device-ipad-dollar` | Device iPad dollar | devices, dollar, money, price, payment, cost, finance, ipad, tablet, apple, ios, mobile |
| `device-ipad-down` | Device iPad down | devices, down, download, arrow-down, decrease, ipad, tablet, apple, ios, mobile |
| `device-ipad-exclamation` | Device iPad exclamation | devices, exclamation, warning, alert, error, attention, important, ipad, tablet, apple, ios, mobile |
| `device-ipad-flame` | Device iPad flame | devices, ipad, tablet, apple, ios, mobile, device, portrait, touchscreen, flame, fire, hot, burn, heat, trending |
| `device-ipad-heart` | Device iPad heart | devices, heart, favorite, like, love, ipad, tablet, apple, ios, mobile |
| `device-ipad-horizontal` | Device iPad horizontal | devices, ipad, tablet, apple, ios, mobile, landscape, horizontal, device, touchscreen |
| `device-ipad-horizontal-bolt` | Device iPad horizontal bolt | devices, bolt, lightning, flash, power, charging, energy, fast, ipad, tablet, apple, ios, landscape |
| `device-ipad-horizontal-cancel` | Device iPad horizontal cancel | devices, cancel, stop, abort, blocked, forbidden, ipad, tablet, apple, ios, landscape |
| `device-ipad-horizontal-check` | Device iPad horizontal check | devices, check, done, success, confirmed, approved, tick, ok, verified, ipad, tablet, apple, ios, landscape |
| `device-ipad-horizontal-code` | Device iPad horizontal code | devices, code, programming, developer, coding, script, ipad, tablet, apple, ios, landscape |
| `device-ipad-horizontal-cog` | Device iPad horizontal cog | devices, cog, settings, gear, configuration, preferences, ipad, tablet, apple, ios, landscape |
| `device-ipad-horizontal-dollar` | Device iPad horizontal dollar | devices, dollar, money, price, payment, cost, finance, ipad, tablet, apple, ios, landscape |
| `device-ipad-horizontal-down` | Device iPad horizontal down | devices, down, download, arrow-down, decrease, ipad, tablet, apple, ios, landscape |
| `device-ipad-horizontal-exclamation` | Device iPad horizontal exclamation | devices, exclamation, warning, alert, error, attention, important, ipad, tablet, apple, ios, landscape |
| `device-ipad-horizontal-flame` | Device iPad horizontal flame | devices, ipad, tablet, apple, ios, mobile, landscape, horizontal, device, touchscreen, flame, fire, hot, burn, heat, trending |
| `device-ipad-horizontal-heart` | Device iPad horizontal heart | devices, heart, favorite, like, love, ipad, tablet, apple, ios, landscape |
| `device-ipad-horizontal-key` | Device iPad horizontal key | devices, ipad, tablet, apple, ios, mobile, landscape, horizontal, device, touchscreen, key, password, access, login, security, unlock, auth |
| `device-ipad-horizontal-minus` | Device iPad horizontal minus | devices, minus, remove, subtract, less, ipad, tablet, apple, ios, landscape |
| `device-ipad-horizontal-off` | Device iPad horizontal off | devices, ipad, tablet, apple, ios, landscape, horizontal, off, disabled, device |
| `device-ipad-horizontal-pause` | Device iPad horizontal pause | devices, pause, paused, wait, hold, ipad, tablet, apple, ios, landscape |
| `device-ipad-horizontal-pin` | Device iPad horizontal pin | devices, pin, location, marker, place, ipad, tablet, apple, ios, landscape |
| `device-ipad-horizontal-plus` | Device iPad horizontal plus | devices, plus, add, new, create, ipad, tablet, apple, ios, landscape |
| `device-ipad-horizontal-question` | Device iPad horizontal question | devices, question, help, faq, unknown, support, ipad, tablet, apple, ios, landscape |
| `device-ipad-horizontal-search` | Device iPad horizontal search | devices, search, find, magnifier, lookup, ipad, tablet, apple, ios, landscape |
| `device-ipad-horizontal-share` | Device iPad horizontal share | devices, share, send, export, social, ipad, tablet, apple, ios, landscape |
| `device-ipad-horizontal-spark` | Device iPad horizontal spark | devices, ipad, tablet, apple, ios, mobile, landscape, horizontal, device, touchscreen, spark, sparkle, magic, shine |
| `device-ipad-horizontal-star` | Device iPad horizontal star | devices, star, favorite, bookmark, rating, featured, ipad, tablet, apple, ios, landscape, device |
| `device-ipad-horizontal-up` | Device iPad horizontal up | devices, ipad, tablet, landscape, upload, arrow-up, increase, raise, apple, ios, device, send |
| `device-ipad-horizontal-x` | Device iPad horizontal x | devices, ipad, tablet, landscape, close, delete, remove, cancel, apple, ios, device, clear, error |
| `device-ipad-key` | Device iPad key | devices, ipad, tablet, apple, ios, mobile, device, portrait, touchscreen, key, password, access, login, security, unlock, auth |
| `device-ipad-minus` | Device iPad minus | devices, ipad, tablet, apple, remove, subtract, delete, reduce, ios, device, mobile, less |
| `device-ipad-off` | Device iPad off | devices, ipad, tablet, apple, ios, device, mobile, disabled, inactive, unavailable, slash, turn-off, off |
| `device-ipad-pause` | Device iPad pause | devices, ipad, tablet, apple, paused, hold, suspend, wait, ios, device, mobile, break |
| `device-ipad-pin` | Device iPad pin | devices, ipad, tablet, apple, location, map-pin, marker, place, ios, device, mobile, gps, geolocation |
| `device-ipad-plus` | Device iPad plus | devices, ipad, tablet, apple, add, new, create, insert, ios, device, mobile, more |
| `device-ipad-question` | Device iPad question | devices, ipad, tablet, apple, help, faq, support, unknown, ios, device, mobile, info, ask |
| `device-ipad-search` | Device iPad search | devices, ipad, tablet, apple, find, magnifier, magnifying-glass, lookup, ios, device, mobile, zoom, query |
| `device-ipad-share` | Device iPad share | devices, ipad, tablet, apple, send, forward, export, social, ios, device, mobile, distribute |
| `device-ipad-spark` | Device iPad spark | devices, ipad, tablet, apple, ios, mobile, device, portrait, touchscreen, spark, sparkle, magic, shine |
| `device-ipad-star` | Device iPad star | devices, ipad, tablet, apple, favorite, favourite, bookmark, rating, ios, device, mobile, featured, starred |
| `device-ipad-up` | Device iPad up | devices, ipad, tablet, apple, upload, arrow-up, increase, raise, ios, device, mobile, send |
| `device-ipad-x` | Device iPad x | devices, ipad, tablet, apple, close, delete, remove, cancel, ios, device, mobile, clear, error |
| `device-landline-phone` | Device landline phone | devices, telephone, landline, desk-phone, office-phone, call, handset, receiver, contact, communication, device, phone |
| `device-laptop` | Device laptop | devices, laptop, notebook, macbook, computer, pc, portable, workstation, screen, device |
| `device-laptop-off` | Device laptop off | devices, laptop, notebook, macbook, computer, pc, portable, disabled, inactive, unavailable, slash, turn-off, workstation, screen, device, off |
| `device-mobile` | Device mobile | devices, phone, smartphone, iphone, android, cellphone, cell-phone, mobile-phone, handset, device, app, mobile |
| `device-mobile-bolt` | Device mobile bolt | devices, phone, smartphone, iphone, lightning, flash, energy, power, android, cellphone, device, charge, electric, fast |
| `device-mobile-cancel` | Device mobile cancel | devices, phone, smartphone, iphone, cancel, stop, abort, block, android, cellphone, device, denied, forbidden |
| `device-mobile-charging` | Device mobile charging | devices, charging, charge, battery, phone, smartphone, iphone, power, wireless-charging, cable, device, mobile |
| `device-mobile-check` | Device mobile check | devices, phone, smartphone, iphone, done, success, confirmed, approved, android, cellphone, device, verified, tick, checkmark, ok |
| `device-mobile-code` | Device mobile code | devices, phone, smartphone, iphone, code, programming, developer, coding, android, cellphone, device, html, embed |
| `device-mobile-cog` | Device mobile cog | devices, phone, smartphone, iphone, settings, gear, config, configuration, android, cellphone, device, preferences, options |
| `device-mobile-dollar` | Device mobile dollar | devices, phone, smartphone, iphone, money, price, payment, cost, android, cellphone, device, currency, usd, finance |
| `device-mobile-down` | Device mobile down | devices, phone, smartphone, iphone, download, arrow-down, decrease, lower, android, cellphone, device, receive |
| `device-mobile-exclamation` | Device mobile exclamation | devices, phone, smartphone, iphone, warning, alert, error, attention, android, cellphone, device, important, caution |
| `device-mobile-flame` | Device mobile flame | devices, phone, smartphone, iphone, android, cellphone, cell-phone, mobile-phone, handset, device, app, mobile, flame, fire, hot, burn, heat, trending |
| `device-mobile-heart` | Device mobile heart | devices, phone, smartphone, iphone, love, like, favorite, favourite, android, cellphone, device |
| `device-mobile-key` | Device mobile key | devices, phone, smartphone, iphone, android, cellphone, cell-phone, mobile-phone, handset, device, app, mobile, key, password, access, login, security, unlock, auth |
| `device-mobile-message` | Device mobile message | devices, sms, text-message, message, chat, notification, phone, smartphone, iphone, texting, mms, device, mobile |
| `device-mobile-minus` | Device mobile minus | devices, phone, smartphone, iphone, remove, subtract, delete, reduce, android, cellphone, device, less |
| `device-mobile-off` | Device mobile off | devices, phone, smartphone, iphone, android, cellphone, device, disabled, inactive, unavailable, slash, turn-off, mobile, off |
| `device-mobile-pause` | Device mobile pause | devices, phone, smartphone, iphone, paused, hold, suspend, wait, android, cellphone, device, break |
| `device-mobile-pin` | Device mobile pin | devices, phone, smartphone, iphone, location, map-pin, marker, place, android, cellphone, device, gps, geolocation |
| `device-mobile-plus` | Device mobile plus | devices, phone, smartphone, iphone, add, new, create, insert, android, cellphone, device, more |
| `device-mobile-question` | Device mobile question | devices, phone, smartphone, iphone, help, faq, support, unknown, android, cellphone, device, info, ask |
| `device-mobile-rotated` | Device mobile rotated | devices, landscape, rotate, horizontal, phone, smartphone, iphone, orientation, cellphone, device, mobile, rotated |
| `device-mobile-search` | Device mobile search | devices, phone, smartphone, iphone, find, magnifier, magnifying-glass, lookup, android, cellphone, device, zoom, query |
| `device-mobile-share` | Device mobile share | devices, phone, smartphone, iphone, send, forward, export, social, android, cellphone, device, distribute |
| `device-mobile-spark` | Device mobile spark | devices, phone, smartphone, iphone, android, cellphone, cell-phone, mobile-phone, handset, device, app, mobile, spark, sparkle, magic, shine |
| `device-mobile-star` | Device mobile star | devices, phone, smartphone, iphone, favorite, favourite, bookmark, rating, android, cellphone, device, featured, starred |
| `device-mobile-up` | Device mobile up | devices, phone, smartphone, iphone, upload, arrow-up, increase, raise, android, cellphone, device, send |
| `device-mobile-vibration` | Device mobile vibration | devices, vibrate, vibration, silent, ringing, buzz, phone, smartphone, iphone, call, notification, device, mobile |
| `device-mobile-x` | Device mobile x | devices, phone, smartphone, iphone, close, delete, remove, cancel, android, cellphone, device, clear, error |
| `device-nintendo` | Device nintendo | devices, nintendo-switch, switch, console, game-console, gaming, handheld, controller, gamepad, video-game, device, nintendo |
| `device-nintendo-off` | Device nintendo off | devices, nintendo-switch, switch, console, game-console, gaming, handheld, disabled, inactive, unavailable, slash, turn-off, controller, gamepad, device, nintendo, off |
| `device-projector` | Device projector | devices, projector, presentation, beamer, cinema, screening, slides, meeting, movie, display, device |
| `device-remote` | Device remote | devices, remote-control, remote, tv, television, controller, channel, clicker, home, device |
| `device-screen` | Device screen | devices, screen, display, monitor, broken-screen, cracked, damaged, repair, defect, device |
| `device-sd-card` | Device SD card | devices, sd-card, memory-card, microsd, storage, flash, camera, memory, data, card, device, sd |
| `device-sim` | Device SIM | devices, sim-card, sim, esim, mobile, carrier, network, phone, card, cellular, device |
| `device-sim-1` | Device SIM 1 | devices, sim-card, sim, sim-1, dual-sim, first, mobile, carrier, phone, cellular, device |
| `device-sim-2` | Device SIM 2 | devices, sim-card, sim, sim-2, dual-sim, second, mobile, carrier, phone, cellular, device |
| `device-sim-3` | Device SIM 3 | devices, sim-card, sim, sim-3, third, mobile, carrier, phone, cellular, device |
| `device-speaker` | Device speaker | devices, speaker, loudspeaker, audio, sound, music, stereo, hifi, subwoofer, volume, device |
| `device-speaker-off` | Device speaker off | devices, speaker, loudspeaker, audio, sound, music, stereo, disabled, inactive, unavailable, slash, turn-off, hifi, subwoofer, device, off |
| `device-tablet` | Device tablet | devices, tablet, ipad, android, touchscreen, e-reader, kindle, portable, mobile, device |
| `device-tablet-bolt` | Device tablet bolt | devices, tablet, ipad, android, lightning, flash, energy, power, touchscreen, device, mobile, charge, electric, fast |
| `device-tablet-cancel` | Device tablet cancel | devices, tablet, ipad, android, cancel, stop, abort, block, touchscreen, device, mobile, denied, forbidden |
| `device-tablet-check` | Device tablet check | devices, tablet, ipad, android, done, success, confirmed, approved, touchscreen, device, mobile, verified, tick, checkmark, ok |
| `device-tablet-code` | Device tablet code | devices, tablet, ipad, android, code, programming, developer, coding, touchscreen, device, mobile, html, embed |
| `device-tablet-cog` | Device tablet cog | devices, tablet, ipad, android, settings, gear, config, configuration, touchscreen, device, mobile, preferences, options |
| `device-tablet-dollar` | Device tablet dollar | devices, tablet, ipad, android, money, price, payment, cost, touchscreen, device, mobile, currency, usd, finance |
| `device-tablet-down` | Device tablet down | devices, tablet, ipad, android, download, arrow-down, decrease, lower, touchscreen, device, mobile, receive |
| `device-tablet-exclamation` | Device tablet exclamation | devices, tablet, ipad, android, warning, alert, error, attention, touchscreen, device, mobile, important, caution |
| `device-tablet-flame` | Device tablet flame | devices, tablet, ipad, android, touchscreen, e-reader, kindle, portable, mobile, device, flame, fire, hot, burn, heat, trending |
| `device-tablet-heart` | Device tablet heart | devices, tablet, ipad, android, love, like, favorite, favourite, touchscreen, device, mobile |
| `device-tablet-key` | Device tablet key | devices, tablet, ipad, android, touchscreen, e-reader, kindle, portable, mobile, device, key, password, access, login, security, unlock, auth |
| `device-tablet-minus` | Device tablet minus | devices, tablet, ipad, android, remove, subtract, delete, reduce, touchscreen, device, mobile, less |
| `device-tablet-off` | Device tablet off | devices, tablet, ipad, android, touchscreen, device, mobile, disabled, inactive, unavailable, slash, turn-off, off |
| `device-tablet-pause` | Device tablet pause | devices, tablet, ipad, android, paused, hold, suspend, wait, touchscreen, device, mobile, break |
| `device-tablet-pin` | Device tablet pin | devices, tablet, ipad, android, location, map-pin, marker, place, touchscreen, device, mobile, gps, geolocation |
| `device-tablet-plus` | Device tablet plus | devices, tablet, ipad, android, add, new, create, insert, touchscreen, device, mobile, more |
| `device-tablet-question` | Device tablet question | devices, tablet, ipad, android, help, faq, support, unknown, touchscreen, device, mobile, info, ask |
| `device-tablet-search` | Device tablet search | devices, tablet, ipad, android, find, magnifier, magnifying-glass, lookup, touchscreen, device, mobile, zoom, query |
| `device-tablet-share` | Device tablet share | devices, tablet, ipad, android, send, forward, export, social, touchscreen, device, mobile, distribute |
| `device-tablet-spark` | Device tablet spark | devices, tablet, ipad, android, touchscreen, e-reader, kindle, portable, mobile, device, spark, sparkle, magic, shine |
| `device-tablet-star` | Device tablet star | devices, tablet, ipad, android, favorite, favourite, bookmark, rating, touchscreen, device, mobile, featured, starred |
| `device-tablet-up` | Device tablet up | devices, tablet, ipad, android, upload, arrow-up, increase, raise, touchscreen, device, mobile, send |
| `device-tablet-x` | Device tablet x | devices, tablet, ipad, android, close, delete, remove, cancel, touchscreen, device, mobile, clear, error |
| `device-tv` | Device TV | devices, tv, television, smart-tv, screen, display, monitor, video, movie, streaming, device |
| `device-tv-off` | Device TV off | devices, tv, television, smart-tv, screen, display, monitor, disabled, inactive, unavailable, slash, turn-off, video, movie, device, off |
| `device-tv-old` | Device TV old | devices, tv, television, old-tv, retro, vintage, crt, antenna, broadcast, video, screen, device, old |
| `device-unknown` | Device unknown | devices, unknown-device, unrecognized, unidentified, question, help, missing, device, hardware, undefined |
| `device-usb` | Device USB | devices, usb, usb-stick, flash-drive, pendrive, thumb-drive, memory-stick, storage, port, plug, connector |
| `device-vision-pro` | Device vision pro | devices, apple-vision-pro, vision-pro, vr, ar, headset, mixed-reality, virtual-reality, augmented-reality, goggles, apple, spatial-computing |
| `device-vision-pro-wifi` | Device vision pro Wi-Fi | devices, apple-vision-pro, vision-pro, vr, ar, headset, mixed-reality, wifi, wireless, connected, network, virtual-reality |
| `device-watch` | Device watch | devices, smartwatch, watch, wristwatch, apple-watch, wearable, fitness-tracker, time, clock, device |
| `device-watch-bolt` | Device watch bolt | devices, smartwatch, wearable, apple-watch, lightning, flash, energy, power, wristwatch, device, fitness-tracker, charge, electric, fast |
| `device-watch-cancel` | Device watch cancel | devices, smartwatch, wearable, apple-watch, cancel, stop, abort, block, wristwatch, device, fitness-tracker, denied, forbidden |
| `device-watch-check` | Device watch check | devices, smartwatch, wearable, apple-watch, done, success, confirmed, approved, wristwatch, device, fitness-tracker, verified, tick, checkmark, ok |
| `device-watch-code` | Device watch code | devices, smartwatch, wearable, apple-watch, code, programming, developer, coding, wristwatch, device, fitness-tracker, html, embed |
| `device-watch-cog` | Device watch cog | devices, smartwatch, wearable, apple-watch, settings, gear, config, configuration, wristwatch, device, fitness-tracker, preferences, options |
| `device-watch-dollar` | Device watch dollar | devices, smartwatch, wearable, apple-watch, money, price, payment, cost, wristwatch, device, fitness-tracker, currency, usd, finance |
| `device-watch-down` | Device watch down | devices, smartwatch, wearable, apple-watch, download, arrow-down, decrease, lower, wristwatch, device, fitness-tracker, receive |
| `device-watch-exclamation` | Device watch exclamation | devices, smartwatch, wearable, apple-watch, warning, alert, error, attention, wristwatch, device, fitness-tracker, important, caution |
| `device-watch-flame` | Device watch flame | devices, smartwatch, watch, wristwatch, apple-watch, wearable, fitness-tracker, time, clock, device, flame, fire, hot, burn, heat, trending |
| `device-watch-heart` | Device watch heart | devices, smartwatch, heart-rate, pulse, health, fitness, fitness-tracker, bpm, wearable, cardio, apple-watch |
| `device-watch-key` | Device watch key | devices, smartwatch, watch, wristwatch, apple-watch, wearable, fitness-tracker, time, clock, device, key, password, access, login, security, unlock, auth |
| `device-watch-minus` | Device watch minus | devices, smartwatch, wearable, apple-watch, remove, subtract, delete, reduce, wristwatch, device, fitness-tracker, less |
| `device-watch-off` | Device watch off | devices, smartwatch, wearable, apple-watch, wristwatch, device, fitness-tracker, disabled, inactive, unavailable, slash, turn-off, watch, off |
| `device-watch-pause` | Device watch pause | devices, smartwatch, wearable, apple-watch, paused, hold, suspend, wait, wristwatch, device, fitness-tracker, break |
| `device-watch-pin` | Device watch pin | devices, smartwatch, wearable, apple-watch, location, map-pin, marker, place, wristwatch, device, fitness-tracker, gps, geolocation |
| `device-watch-plus` | Device watch plus | devices, smartwatch, wearable, apple-watch, add, new, create, insert, wristwatch, device, fitness-tracker, more |
| `device-watch-question` | Device watch question | devices, smartwatch, wearable, apple-watch, help, faq, support, unknown, wristwatch, device, fitness-tracker, info, ask |
| `device-watch-search` | Device watch search | devices, smartwatch, wearable, apple-watch, find, magnifier, magnifying-glass, lookup, wristwatch, device, fitness-tracker, zoom, query |
| `device-watch-share` | Device watch share | devices, smartwatch, wearable, apple-watch, send, forward, export, social, wristwatch, device, fitness-tracker, distribute |
| `device-watch-spark` | Device watch spark | devices, smartwatch, watch, wristwatch, apple-watch, wearable, fitness-tracker, time, clock, device, spark, sparkle, magic, shine |
| `device-watch-star` | Device watch star | devices, smartwatch, wearable, apple-watch, favorite, favourite, bookmark, rating, wristwatch, device, fitness-tracker, featured, starred |
| `device-watch-stats` | Device watch stats | devices, smartwatch, fitness-tracker, activity, stats, steps, health, wearable, pulse, chart, apple-watch, device, watch |
| `device-watch-stats-2` | Device watch stats 2 | devices, smartwatch, fitness-tracker, activity, stats, steps, health, wearable, pulse, chart, apple-watch, device, watch |
| `device-watch-up` | Device watch up | devices, smartwatch, wearable, apple-watch, upload, arrow-up, increase, raise, wristwatch, device, fitness-tracker, send |
| `device-watch-x` | Device watch x | devices, smartwatch, wearable, apple-watch, close, delete, remove, cancel, wristwatch, device, fitness-tracker, clear, error |
| `device-workstation` | Device workstation | devices, workstation, desk, office, desktop, computer, monitor, workspace, workplace, setup, remote-work |
| `devices` | Devices | devices, responsive, multi-device, cross-platform, computer, laptop, phone, tablet, desktop, mobile |
| `devices-2` | Devices 2 | devices, desktop, computer, monitor, keyboard, phone, responsive, multi-device, pc, workstation |
| `devices-bolt` | Devices bolt | devices, responsive, multi-device, computer, lightning, flash, energy, power, laptop, phone, tablet, desktop, charge, electric, fast |
| `devices-cancel` | Devices cancel | devices, responsive, multi-device, computer, cancel, stop, abort, block, laptop, phone, tablet, desktop, denied, forbidden |
| `devices-check` | Devices check | devices, responsive, multi-device, computer, done, success, confirmed, approved, laptop, phone, tablet, desktop, verified, tick, checkmark, ok |
| `devices-code` | Devices code | devices, responsive, multi-device, computer, code, programming, developer, coding, laptop, phone, tablet, desktop, html, embed |
| `devices-cog` | Devices cog | devices, responsive, multi-device, computer, settings, gear, config, configuration, laptop, phone, tablet, desktop, preferences, options |
| `devices-dollar` | Devices dollar | devices, responsive, multi-device, computer, money, price, payment, cost, laptop, phone, tablet, desktop, currency, usd, finance |
| `devices-down` | Devices down | devices, responsive, multi-device, computer, download, arrow-down, decrease, lower, laptop, phone, tablet, desktop, receive |
| `devices-exclamation` | Devices exclamation | devices, responsive, multi-device, computer, warning, alert, error, attention, laptop, phone, tablet, desktop, important, caution |
| `devices-flame` | Devices flame | devices, responsive, multi-device, cross-platform, computer, laptop, phone, tablet, desktop, mobile, flame, fire, hot, burn, heat, trending |
| `devices-heart` | Devices heart | devices, responsive, multi-device, computer, love, like, favorite, favourite, laptop, phone, tablet, desktop |
| `devices-key` | Devices key | devices, responsive, multi-device, cross-platform, computer, laptop, phone, tablet, desktop, mobile, key, password, access, login, security, unlock, auth |
| `devices-minus` | Devices minus | devices, responsive, multi-device, computer, remove, subtract, delete, reduce, laptop, phone, tablet, desktop, less |
| `devices-off` | Devices off | devices, responsive, multi-device, computer, laptop, phone, tablet, disabled, inactive, unavailable, slash, turn-off, off |
| `devices-pause` | Devices pause | devices, responsive, multi-device, computer, paused, hold, suspend, wait, laptop, phone, tablet, desktop, break |
| `devices-pc` | Devices PC | devices, pc, desktop, computer, tower, monitor, keyboard, workstation, hardware |
| `devices-pc-off` | Devices PC off | devices, pc, desktop, computer, tower, monitor, keyboard, disabled, inactive, unavailable, slash, turn-off, workstation, off |
| `devices-pin` | Devices pin | devices, responsive, multi-device, computer, location, map-pin, marker, place, laptop, phone, tablet, desktop, gps, geolocation |
| `devices-plus` | Devices plus | devices, responsive, multi-device, computer, add, new, create, insert, laptop, phone, tablet, desktop, more |
| `devices-question` | Devices question | devices, responsive, multi-device, computer, help, faq, support, unknown, laptop, phone, tablet, desktop, info, ask |
| `devices-search` | Devices search | devices, responsive, multi-device, computer, find, magnifier, magnifying-glass, lookup, laptop, phone, tablet, desktop, zoom, query |
| `devices-share` | Devices share | devices, responsive, multi-device, computer, send, forward, export, social, laptop, phone, tablet, desktop, distribute |
| `devices-spark` | Devices spark | devices, responsive, multi-device, cross-platform, computer, laptop, phone, tablet, desktop, mobile, spark, sparkle, magic, shine |
| `devices-star` | Devices star | devices, responsive, multi-device, computer, favorite, favourite, bookmark, rating, laptop, phone, tablet, desktop, featured, starred |
| `devices-up` | Devices up | devices, responsive, multi-device, computer, upload, arrow-up, increase, raise, laptop, phone, tablet, desktop, send |
| `devices-x` | Devices x | devices, responsive, multi-device, computer, close, delete, remove, cancel, laptop, phone, tablet, desktop, clear, error |
| `dialpad` | Dialpad | devices, dialpad, keypad, numpad, dial, phone, call, numbers, keyboard, pin-code, telephone |
| `dialpad-off` | Dialpad off | devices, dialpad, keypad, numpad, dial, phone, call, disabled, inactive, unavailable, slash, turn-off, numbers, keyboard, off |
| `disc` | Disc | devices, cd, dvd, disc, disk, compact-disc, album, music, media, optical, vinyl |
| `disc-off` | Disc off | devices, cd, dvd, disc, disk, compact-disc, album, disabled, inactive, unavailable, slash, turn-off, music, media, off |
| `dual-screen` | Dual screen | devices, dual-screen, two-monitors, multi-monitor, second-screen, display, monitor, split-screen, extend, multitasking, screen |
| `earphone-bluetooth` | Earphone bluetooth | devices, earbuds, earphones, airpods, bluetooth, wireless, headphones, audio, music, in-ear, earphone |
| `fridge` | Fridge | devices, fridge, refrigerator, freezer, kitchen, appliance, cold, food, cooler, home |
| `fridge-off` | Fridge off | devices, fridge, refrigerator, freezer, kitchen, appliance, cold, disabled, inactive, unavailable, slash, turn-off, food, cooler, off |
| `gpu` | GPU | devices, gpu, graphics-card, video-card, nvidia, gaming, rendering, hardware, computer, ai, cuda |
| `gpu-2` | GPU 2 | devices, gpu, graphics-processor, chip, processor, nvidia, gaming, rendering, hardware, ai, accelerator |
| `hammer-drill` | Hammer drill | devices, drill, hammer-drill, power-tool, electric-drill, tool, construction, diy, repair, hardware, hammer |
| `keyboard` | Keyboard | devices, keyboard, typing, input, keys, computer, hardware, device, type |
| `keyboard-hide` | Keyboard hide | devices, keyboard, hide, hide-keyboard, dismiss, collapse, typing, input |
| `keyboard-off` | Keyboard off | devices, keyboard, typing, input, computer, disabled, off-state, unavailable, off |
| `keyboard-show` | Keyboard show | devices, keyboard, show, show-keyboard, open, expand, typing, input |
| `lawn-mower` | Lawn mower | devices, lawn-mower, mower, grass, lawn, garden, yard, mowing, gardening |
| `memory` | Memory | devices, ram, chip, memory-card, hardware, processor, computer, sd-card, storage, microchip |
| `mouse` | Mouse | devices, computer-mouse, pointer, click, cursor, peripheral, device, scroll, mouse |
| `mouse-2` | Mouse 2 | devices, computer-mouse, pointer, click, cursor, peripheral, device, scroll, mouse |
| `mouse-off` | Mouse off | devices, computer-mouse, pointer, click, cursor, disabled, slash, peripheral, device, inactive, mouse, off |
| `nfc` | NFC | devices, contactless, tap, payment, near-field-communication, rfid, wireless, card, nfc |
| `nfc-off` | NFC off | devices, contactless, tap, payment, rfid, wireless, disabled, slash, nfc, off |
| `phone` | Phone | devices, call, telephone, contact, dial, mobile, handset, ring, support, hotline, phone |
| `phone-call` | Phone call | devices, calling, call, ringing, telephone, contact, dial, handset, sound, active-call, phone |
| `phone-calling` | Phone calling | devices, calling, call, in-progress, dialing, telephone, contact, handset, active-call, phone |
| `phone-check` | Phone check | devices, call-accepted, call, telephone, contact, dial, mobile, handset, done, success, confirmed, approved, verified, tick, phone, check |
| `phone-incoming` | Phone incoming | devices, incoming-call, receive, call, telephone, inbound, arrow, handset, ringing, phone, incoming |
| `phone-off` | Phone off | devices, no-calls, muted, call, telephone, contact, dial, mobile, handset, disabled, inactive, slash, crossed-out, phone, off |
| `phone-outgoing` | Phone outgoing | devices, outgoing-call, call, telephone, outbound, arrow, dial, handset, phone, outgoing |
| `phone-pause` | Phone pause | devices, on-hold, call, telephone, contact, dial, mobile, handset, paused, hold, wait, suspend, phone, pause |
| `phone-pin` | Phone pin | devices, call, telephone, contact, dial, mobile, handset, ring, support, hotline, phone, location, marker, place, map-pin, pinned, pin, gps |
| `phone-plus` | Phone plus | devices, add-contact, new-call, call, telephone, contact, dial, mobile, handset, add, new, create, insert, phone, plus |
| `phone-spark` | Phone spark | devices, ai-call, voice-assistant, call, telephone, contact, dial, mobile, handset, ai, magic, generate, sparkles, assistant, phone, spark |
| `phone-x` | Phone x | devices, missed-call, declined, call, telephone, contact, dial, mobile, handset, close, delete, remove, cancel, clear, phone |
| `playstation-circle` | Playstation circle | devices, playstation, ps, controller, gamepad, button, circle, console, gaming, sony |
| `playstation-square` | Playstation square | devices, playstation, ps, controller, gamepad, button, square, console, gaming, sony |
| `playstation-triangle` | Playstation triangle | devices, playstation, ps, controller, gamepad, button, triangle, console, gaming, sony |
| `playstation-x` | Playstation x | devices, playstation, ps, controller, gamepad, button, cross, x, console, gaming, sony |
| `plug` | Plug | devices, power-plug, electricity, power, socket, outlet, charger, connect, connection, electric, cable, plug |
| `plug-connected` | Plug connected | devices, connected, plugged-in, plugin, connection, integration, link, power, socket, cable, online, plug |
| `plug-connected-x` | Plug connected x | devices, disconnected, unplugged, disconnect, connection-error, offline, unlink, plug, cable, power, connected |
| `plug-off` | Plug off | devices, unplug, unplugged, no-power, power-off, disconnected, electricity, plug, disabled, unavailable, inactive, hidden, off |
| `plug-x` | Plug x | devices, unplug, disconnect, electricity, power, socket, plug, charging-off, error, remove |
| `power` | Power | devices, power-button, power-off, on-off, shutdown, turn-off, turn-on, switch, standby, restart, toggle, power |
| `printer` | Printer | devices, print, printing, paper, office, fax, device, document, hardcopy, printer |
| `printer-off` | Printer off | devices, print, printer, printing, no-print, fax, unavailable, paper, disabled, inactive, hidden, off |
| `qrcode` | Qrcode | devices, qr-code, qr, barcode, scan, scanner, code, link, payment, ticket, qrcode |
| `qrcode-off` | Qrcode off | devices, qr-code, qr, barcode, scan, code, unavailable, scanner, disabled, inactive, hidden, qrcode, off |
| `remote-control` | Remote control | devices, remote, tv, television, controller, device, infrared, buttons, control |
| `router` | Router | devices, wifi, wireless, modem, internet, network, access-point, lan, router |
| `router-off` | Router off | devices, wifi, wireless, modem, internet, network, offline, access-point, disabled, unavailable, inactive, hidden, router, off |
| `screen-share` | Screen share | devices, screen-sharing, share-screen, cast, airplay, mirroring, presentation, monitor, stream, screen, share |
| `screen-share-off` | Screen share off | devices, stop-sharing, screen-sharing, share-screen, cast, airplay, mirroring, presentation, disabled, unavailable, inactive, hidden, screen, share, off |
| `server` | Server | devices, database, hosting, datacenter, backend, storage, rack, cloud, server |
| `server-2` | Server 2 | devices, database, hosting, datacenter, backend, storage, rack, cloud, server |
| `server-bolt` | Server bolt | devices, database, hosting, datacenter, lightning, flash, power, energy, fast, backend, storage, rack, server, bolt |
| `server-cog` | Server cog | devices, database, hosting, datacenter, settings, gear, configuration, preferences, backend, storage, rack, server, cog |
| `server-off` | Server off | devices, database, hosting, datacenter, offline, down, disabled, unavailable, backend, storage, rack, server, off |
| `server-spark` | Server spark | devices, database, hosting, datacenter, ai, magic, sparkle, smart, backend, storage, rack, server, spark |
| `shredder` | Shredder | devices, paper-shredder, shred, destroy, delete, confidential, document, office, shredder |
| `signal-2g` | Signal 2g | devices, 2g, mobile-network, cellular, signal, network, connection, mobile-data |
| `signal-3g` | Signal 3g | devices, 3g, mobile-network, cellular, signal, network, connection, mobile-data |
| `signal-4g` | Signal 4g | devices, 4g, mobile-network, cellular, signal, network, connection, mobile-data |
| `signal-4g-plus` | Signal 4g plus | devices, 4g-plus, 4g, lte-advanced, mobile-network, cellular, signal, network, connection, mobile-data, plus |
| `signal-5g` | Signal 5g | devices, 5g, mobile-network, cellular, signal, network, connection, mobile-data |
| `signal-6g` | Signal 6g | devices, 6g, mobile-network, cellular, signal, network, connection, mobile-data |
| `signal-e` | Signal e | devices, edge, e, 2g, mobile-network, cellular, signal, network, connection, mobile-data |
| `signal-g` | Signal g | devices, gprs, g, 2g, mobile-network, cellular, signal, network, connection, mobile-data |
| `signal-h` | Signal h | devices, hspa, h, 3g, mobile-network, cellular, signal, network, connection, mobile-data |
| `signal-h-plus` | Signal h plus | devices, hspa-plus, h-plus, 3g, mobile-network, cellular, signal, network, connection, mobile-data |
| `signal-lte` | Signal lte | devices, lte, mobile-network, cellular, signal, network, connection, mobile-data |
| `usb` | USB | devices, usb, plug, connector, cable, port, device, flash-drive, usb-port |
| `viewport-narrow` | Viewport narrow | devices, viewport, narrow, shrink, width, compress, collapse, responsive, arrows |
| `viewport-wide` | Viewport wide | devices, viewport, wide, expand, width, stretch, responsive, arrows, screen |
| `vinyl` | Vinyl | devices, vinyl, record, lp, music, disc, turntable, dj, album |
| `wash-machine` | Wash machine | devices, washing-machine, washer, laundry, appliance, clothes, laundry-symbol, garment, textile, washing, wash, machine |
| `wifi` | Wi-Fi | devices, wifi, wi-fi, wireless, internet, network, signal, connection, hotspot |
| `wifi-0` | Wi-Fi 0 | devices, wifi, wi-fi, wireless, signal-strength, weak, network, connection, hotspot |
| `wifi-1` | Wi-Fi 1 | devices, wifi, wi-fi, wireless, signal-strength, low, network, connection, hotspot |
| `wifi-2` | Wi-Fi 2 | devices, wifi, wi-fi, wireless, signal-strength, medium, network, connection, hotspot |
| `wifi-off` | Wi-Fi off | devices, wifi, wi-fi, wireless, offline, no-internet, disconnected, disabled, hotspot, off |
| `xbox-a` | Xbox a | devices, xbox, controller, gamepad, button, game, console, a, microsoft |
| `xbox-b` | Xbox b | devices, xbox, controller, gamepad, button, game, console, b, microsoft |
| `xbox-x` | Xbox x | devices, xbox, controller, gamepad, button, game, console, x, microsoft |
| `xbox-y` | Xbox y | devices, xbox, controller, gamepad, button, game, console, y, microsoft |
| `ad-circle` | Ad circle | system, advertisement, advert, advertising, marketing, commercial, promotion, sponsored, ads, billboard, round, ad, circle |
| `ad-circle-off` | Ad circle off | system, advertisement, advert, advertising, marketing, commercial, promotion, sponsored, ads, billboard, ad-block, disabled, inactive, circle, off |
| `adjustments` | Adjustments | system, settings, sliders, equalizer, controls, filter, options, tune, preferences, mixer, configure, adjustments |
| `adjustments-alt` | Adjustments alt | system, settings, sliders, equalizer, controls, filter, options, tune, preferences, mixer, configure, adjustments, alt |
| `adjustments-bolt` | Adjustments bolt | system, settings, sliders, controls, filter, options, preferences, tune, flash, lightning, power, energy, fast, quick |
| `adjustments-cancel` | Adjustments cancel | system, settings, sliders, controls, filter, options, preferences, tune, cancelled, abort, stop, blocked, forbidden |
| `adjustments-check` | Adjustments check | system, settings, sliders, controls, filter, options, preferences, tune, done, success, confirmed, approved, complete, tick, ok |
| `adjustments-code` | Adjustments code | system, settings, sliders, controls, filter, options, preferences, tune, developer, programming, source-code, html, dev |
| `adjustments-cog` | Adjustments cog | system, settings, sliders, controls, filter, options, preferences, tune, gear, configuration |
| `adjustments-dollar` | Adjustments dollar | system, settings, sliders, controls, filter, options, preferences, tune, money, price, payment, cost, finance, usd, currency |
| `adjustments-down` | Adjustments down | system, settings, sliders, controls, filter, options, preferences, tune, download, arrow-down, decrease, lower |
| `adjustments-exclamation` | Adjustments exclamation | system, settings, sliders, controls, filter, options, preferences, tune, warning, alert, error, attention, important |
| `adjustments-flame` | Adjustments flame | system, settings, sliders, equalizer, controls, filter, options, tune, preferences, mixer, configure, adjustments, flame, fire, hot, burn, heat, trending |
| `adjustments-heart` | Adjustments heart | system, settings, sliders, controls, filter, options, preferences, tune, favorite, love, like, wishlist |
| `adjustments-horizontal` | Adjustments horizontal | system, settings, sliders, equalizer, controls, filter, options, tune, preferences, mixer, configure, adjustments, horizontal |
| `adjustments-key` | Adjustments key | system, settings, sliders, equalizer, controls, filter, options, tune, preferences, mixer, configure, adjustments, key, password, access, login, security, unlock, auth |
| `adjustments-minus` | Adjustments minus | system, settings, sliders, controls, filter, options, preferences, tune, remove, subtract, reduce, less |
| `adjustments-off` | Adjustments off | system, settings, sliders, controls, filter, options, preferences, tune, equalizer, disabled, inactive, adjustments, off |
| `adjustments-pause` | Adjustments pause | system, settings, sliders, controls, filter, options, preferences, tune, paused, hold, suspend, wait |
| `adjustments-pin` | Adjustments pin | system, settings, sliders, controls, filter, options, preferences, tune, location, map-pin, marker, place, pinned |
| `adjustments-plus` | Adjustments plus | system, settings, sliders, controls, filter, options, preferences, tune, add, new, create, insert |
| `adjustments-question` | Adjustments question | system, settings, sliders, controls, filter, options, preferences, tune, help, faq, unknown, support, question-mark |
| `adjustments-search` | Adjustments search | system, settings, sliders, controls, filter, options, preferences, tune, find, magnifier, lookup, magnifying-glass |
| `adjustments-share` | Adjustments share | system, settings, sliders, controls, filter, options, preferences, tune, send, forward, export, social |
| `adjustments-spark` | Adjustments spark | system, settings, sliders, controls, filter, options, preferences, tune, ai, magic, sparkle, smart, generate, adjustments, spark |
| `adjustments-star` | Adjustments star | system, settings, sliders, controls, filter, options, preferences, tune, favorite, rating, featured, starred, bookmark |
| `adjustments-up` | Adjustments up | system, settings, sliders, controls, filter, options, preferences, tune, upload, arrow-up, increase, raise |
| `adjustments-x` | Adjustments x | system, settings, sliders, controls, filter, options, preferences, tune, remove, delete, cancel, close, error |
| `affiliate` | Affiliate | system, network, connections, affiliate-marketing, referral, partners, hub, nodes, share, social, affiliate |
| `alarm` | Alarm | system, alarm-clock, clock, time, wake-up, reminder, timer, ring, morning, alarm |
| `alarm-average` | Alarm average | system, alarm-clock, clock, time, wake-up, reminder, timer, ring, morning, mean |
| `alarm-minus` | Alarm minus | system, alarm-clock, clock, time, wake-up, reminder, timer, ring, morning, remove, subtract, alarm, minus |
| `alarm-off` | Alarm off | system, alarm-clock, clock, time, wake-up, reminder, timer, ring, morning, disabled, silent, mute, alarm, off |
| `alarm-plus` | Alarm plus | system, alarm-clock, clock, time, wake-up, reminder, timer, ring, morning, add, new, create, alarm, plus |
| `alarm-snooze` | Alarm snooze | system, alarm-clock, clock, time, wake-up, reminder, timer, ring, morning, sleep, nap, later, alarm, snooze |
| `alert-circle` | Alert circle | system, warning, error, info, danger, caution, attention, exclamation, notice, round, alert, circle |
| `alert-circle-off` | Alert circle off | system, warning, error, info, danger, caution, attention, exclamation, notice, disabled, inactive, alert, circle, off |
| `alert-hexagon` | Alert hexagon | system, warning, error, info, danger, caution, attention, exclamation, notice, hex, alert |
| `alert-hexagon-off` | Alert hexagon off | system, warning, error, info, danger, caution, attention, exclamation, notice, disabled, inactive, off |
| `alert-octagon` | Alert octagon | system, warning, error, info, danger, caution, attention, exclamation, notice, stop-sign, alert, octagon |
| `alert-small` | Alert small | system, exclamation, exclamation-mark, warning, attention, important, notice, info |
| `alert-small-off` | Alert small off | system, exclamation, exclamation-mark, warning, attention, disabled, inactive, muted, no-warning, off |
| `alert-square` | Alert square | system, warning, error, info, danger, caution, attention, exclamation, notice, box, square |
| `alert-square-rounded` | Alert square rounded | system, warning, error, info, danger, caution, attention, exclamation, notice, box, squircle, alert, square |
| `alert-square-rounded-off` | Alert square rounded off | system, warning, error, info, danger, caution, attention, exclamation, notice, squircle, disabled, off |
| `alert-triangle` | Alert triangle | system, warning, caution, danger, error, hazard, exclamation, attention, risk, notice, alert, triangle |
| `alert-triangle-off` | Alert triangle off | system, warning, caution, danger, error, hazard, exclamation, disabled, inactive, alert, triangle, off |
| `analyze` | Analyze | system, analytics, analysis, data, statistics, insights, research, report, chart, examine, analyze |
| `analyze-off` | Analyze off | system, analytics, analysis, data, statistics, insights, research, report, chart, examine, disabled, inactive, analyze, off |
| `app-window` | App window | system, browser, application, interface, webpage, website, desktop, program, software, screen, app, window |
| `app-window-bottom` | App window bottom | system, browser, application, interface, webpage, website, desktop, layout, panel, footer, dock, app, window, bottom |
| `app-window-bottom-left` | App window bottom left | system, browser, application, interface, webpage, website, desktop, layout, corner, panel, app, window, bottom, left |
| `app-window-bottom-right` | App window bottom right | system, browser, application, interface, webpage, website, desktop, layout, corner, panel, app, window, bottom, right |
| `app-window-center` | App window center | system, browser, application, interface, webpage, website, desktop, layout, middle, modal, dialog, app, window, center |
| `augmented-reality` | Augmented reality | system, ar, virtual, 3d, scan, vr, mixed-reality, camera, augmented, reality |
| `augmented-reality-2` | Augmented reality 2 | system, ar, augmented-reality, virtual, 3d, scan, vr, mixed-reality, camera, augmented, reality |
| `augmented-reality-off` | Augmented reality off | system, ar, augmented-reality, virtual, 3d, scan, vr, mixed-reality, camera, disabled, inactive, augmented, reality, off |
| `automation` | Automation | system, automate, workflow, process, robot, bot, auto, efficiency, machine |
| `ban` | Ban | system, block, forbidden, prohibited, banned, not-allowed, denied, no-entry, restricted, cancel, ban |
| `barcode` | Barcode | system, scan, scanner, product, upc, ean, code, price, shop, inventory, barcode |
| `barcode-off` | Barcode off | system, scan, scanner, product, upc, ean, code, price, shop, inventory, disabled, barcode, off |
| `bell` | Bell | system, notification, alert, reminder, notify, alarm, notifications, ring, inbox, subscribe, bell |
| `bell-bolt` | Bell bolt | system, notification, alert, reminder, notify, alarm, flash, lightning, power, energy, fast, quick |
| `bell-cancel` | Bell cancel | system, notification, alert, reminder, notify, alarm, cancelled, abort, stop, blocked, forbidden |
| `bell-check` | Bell check | system, notification, alert, reminder, notify, alarm, done, success, confirmed, approved, complete, tick, ok |
| `bell-code` | Bell code | system, notification, alert, reminder, notify, alarm, developer, programming, source-code, html, dev |
| `bell-cog` | Bell cog | system, notification, alert, reminder, notify, alarm, settings, gear, configuration, preferences, options |
| `bell-dollar` | Bell dollar | system, notification, alert, reminder, notify, alarm, money, price, payment, cost, finance, usd, currency |
| `bell-down` | Bell down | system, notification, alert, reminder, notify, alarm, download, arrow-down, decrease, lower |
| `bell-exclamation` | Bell exclamation | system, notification, alert, reminder, notify, alarm, warning, error, attention, important |
| `bell-flame` | Bell flame | system, notification, alert, reminder, notify, alarm, notifications, ring, inbox, subscribe, bell, flame, fire, hot, burn, heat, trending |
| `bell-heart` | Bell heart | system, notification, alert, reminder, notify, alarm, favorite, love, like, wishlist |
| `bell-key` | Bell key | system, notification, alert, reminder, notify, alarm, notifications, ring, inbox, subscribe, bell, key, password, access, login, security, unlock, auth |
| `bell-minus` | Bell minus | system, notification, alert, reminder, notify, alarm, remove, subtract, reduce, less, bell, minus |
| `bell-off` | Bell off | system, notification, alert, reminder, notify, alarm, mute, silent, do-not-disturb, disabled, notifications-off, bell, off |
| `bell-pause` | Bell pause | system, notification, alert, reminder, notify, alarm, paused, hold, suspend, wait |
| `bell-pin` | Bell pin | system, notification, alert, reminder, notify, alarm, location, map-pin, marker, place, pinned |
| `bell-plus` | Bell plus | system, notification, alert, reminder, notify, alarm, add, new, create, insert, bell, plus |
| `bell-question` | Bell question | system, notification, alert, reminder, notify, alarm, help, faq, unknown, support, question-mark |
| `bell-ringing` | Bell ringing | system, notification, alert, reminder, notify, alarm, ring, active, new-notification, bell, ringing |
| `bell-ringing-2` | Bell ringing 2 | system, notification, alert, reminder, notify, alarm, ring, active, new-notification, bell, ringing |
| `bell-search` | Bell search | system, notification, alert, reminder, notify, alarm, find, magnifier, lookup, magnifying-glass |
| `bell-share` | Bell share | system, notification, alert, reminder, notify, alarm, send, forward, export, social |
| `bell-spark` | Bell spark | system, notification, alert, reminder, notify, alarm, notifications, ring, inbox, subscribe, bell, spark, sparkle, magic, shine |
| `bell-star` | Bell star | system, notification, alert, reminder, notify, alarm, favorite, rating, featured, starred, bookmark |
| `bell-up` | Bell up | system, notification, alert, reminder, notify, alarm, upload, arrow-up, increase, raise |
| `bell-x` | Bell x | system, notification, alert, reminder, notify, alarm, remove, delete, cancel, close, error, bell |
| `bell-z` | Bell z | system, notification, alert, reminder, notify, alarm, snooze, sleep, mute, do-not-disturb, bell |
| `blob` | Blob | system, shape, organic, fluid, amorphous, splash, blob-shape, liquid, irregular-shape, abstract |
| `blob-dashed` | Blob dashed | system, shape, organic, fluid, amorphous, dotted, placeholder, irregular-shape, blob, dashed |
| `blocks` | Blocks | system, building-blocks, components, modules, lego, cubes, stack, bricks |
| `body-scan` | Body scan | system, biometric, health, medical, diagnostic, full-body, scanner, x-ray, checkup, examination |
| `calendar` | Calendar | system, calendar, date, schedule, event, day, month, planner, agenda, appointment, calender |
| `calendar-bolt` | Calendar bolt | system, calendar, date, schedule, event, day, planner, agenda, bolt, flash, lightning, quick, instant, energy, appointment |
| `calendar-cancel` | Calendar cancel | system, calendar, date, schedule, event, day, planner, agenda, cancel, cancelled, stop, blocked, forbidden, cancelled-event, appointment |
| `calendar-check` | Calendar check | system, calendar, date, schedule, event, day, planner, agenda, check, done, success, confirmed, approved, verified, booked, appointment |
| `calendar-clock` | Calendar clock | system, calendar, date, schedule, event, day, planner, agenda, clock, time, datetime, timing, reminder, appointment |
| `calendar-code` | Calendar code | system, calendar, date, schedule, event, day, planner, agenda, code, developer, programming, embed, script, appointment |
| `calendar-cog` | Calendar cog | system, calendar, date, schedule, event, day, planner, agenda, settings, cog, gear, configure, preferences, options, appointment |
| `calendar-dollar` | Calendar dollar | system, calendar, date, schedule, event, day, planner, agenda, dollar, money, price, cost, payment, currency, billing, due-date, payday |
| `calendar-dot` | Calendar dot | system, calendar, date, schedule, event, day, planner, agenda, dot, indicator, badge, marker, today, appointment |
| `calendar-down` | Calendar down | system, calendar, date, schedule, event, day, planner, agenda, download, arrow-down, decrease, lower, appointment |
| `calendar-due` | Calendar due | system, calendar, date, schedule, event, day, planner, agenda, due, deadline, due-date, today, appointment |
| `calendar-event` | Calendar event | system, calendar, date, schedule, event, day, planner, agenda, today, selected-date, appointment |
| `calendar-exclamation` | Calendar exclamation | system, calendar, date, schedule, event, day, planner, agenda, warning, alert, error, attention, important, deadline, overdue, appointment |
| `calendar-flame` | Calendar flame | system, calendar, date, schedule, event, day, month, planner, agenda, appointment, calender, flame, fire, hot, burn, heat, trending |
| `calendar-heart` | Calendar heart | system, calendar, date, schedule, event, day, planner, agenda, heart, favorite, like, love, anniversary, valentine, date-night, appointment |
| `calendar-key` | Calendar key | system, calendar, date, schedule, event, day, month, planner, agenda, appointment, calender, key, password, access, login, security, unlock, auth |
| `calendar-minus` | Calendar minus | system, calendar, date, schedule, event, day, planner, agenda, remove, minus, subtract, delete, appointment |
| `calendar-month` | Calendar month | system, calendar, date, schedule, event, day, planner, agenda, month, monthly, month-view, grid, appointment |
| `calendar-off` | Calendar off | system, calendar, date, schedule, event, day, planner, agenda, disabled, off, unavailable, inactive, no-events, appointment |
| `calendar-pause` | Calendar pause | system, calendar, date, schedule, event, day, planner, agenda, pause, paused, hold, suspend, postpone, appointment |
| `calendar-pin` | Calendar pin | system, calendar, date, schedule, event, day, planner, agenda, pin, pinned, location, map-pin, appointment |
| `calendar-plus` | Calendar plus | system, calendar, date, schedule, event, day, planner, agenda, add, new, create, plus, add-event, new-event, appointment |
| `calendar-question` | Calendar question | system, calendar, date, schedule, event, day, planner, agenda, question, help, unknown, faq, support, appointment |
| `calendar-repeat` | Calendar repeat | system, calendar, date, schedule, event, day, planner, agenda, repeat, recurring, loop, cycle, recurring-event, appointment |
| `calendar-sad` | Calendar sad | system, calendar, date, schedule, event, day, planner, agenda, sad, unhappy, bad-day, frown, emoji, appointment |
| `calendar-search` | Calendar search | system, calendar, date, schedule, event, day, planner, agenda, search, find, magnifier, lookup, appointment |
| `calendar-share` | Calendar share | system, calendar, date, schedule, event, day, planner, agenda, share, send, forward, export, invite, appointment |
| `calendar-smile` | Calendar smile | system, calendar, date, schedule, event, day, planner, agenda, smile, happy, good-day, emoji, appointment |
| `calendar-spark` | Calendar spark | system, calendar, date, schedule, event, day, month, planner, agenda, appointment, calender, spark, sparkle, magic, shine |
| `calendar-star` | Calendar star | system, calendar, date, schedule, event, day, planner, agenda, star, favorite, starred, featured, rating, special-day, holiday, appointment |
| `calendar-stats` | Calendar stats | system, calendar, date, schedule, event, day, planner, agenda, stats, statistics, chart, analytics, report, appointment |
| `calendar-time` | Calendar time | system, calendar, date, schedule, event, day, planner, agenda, time, clock, datetime, reminder, appointment |
| `calendar-up` | Calendar up | system, calendar, date, schedule, event, day, planner, agenda, upload, arrow-up, increase, raise, appointment |
| `calendar-user` | Calendar user | system, calendar, date, schedule, event, day, planner, agenda, user, person, profile, account, member, meeting, attendee, appointment |
| `calendar-week` | Calendar week | system, calendar, date, schedule, event, day, planner, agenda, week, weekly, week-view, appointment |
| `calendar-x` | Calendar x | system, calendar, date, schedule, event, day, planner, agenda, close, remove, delete, cancel, dismiss, appointment |
| `check` | Check | system, check, checkmark, tick, done, yes, ok, confirm, success, approve, correct, complete |
| `checkbox` | Checkbox | system, checkbox, check, tick, checked, todo, task, form, select, done |
| `checklist` | Checklist | system, checklist, todo-list, tasks, list, clipboard, check, done, to-do |
| `checks` | Checks | system, checks, double-check, checkmarks, ticks, read, seen, delivered, done, all-done |
| `clear-all` | Clear all | system, clear-all, clear, dismiss, notifications, remove-all, delete-all, list, lines, all |
| `click` | Click | system, click, tap, select, cursor, pointer, mouse, touch, press, interaction |
| `clock` | Clock | system, time, watch, hour, schedule, timer, clock-face, history, pending, wall-clock, minutes, clock |
| `clock-12` | Clock 12 | system, twelve, 12-hour, noon, midnight, am, pm, time-format, clock, time, hour |
| `clock-2` | Clock 2 | system, time, watch, hour, schedule, timer, clock-face, history, pending, clock |
| `clock-24` | Clock 24 | system, 24-hour, 24-7, round-the-clock, always-open, nonstop, time-format, clock, time, hour |
| `clock-bitcoin` | Clock bitcoin | system, bitcoin, crypto, btc, cryptocurrency, clock, time, mining, schedule |
| `clock-bolt` | Clock bolt | system, bolt, lightning, fast, quick, express, speed, clock, time, urgent |
| `clock-cancel` | Clock cancel | system, cancel, stop, abort, overdue, expired, clock, time, schedule, timer |
| `clock-check` | Clock check | system, check, done, on-time, completed, confirmed, approved, clock, time, schedule |
| `clock-code` | Clock code | system, code, programming, cron, cron-job, scheduled-task, developer, clock, time |
| `clock-cog` | Clock cog | system, cog, settings, gear, schedule-settings, configuration, cron, clock, time |
| `clock-dollar` | Clock dollar | system, dollar, money, billing, hourly-rate, time-is-money, overtime, payroll, clock, time |
| `clock-down` | Clock down | system, down, decrease, less-time, arrow-down, clock, time, schedule, reduce |
| `clock-edit` | Clock edit | system, edit, pencil, modify, change-time, reschedule, clock, time, schedule, update |
| `clock-exclamation` | Clock exclamation | system, exclamation, warning, alert, overdue, deadline, urgent, clock, time |
| `clock-flame` | Clock flame | system, time, watch, hour, schedule, timer, clock-face, history, pending, wall-clock, minutes, clock, flame, fire, hot, burn, heat, trending |
| `clock-heart` | Clock heart | system, heart, favorite, love, like, date, anniversary, clock, time, schedule |
| `clock-hour-1` | Clock hour 1 | system, 1, 1-oclock, hour, clock, time, watch, schedule, timer, clock-face |
| `clock-hour-10` | Clock hour 10 | system, 10, 10-oclock, hour, clock, time, watch, schedule, timer, clock-face |
| `clock-hour-11` | Clock hour 11 | system, 11, 11-oclock, hour, clock, time, watch, schedule, timer, clock-face |
| `clock-hour-12` | Clock hour 12 | system, 12, 12-oclock, hour, clock, time, watch, schedule, timer, clock-face |
| `clock-hour-2` | Clock hour 2 | system, 2, 2-oclock, hour, clock, time, watch, schedule, timer, clock-face |
| `clock-hour-3` | Clock hour 3 | system, 3, 3-oclock, hour, clock, time, watch, schedule, timer, clock-face |
| `clock-hour-4` | Clock hour 4 | system, 4, 4-oclock, hour, clock, time, watch, schedule, timer, clock-face |
| `clock-hour-5` | Clock hour 5 | system, 5, 5-oclock, hour, clock, time, watch, schedule, timer, clock-face |
| `clock-hour-6` | Clock hour 6 | system, 6, 6-oclock, hour, clock, time, watch, schedule, timer, clock-face |
| `clock-hour-7` | Clock hour 7 | system, 7, 7-oclock, hour, clock, time, watch, schedule, timer, clock-face |
| `clock-hour-8` | Clock hour 8 | system, 8, 8-oclock, hour, clock, time, watch, schedule, timer, clock-face |
| `clock-hour-9` | Clock hour 9 | system, 9, 9-oclock, hour, clock, time, watch, schedule, timer, clock-face |
| `clock-key` | Clock key | system, time, watch, hour, schedule, timer, clock-face, history, pending, wall-clock, minutes, clock, key, password, access, login, security, unlock, auth |
| `clock-minus` | Clock minus | system, minus, remove, subtract-time, less-time, shorten, clock, time, schedule, timer |
| `clock-off` | Clock off | system, off, disabled, no-time, clock, time, watch, schedule, inactive |
| `clock-pause` | Clock pause | system, pause, paused, wait, hold, timer, clock, time, schedule, break |
| `clock-pin` | Clock pin | system, pin, location, timezone, local-time, clock, time, place, marker |
| `clock-play` | Clock play | system, play, start, resume, timer, clock, time, running, start-time, schedule |
| `clock-plus` | Clock plus | system, plus, add, add-time, new-event, clock, time, schedule, timer |
| `clock-question` | Clock question | system, question, help, unknown, pending, uncertain, clock, time, schedule |
| `clock-record` | Clock record | system, record, recording, rec, time-recording, timer, clock, time, stopwatch, timelapse |
| `clock-search` | Clock search | system, search, find, history, lookup, recent, find-time, clock, time, schedule |
| `clock-share` | Clock share | system, share, send, share-schedule, invite, meeting, clock, time, schedule, export |
| `clock-shield` | Clock shield | system, shield, security, protection, safe, uptime, warranty, expiration, clock, time, secure |
| `clock-spark` | Clock spark | system, time, watch, hour, schedule, timer, clock-face, history, pending, wall-clock, minutes, clock, spark, sparkle, magic, shine |
| `clock-star` | Clock star | system, star, favorite, bookmark, featured, important, priority, clock, time, schedule |
| `clock-stop` | Clock stop | system, stop, end, halt, timer, clock, time, end-time, schedule |
| `clock-up` | Clock up | system, up, increase, more-time, arrow-up, clock, time, schedule, extend |
| `clock-x` | Clock x | system, x, close, remove, delete, expired, overdue, clock, time, schedule |
| `cloud-bitcoin` | Cloud bitcoin | system, bitcoin, crypto, btc, cryptocurrency, cloud, mining, online, blockchain |
| `cloud-download` | Cloud download | system, download, cloud-download, save, sync, backup, cloud, storage, online, server |
| `cloud-lock` | Cloud lock | system, lock, secure, security, private, encrypted, protected, cloud, storage, password |
| `cloud-lock-open` | Cloud lock open | system, unlock, unlocked, open-lock, unsecure, public, cloud, storage, access, lock, open |
| `cloud-network` | Cloud network | system, network, connection, internet, cloud, server, hosting, infrastructure, topology |
| `cloud-upload` | Cloud upload | system, upload, cloud-upload, sync, backup, publish, cloud, storage, online, server |
| `creative-commons` | Creative commons | system, creative-commons, cc, license, copyright, open, attribution, legal, open-content, free, creative, commons |
| `creative-commons-by` | Creative commons by | system, by, attribution, credit, creative-commons, cc, license, copyright, open, legal, creative, commons |
| `creative-commons-nc` | Creative commons nc | system, nc, non-commercial, noncommercial, creative-commons, cc, license, copyright, open, attribution, legal, creative, commons |
| `creative-commons-nd` | Creative commons nd | system, nd, no-derivatives, no-derivs, creative-commons, cc, license, copyright, open, attribution, legal, creative, commons |
| `creative-commons-off` | Creative commons off | system, creative-commons, cc, license, copyright, open, attribution, legal, off, disabled, creative, commons |
| `creative-commons-sa` | Creative commons sa | system, sa, share-alike, sharealike, creative-commons, cc, license, copyright, open, attribution, legal, creative, commons |
| `creative-commons-zero` | Creative commons zero | system, cc0, zero, public-domain, no-rights-reserved, creative-commons, cc, license, copyright, open, attribution, legal, creative, commons |
| `credits` | Credits | system, credits, points, tokens, coins, balance, reward, score, wallet, currency |
| `crosshair` | Crosshair | system, crosshair, target, aim, reticle, crosshairs, focus, select, precision, center |
| `cube-3d-sphere` | Cube 3D sphere | system, 3d, 3d-printing, sphere, cube, model, object, vector, rendering, ar |
| `cube-3d-sphere-off` | Cube 3D sphere off | system, 3d, 3d-printing, sphere, cube, model, object, off, disabled |
| `cube-send` | Cube send | system, cube, box, package, send, ship, shipping, delivery, deploy, 3d |
| `cube-unfolded` | Cube unfolded | system, cube, unfolded, net, unwrapped, box, 3d, packaging, template, geometry |
| `curly-loop` | Curly loop | system, curly-loop, loop, curl, voicemail, infinity, swirl, symbol, emoji, curly |
| `cursor-off` | Cursor off | system, cursor, text-cursor, caret, i-beam, input, text-field, typing, off, disabled |
| `dashboard` | Dashboard | system, dashboard, gauge, speedometer, meter, performance, speed, analytics, admin, overview |
| `dashboard-off` | Dashboard off | system, dashboard, gauge, speedometer, meter, performance, speed, off, disabled |
| `database-smile` | Database smile | system, smile, happy, healthy, ok, database, db, data, storage, emoji |
| `deselect` | Deselect | system, deselect, unselect, clear-selection, select-none, selection, uncheck, marquee, dashed |
| `details` | Details | system, details, summary, disclosure, triangle, expand, accordion, toggle, html, info |
| `details-off` | Details off | system, details, summary, disclosure, triangle, expand, accordion, html, off, disabled |
| `dots` | Dots | system, dots, more, ellipsis, meatballs, menu, options, overflow, three-dots, horizontal, actions |
| `dots-circle-horizontal` | Dots circle horizontal | system, more, options, ellipsis, meatballs, menu, dots, overflow, three-dots, actions, circle, horizontal |
| `dots-diagonal` | Dots diagonal | system, dots, more, ellipsis, diagonal, menu, options, overflow, three-dots |
| `dots-diagonal-2` | Dots diagonal 2 | system, dots, more, ellipsis, diagonal, menu, options, overflow, three-dots |
| `dots-vertical` | Dots vertical | system, kebab, more, menu, options, ellipsis, vertical, three-dots, overflow, actions, more-vert, dots |
| `ear-scan` | Ear scan | system, ear, hearing-test, audiology, scan, hearing, examination, otoscope, medical, diagnosis |
| `exchange` | Exchange | system, exchange, swap, currency-exchange, trade, convert, transfer, switch, arrows, money |
| `exchange-off` | Exchange off | system, exchange, swap, currency-exchange, trade, convert, transfer, disabled, inactive, unavailable, slash, turn-off, switch, arrows, off |
| `exclamation-circle` | Exclamation circle | system, exclamation, alert, warning, error, info, attention, important, circle, notice, caution |
| `exclamation-mark` | Exclamation mark | system, exclamation, exclamation-point, alert, warning, important, attention, error, bang, caution, mark |
| `exclamation-mark-off` | Exclamation mark off | system, exclamation, exclamation-point, alert, warning, important, attention, disabled, inactive, unavailable, slash, turn-off, error, bang, mark, off |
| `explicit` | Explicit | system, explicit, nsfw, adult, mature, 18-plus, parental-advisory, content-warning, rating |
| `explicit-off` | Explicit off | system, explicit, nsfw, adult, mature, 18-plus, parental-advisory, disabled, inactive, unavailable, slash, turn-off, content-warning, rating, off |
| `external-link` | External link | system, external-link, open-in-new, new-tab, new-window, link, launch, redirect, outbound, arrow, url, external |
| `external-link-off` | External link off | system, external-link, link-off, new-tab, no-link, unlink, disabled, outbound, arrow, url, external, link, off |
| `eye` | Eye | system, eye, view, visibility, show, see, preview, visible, watch, vision, password-show |
| `eye-bolt` | Eye bolt | system, view, visibility, show, lightning, flash, energy, power, see, vision, preview, watch, charge, electric, fast |
| `eye-cancel` | Eye cancel | system, view, visibility, show, cancel, stop, abort, block, see, vision, preview, watch, denied, forbidden |
| `eye-check` | Eye check | system, view, visibility, show, done, success, confirmed, approved, see, vision, preview, watch, verified, tick, checkmark, ok, eye, check |
| `eye-closed` | Eye closed | system, eye-closed, hide, hidden, invisible, visibility-off, sleep, blink, password-hide, private, closed |
| `eye-code` | Eye code | system, view, visibility, show, code, programming, developer, coding, see, vision, preview, watch, html, embed |
| `eye-cog` | Eye cog | system, view, visibility, show, settings, gear, config, configuration, see, vision, preview, watch, preferences, options |
| `eye-dollar` | Eye dollar | system, view, visibility, show, money, price, payment, cost, see, vision, preview, watch, currency, usd, finance |
| `eye-down` | Eye down | system, view, visibility, show, download, arrow-down, decrease, lower, see, vision, preview, watch, receive |
| `eye-edit` | Eye edit | system, view, visibility, show, pencil, modify, change, update, see, vision, preview, watch, rename, write |
| `eye-exclamation` | Eye exclamation | system, view, visibility, show, warning, alert, error, attention, see, vision, preview, watch, important, caution |
| `eye-flame` | Eye flame | system, eye, view, visibility, show, see, preview, visible, watch, vision, password-show, flame, fire, hot, burn, heat, trending |
| `eye-heart` | Eye heart | system, view, visibility, show, love, like, favorite, favourite, see, vision, preview, watch |
| `eye-key` | Eye key | system, eye, view, visibility, show, see, preview, visible, watch, vision, password-show, key, password, access, login, security, unlock, auth |
| `eye-minus` | Eye minus | system, view, visibility, show, remove, subtract, delete, reduce, see, vision, preview, watch, less |
| `eye-off` | Eye off | system, hide, hidden, invisible, visibility-off, eye-slash, unseen, password-hide, private, not-visible, eye, off |
| `eye-pause` | Eye pause | system, view, visibility, show, paused, hold, suspend, wait, see, vision, preview, watch, break |
| `eye-pin` | Eye pin | system, view, visibility, show, location, map-pin, marker, place, see, vision, preview, watch, gps, geolocation |
| `eye-plus` | Eye plus | system, view, visibility, show, add, new, create, insert, see, vision, preview, watch, more |
| `eye-question` | Eye question | system, view, visibility, show, help, faq, support, unknown, see, vision, preview, watch, info, ask |
| `eye-search` | Eye search | system, view, visibility, show, find, magnifier, magnifying-glass, lookup, see, vision, preview, watch, zoom, query |
| `eye-share` | Eye share | system, view, visibility, show, send, forward, export, social, see, vision, preview, watch, distribute |
| `eye-spark` | Eye spark | system, eye, view, ai, magic, sparkle, smart, vision, insight, preview, spark |
| `eye-star` | Eye star | system, view, visibility, show, favorite, favourite, bookmark, rating, see, vision, preview, watch, featured, starred |
| `eye-up` | Eye up | system, view, visibility, show, upload, arrow-up, increase, raise, see, vision, preview, watch, send |
| `eye-x` | Eye x | system, view, visibility, show, close, delete, remove, cancel, see, vision, preview, watch, clear, error |
| `face-id` | Face ID | system, face-id, face-recognition, facial-recognition, biometric, authentication, unlock, scan, apple, iphone, login, face, id |
| `face-id-error` | Face ID error | system, face-id, face-recognition, error, failed, biometric, authentication, scan, sad, apple, iphone, face, id |
| `filter` | Filter | system, filter, funnel, filtering, sort, refine, narrow, search-options, query, conditions |
| `filter-2` | Filter 2 | system, filter, filter-list, filtering, sort, refine, narrow, lines, options, sorting |
| `filter-2-bolt` | Filter 2 bolt | system, filter, filtering, sort, lightning, flash, energy, power, refine, list, options, charge, electric, fast, bolt |
| `filter-2-cancel` | Filter 2 cancel | system, filter, filtering, sort, cancel, stop, abort, block, refine, list, options, denied, forbidden |
| `filter-2-check` | Filter 2 check | system, filter, filtering, sort, done, success, confirmed, approved, refine, list, options, verified, tick, checkmark, ok, check |
| `filter-2-code` | Filter 2 code | system, filter, filtering, sort, code, programming, developer, coding, refine, list, options, html, embed |
| `filter-2-cog` | Filter 2 cog | system, filter, filtering, sort, settings, gear, config, configuration, refine, list, options, preferences, cog |
| `filter-2-discount` | Filter 2 discount | system, filter, filtering, sort, sale, promo, percent, coupon, refine, list, options, deal, offer, discount |
| `filter-2-dollar` | Filter 2 dollar | system, filter, filtering, sort, money, price, payment, cost, refine, list, options, currency, usd, finance, dollar |
| `filter-2-down` | Filter 2 down | system, filter, filtering, sort, download, arrow-down, decrease, lower, refine, list, options, receive, down |
| `filter-2-edit` | Filter 2 edit | system, filter, filtering, sort, pencil, modify, change, update, refine, list, options, rename, write, edit |
| `filter-2-exclamation` | Filter 2 exclamation | system, filter, filtering, sort, warning, alert, error, attention, refine, list, options, important, caution, exclamation |
| `filter-2-flame` | Filter 2 flame | system, filter, filter-list, filtering, sort, refine, narrow, lines, options, sorting, flame, fire, hot, burn, heat, trending |
| `filter-2-key` | Filter 2 key | system, filter, filter-list, filtering, sort, refine, narrow, lines, options, sorting, key, password, access, login, security, unlock, auth |
| `filter-2-minus` | Filter 2 minus | system, filter, filtering, sort, remove, subtract, delete, reduce, refine, list, options, less, minus |
| `filter-2-pause` | Filter 2 pause | system, filter, filtering, sort, paused, hold, suspend, wait, refine, list, options, break, pause |
| `filter-2-pin` | Filter 2 pin | system, filter, filtering, sort, location, map-pin, marker, place, refine, list, options, gps, geolocation, pin |
| `filter-2-plus` | Filter 2 plus | system, filter, filtering, sort, add, new, create, insert, refine, list, options, more, plus |
| `filter-2-question` | Filter 2 question | system, filter, filtering, sort, help, faq, support, unknown, refine, list, options, info, ask, question |
| `filter-2-search` | Filter 2 search | system, filter, filtering, sort, find, magnifier, magnifying-glass, lookup, refine, list, options, zoom, query, search |
| `filter-2-share` | Filter 2 share | system, filter, filtering, sort, send, forward, export, social, refine, list, options, distribute, share |
| `filter-2-spark` | Filter 2 spark | system, filter, filtering, sort, ai, magic, sparkle, smart, refine, list, options, new, shine, spark |
| `filter-2-up` | Filter 2 up | system, filter, filtering, sort, upload, arrow-up, increase, raise, refine, list, options, send |
| `filter-2-x` | Filter 2 x | system, filter, filtering, sort, close, delete, remove, cancel, refine, list, options, clear, error, x |
| `filter-bolt` | Filter bolt | system, funnel, filtering, sort, lightning, flash, energy, power, refine, narrow, charge, electric, fast, bolt |
| `filter-cancel` | Filter cancel | system, funnel, filtering, sort, cancel, stop, abort, block, refine, narrow, denied, forbidden |
| `filter-check` | Filter check | system, funnel, filtering, sort, done, success, confirmed, approved, refine, narrow, verified, tick, checkmark, ok, check |
| `filter-code` | Filter code | system, funnel, filtering, sort, code, programming, developer, coding, refine, narrow, html, embed |
| `filter-cog` | Filter cog | system, funnel, filtering, sort, settings, gear, config, configuration, refine, narrow, preferences, options, cog |
| `filter-discount` | Filter discount | system, funnel, filtering, sort, sale, promo, percent, coupon, refine, narrow, deal, offer, discount |
| `filter-dollar` | Filter dollar | system, funnel, filtering, sort, money, price, payment, cost, refine, narrow, currency, usd, finance, dollar |
| `filter-down` | Filter down | system, funnel, filtering, sort, download, arrow-down, decrease, lower, refine, narrow, receive, down |
| `filter-edit` | Filter edit | system, funnel, filtering, sort, pencil, modify, change, update, refine, narrow, rename, write, edit |
| `filter-exclamation` | Filter exclamation | system, funnel, filtering, sort, warning, alert, error, attention, refine, narrow, important, caution |
| `filter-flame` | Filter flame | system, filter, funnel, filtering, sort, refine, narrow, search-options, query, conditions, flame, fire, hot, burn, heat, trending |
| `filter-heart` | Filter heart | system, funnel, filtering, sort, love, like, favorite, favourite, refine, narrow |
| `filter-key` | Filter key | system, filter, funnel, filtering, sort, refine, narrow, search-options, query, conditions, key, password, access, login, security, unlock, auth |
| `filter-minus` | Filter minus | system, funnel, filtering, sort, remove, subtract, delete, reduce, refine, narrow, less |
| `filter-off` | Filter off | system, funnel, filtering, sort, refine, narrow, disabled, inactive, unavailable, slash, turn-off, filter, off |
| `filter-pause` | Filter pause | system, funnel, filtering, sort, paused, hold, suspend, wait, refine, narrow, break, pause |
| `filter-pin` | Filter pin | system, funnel, filtering, sort, location, map-pin, marker, place, refine, narrow, gps, geolocation |
| `filter-plus` | Filter plus | system, filter, funnel, add-filter, new, create, plus, filtering, refine, sort |
| `filter-question` | Filter question | system, funnel, filtering, sort, help, faq, support, unknown, refine, narrow, info, ask |
| `filter-search` | Filter search | system, funnel, filtering, sort, find, magnifier, magnifying-glass, lookup, refine, narrow, zoom, query |
| `filter-share` | Filter share | system, funnel, filtering, sort, send, forward, export, social, refine, narrow, distribute |
| `filter-spark` | Filter spark | system, funnel, filtering, sort, ai, magic, sparkle, smart, refine, narrow, new, shine, filter, spark |
| `filter-star` | Filter star | system, funnel, filtering, sort, favorite, favourite, bookmark, rating, refine, narrow, featured, starred |
| `filter-up` | Filter up | system, funnel, filtering, sort, upload, arrow-up, increase, raise, refine, narrow, send |
| `filter-x` | Filter x | system, funnel, filtering, sort, close, delete, remove, cancel, refine, narrow, clear, error |
| `filters` | Filters | system, filters, effects, photo-filters, instagram, color, blend, overlay, editing, image |
| `fingerprint` | Fingerprint | system, fingerprint, biometric, touch-id, authentication, identity, security, unlock, scan, login, id |
| `fingerprint-off` | Fingerprint off | system, fingerprint, biometric, touch-id, authentication, identity, security, disabled, inactive, unavailable, slash, turn-off, unlock, scan, off |
| `fire-extinguisher` | Fire extinguisher | system, fire-extinguisher, extinguisher, fire, safety, emergency, firefighting, protection, equipment |
| `flag-bitcoin` | Flag bitcoin | system, report, banner, milestone, crypto, cryptocurrency, btc, blockchain, mark, country, goal, money |
| `flag-discount` | Flag discount | system, report, banner, milestone, sale, promo, percent, coupon, mark, country, goal, deal, offer |
| `focus-centered` | Focus centered | system, focus, center, centered, camera, photo, viewfinder, frame, crop, target |
| `forbid` | Forbid | system, forbid, forbidden, prohibited, not-allowed, no-entry, ban, block, restricted, denied, stop |
| `forbid-2` | Forbid 2 | system, forbid, forbidden, prohibited, not-allowed, no-entry, ban, block, restricted, denied, stop |
| `free-rights` | Free rights | system, free-rights, copyright-free, royalty-free, public-domain, creative-commons, license, free, rights |
| `friends` | Friends | system, friends, people, couple, users, group, boy, girl, social, team, family |
| `friends-off` | Friends off | system, friends, people, couple, users, group, boy, disabled, inactive, unavailable, slash, turn-off, girl, social, off |
| `galaxy` | Galaxy | system, galaxy, space, universe, cosmos, milky-way, nebula, astronomy, stars, spiral |
| `gauge` | Gauge | system, gauge, speedometer, dashboard, performance, meter, speed, measure, dial, metrics, kpi |
| `gauge-off` | Gauge off | system, gauge, speedometer, dashboard, performance, meter, speed, disabled, inactive, unavailable, slash, turn-off, measure, dial, off |
| `gavel` | Gavel | system, gavel, judge, law, court, legal, justice, auction, hammer, verdict, bid |
| `graph` | Graph | system, chart, line-chart, analytics, statistics, stats, report, trend, data, diagram, plot, graph |
| `graph-off` | Graph off | system, chart, line-chart, analytics, statistics, stats, report, no-data, disabled, off-state, unavailable, graph, off |
| `grid-dots` | Grid dots | system, dots, grid, apps, app-launcher, menu, waffle, layout, pattern, dot-grid |
| `grid-pattern` | Grid pattern | system, grid, pattern, mesh, net, table, lines, background, layout |
| `grid-scan` | Grid scan | system, grid, scan, scanner, viewfinder, matrix, inspect, focus, detect, layout |
| `grip-horizontal` | Grip horizontal | system, grip, drag, handle, drag-handle, reorder, sortable, dots, move, grabber, horizontal |
| `grip-vertical` | Grip vertical | system, grip, drag, handle, drag-handle, reorder, sortable, dots, move, grabber, vertical |
| `health-recognition` | Health recognition | system, health-recognition, health, scan, heart, vitals, biometric, checkup, medical, wellness, recognition |
| `help` | Help | system, help, question, support, faq, info, question-mark, assistance, unknown |
| `help-circle` | Help circle | system, help, question, support, faq, question-mark, circle, info, assistance, unknown |
| `help-hexagon` | Help hexagon | system, help, question, support, faq, question-mark, hexagon, info, assistance |
| `help-octagon` | Help octagon | system, help, question, support, faq, question-mark, octagon, info, assistance |
| `help-off` | Help off | system, help, question, support, faq, question-mark, disabled, off-state, unavailable, off |
| `help-small` | Help small | system, help, question, question-mark, small, support, faq, info, unknown |
| `help-square` | Help square | system, help, question, support, faq, question-mark, square, info, box, assistance |
| `help-square-rounded` | Help square rounded | system, help, question, support, faq, question-mark, square-rounded, squircle, info, assistance, rounded |
| `help-triangle` | Help triangle | system, help, question, support, faq, question-mark, triangle, info, warning |
| `history` | History | system, history, recent, clock, time, past, undo, restore, revision, timeline, log |
| `history-off` | History off | system, history, recent, clock, time, past, disabled, off-state, unavailable, off |
| `history-toggle` | History toggle | system, history, toggle, recent, clock, time, past, switch, timeline |
| `hourglass` | Hourglass | system, hourglass, sand-timer, timer, time, wait, loading, countdown, deadline |
| `hourglass-empty` | Hourglass empty | system, hourglass, sand-timer, timer, time, empty, expired, timeout, ended |
| `hourglass-high` | Hourglass high | system, hourglass, sand-timer, timer, time, start, full, beginning, wait, high |
| `hourglass-low` | Hourglass low | system, hourglass, sand-timer, timer, time, almost-done, running-out, ending, wait, low |
| `hourglass-off` | Hourglass off | system, hourglass, sand-timer, timer, time, disabled, off-state, unavailable, off |
| `hours-12` | Hours 12 | system, 12-hours, 12h, half-day, clock, time, duration, hours, twelve |
| `hours-24` | Hours 24 | system, 24-hours, 24h, 24-7, around-the-clock, support, service, clock, time, open, hours |
| `id` | ID | system, id, id-card, identity, identification, card, personal-details, profile, license |
| `id-badge` | ID badge | system, id-badge, badge, employee, identity, identification, pass, lanyard, name-tag, access-card, id |
| `id-badge-2` | ID badge 2 | system, id-badge, badge, employee, identity, identification, pass, lanyard, name-tag, access-card, id |
| `id-badge-off` | ID badge off | system, id-badge, badge, employee, identity, identification, disabled, off-state, unavailable, off |
| `id-off` | ID off | system, id, id-card, identity, identification, card, disabled, off-state, unavailable, off |
| `inbox` | Inbox | system, inbox, mail, email, tray, messages, received, incoming, mailbox |
| `inbox-off` | Inbox off | system, inbox, mail, email, tray, messages, empty, disabled, off-state, unavailable, off |
| `info-circle` | Info circle | system, info, information, about, details, help, tip, i, circle, notice |
| `info-hexagon` | Info hexagon | system, info, information, about, details, help, tip, i, hexagon, notice |
| `info-octagon` | Info octagon | system, info, information, about, details, help, tip, i, octagon, notice |
| `info-small` | Info small | system, info, information, about, details, help, tip, i, small, notice |
| `info-square` | Info square | system, info, information, about, details, help, tip, i, square, notice |
| `info-square-rounded` | Info square rounded | system, info, information, about, details, help, tip, i, square-rounded, squircle, notice, square, rounded |
| `info-triangle` | Info triangle | system, info, information, warning, alert, notice, details, caution, triangle |
| `input-ai` | Input AI | system, input, ai, prompt, text-field, chatbot, llm, artificial-intelligence, form, field |
| `input-check` | Input check | system, input, text-field, form, field, valid, validation, verified, check, done, success |
| `input-spark` | Input spark | system, input, text-field, ai, prompt, magic, sparkle, form, field, autocomplete |
| `input-x` | Input x | system, input, text-field, form, field, clear, invalid, error, validation, remove, cancel |
| `label` | Label | system, label, tag, badge, sticker, price-tag, category, marker |
| `label-important` | Label important | system, label, tag, important, priority, badge, marker, flag, highlight |
| `label-off` | Label off | system, label, tag, badge, untag, sticker, disabled, off-state, unavailable |
| `ladder` | Ladder | system, ladder, climb, stairs, steps, equipment, construction, career |
| `ladder-off` | Ladder off | system, ladder, climb, stairs, steps, equipment, disabled, off-state, unavailable, off |
| `layout-bottombar-inactive` | Layout bottombar inactive | system, bottom-bar, footer, panel, layout, ui, inactive, disabled |
| `layout-navbar-inactive` | Layout navbar inactive | system, navbar, header, top-bar, navigation, layout, ui, inactive, disabled |
| `layout-sidebar-inactive` | Layout sidebar inactive | system, sidebar, side-panel, drawer, layout, ui, navigation, inactive, disabled |
| `layout-sidebar-right-inactive` | Layout sidebar right inactive | system, sidebar, side-panel, drawer, right, layout, ui, inactive, disabled |
| `library` | Library | system, library, books, bookshelf, shelf, archive, collection, reading, knowledge |
| `library-minus` | Library minus | system, library, books, bookshelf, collection, remove, subtract, minus, delete |
| `library-photo` | Library photo | system, photo-library, gallery, album, photos, pictures, images, collection, library |
| `library-plus` | Library plus | system, library, books, bookshelf, collection, add, new, create, plus |
| `lifebuoy` | Lifebuoy | system, lifebuoy, life-ring, lifesaver, help, support, rescue, safety, assistance |
| `lifebuoy-off` | Lifebuoy off | system, lifebuoy, life-ring, lifesaver, help, support, disabled, off-state, unavailable, off |
| `lighter` | Lighter | system, lighter, fire, flame, burn, smoking, zippo, camping, ignite |
| `line-scan` | Line scan | system, line-scan, scan, scanner, barcode, scanning, laser, read, detect |
| `list-letters` | List letters | system, list, alphabetical-list, ordered-list, letters, abc, text-editor |
| `list-tree` | List tree | system, tree-view, tree, nested-list, hierarchy, outline, nested, indent, structure |
| `loader` | Loader | system, loading, loader, spinner, progress, wait, busy, pending, buffering, processing, throbber, activity-indicator |
| `loader-2` | Loader 2 | system, loading, loader, spinner, progress, wait, busy, pending, buffering, processing, throbber, activity-indicator |
| `loader-3` | Loader 3 | system, loading, loader, spinner, progress, wait, busy, pending, buffering, processing, throbber, activity-indicator |
| `loader-4` | Loader 4 | system, loading, loader, spinner, progress, wait, busy, pending, buffering, processing, throbber, activity-indicator |
| `loader-quarter` | Loader quarter | system, loading, loader, spinner, progress, wait, busy, pending, buffering, quarter, processing, circular-progress |
| `location-discount` | Location discount | system, location, navigation, gps, arrow, pointer, direction, map, position, discount, sale, promo, offer, percent, deal |
| `lock` | Lock | system, lock, padlock, locked, security, secure, password, private, protected |
| `lock-access` | Lock access | system, access-control, lock, restricted, secure, protected, private, authorization, access |
| `lock-access-off` | Lock access off | system, access-control, lock, restricted, secure, disabled, off-state, unavailable, access, off |
| `lock-bitcoin` | Lock bitcoin | system, lock, padlock, locked, security, secure, password, private, protected, bitcoin, crypto, cryptocurrency, btc |
| `lock-bolt` | Lock bolt | system, lock, padlock, locked, security, secure, password, private, protected, energy, lightning, power, electric, fast, flash |
| `lock-cancel` | Lock cancel | system, lock, padlock, locked, security, secure, password, private, protected, cancel, cancelled, blocked, forbidden, denied |
| `lock-check` | Lock check | system, lock, padlock, locked, security, secure, password, private, protected, done, success, confirmed, verified, approved, checkmark, tick |
| `lock-code` | Lock code | system, lock, padlock, locked, security, secure, password, private, protected, pin-code, passcode, encrypt, encryption, code |
| `lock-cog` | Lock cog | system, lock, padlock, locked, security, secure, password, private, protected, settings, gear, cog, configuration, preferences, options |
| `lock-dollar` | Lock dollar | system, lock, padlock, locked, security, secure, password, private, protected, money, price, payment, cost, finance, usd |
| `lock-down` | Lock down | system, lock, padlock, locked, security, secure, password, private, protected, arrow-down, download, decrease, lower |
| `lock-exclamation` | Lock exclamation | system, lock, padlock, locked, security, secure, password, private, protected, warning, alert, error, important, attention |
| `lock-flame` | Lock flame | system, lock, padlock, locked, security, secure, password, private, protected, flame, fire, hot, burn, heat, trending |
| `lock-heart` | Lock heart | system, lock, padlock, locked, security, secure, password, private, protected, favorite, love, like, favourite |
| `lock-key` | Lock key | system, lock, padlock, locked, security, secure, password, private, protected, key, access, login, unlock, auth |
| `lock-minus` | Lock minus | system, lock, padlock, locked, security, secure, password, private, protected, remove, subtract, minus, delete |
| `lock-off` | Lock off | system, lock, padlock, unlocked, security, disabled, off-state, unavailable, off |
| `lock-open` | Lock open | system, unlock, unlocked, open, lock, padlock, security, access |
| `lock-open-2` | Lock open 2 | system, unlock, unlocked, open, lock, padlock, security, access |
| `lock-open-off` | Lock open off | system, unlock, unlocked, open, lock, padlock, disabled, off-state, unavailable, off |
| `lock-password` | Lock password | system, password, lock, pin, passcode, secure, credentials, authentication, protected |
| `lock-pause` | Lock pause | system, lock, padlock, locked, security, secure, password, private, protected, pause, paused, wait, hold, suspend |
| `lock-pin` | Lock pin | system, lock, padlock, locked, security, secure, password, private, protected, pin-code, passcode, pin, code, keypad |
| `lock-plus` | Lock plus | system, lock, padlock, locked, security, secure, password, private, protected, add, new, create, plus |
| `lock-question` | Lock question | system, lock, padlock, locked, security, secure, password, private, protected, help, question, faq, unknown, support |
| `lock-search` | Lock search | system, lock, padlock, locked, security, secure, password, private, protected, search, find, lookup, magnifier, explore |
| `lock-share` | Lock share | system, lock, padlock, locked, security, secure, password, private, protected, share, send, forward |
| `lock-spark` | Lock spark | system, lock, padlock, locked, security, secure, password, private, protected, spark, sparkle, magic, shine |
| `lock-square` | Lock square | system, lock, padlock, locked, secure, private, protected, square |
| `lock-square-rounded` | Lock square rounded | system, lock, padlock, locked, secure, private, protected, square-rounded, squircle, square, rounded |
| `lock-star` | Lock star | system, lock, padlock, locked, security, secure, password, private, protected, star, starred, favorite, rating, bookmark |
| `lock-up` | Lock up | system, lock, padlock, locked, security, secure, password, private, protected, arrow-up, upload, increase, raise |
| `lock-x` | Lock x | system, lock, padlock, locked, security, secure, password, private, protected, remove, delete, close, cancel, cross |
| `logout` | Logout | system, logout, log-out, sign-out, signout, exit, leave, arrow-right-from-bracket, account |
| `logout-2` | Logout 2 | system, logout, log-out, sign-out, signout, exit, leave, arrow-right-from-bracket, account |
| `luggage` | Luggage | system, luggage, suitcase, baggage, bag, travel, trip, vacation, holiday |
| `luggage-off` | Luggage off | system, luggage, suitcase, baggage, bag, travel, disabled, off-state, unavailable, off |
| `marquee` | Marquee | system, selection, select-tool, dashed, rectangle, crop, frame, area, bounding-box, drag-select, marquee |
| `marquee-2` | Marquee 2 | system, selection, select-tool, dashed, rectangle, crop, frame, area, bounding-box, drag-select, marquee |
| `marquee-off` | Marquee off | system, selection, deselect, dashed, rectangle, frame, area, disabled, slash, marquee, off |
| `matchstick` | Matchstick | system, match, fire, flame, burn, light, ignite, spark, campfire, matchstick |
| `menu` | Menu | system, hamburger, hamburger-menu, burger, bars, navigation, nav, lines, sidebar, toggle, menu |
| `menu-2` | Menu 2 | system, hamburger, hamburger-menu, burger, bars, navigation, nav, lines, sidebar, toggle, menu |
| `menu-3` | Menu 3 | system, hamburger, menu-alt, bars, navigation, lines, list, options, sidebar |
| `menu-4` | Menu 4 | system, hamburger, menu-alt, bars, navigation, lines, list, options, centered |
| `menu-deep` | Menu deep | system, nested-menu, submenu, hierarchy, indent, tree, hamburger, levels, navigation |
| `menu-order` | Menu order | system, reorder, sort, drag-handle, arrows, up-down, move, order, rearrange, menu |
| `meter-cube` | Meter cube | system, cubic-meter, m3, volume, capacity, unit, measurement, metric |
| `meter-square` | Meter square | system, square-meter, m2, area, surface, unit, measurement, metric |
| `minus-vertical` | Minus vertical | system, divider, separator, vertical-line, pipe, bar, line, subtract, minus, vertical |
| `mobiledata` | Mobiledata | system, mobile-data, data-transfer, cellular, 4g, 5g, network, arrows, upload, download, sync |
| `mobiledata-off` | Mobiledata off | system, mobile-data, cellular, network, offline, no-data, disabled, slash, mobiledata |
| `music-discount` | Music discount | system, song, audio, sound, note, melody, track, sale, promo, offer, percent, coupon, mp3, playlist, player |
| `new-section` | New section | system, add-section, insert, plus, layout, block, page, dashed, placeholder, new, section |
| `no-copyright` | No copyright | system, copyright-free, public-domain, copyleft, license, rights, cc0, creative-commons, no, copyright |
| `no-creative-commons` | No creative commons | system, creative-commons, cc, license, copyright, rights, restricted, no-cc, all-rights-reserved, proprietary, no, creative, commons |
| `no-derivatives` | No derivatives | system, creative-commons, cc, nd, license, copyright, rights, no-modifications, no-adaptations, by-nd, no, derivatives |
| `notification` | Notification | system, bell, alert, badge, dot, reminder, unread, inbox, message, new, notification |
| `notification-off` | Notification off | system, bell, alert, badge, reminder, muted, silent, disabled, slash, notification, off |
| `object-scan` | Object scan | system, scan, scanner, 3d-scan, object-detection, recognition, focus, frame, vision, ar |
| `outbound` | Outbound | system, outbound-link, external, arrow-up-right, export, outgoing, exit, circle, outbound |
| `outlet` | Outlet | system, socket, power-outlet, plug, electricity, power, wall-socket, electrical, outlet |
| `password` | Password | system, asterisks, hidden-text, input, field, masked, secret, credentials, pin, security, password |
| `password-fingerprint` | Password fingerprint | system, biometric, fingerprint, touch-id, login, authentication, unlock, security, password |
| `password-mobile-phone` | Password mobile phone | system, otp, sms-code, two-factor, 2fa, mobile, verification, login, authentication |
| `password-user` | Password user | system, login, credentials, username, user, account, authentication, sign-in, security |
| `paywall` | Paywall | system, premium, subscription, locked, paid-content, lock, pricing, member, upgrade |
| `photo-scan` | Photo scan | system, scan, image, recognition, picture, ocr, scanner, capture, camera, focus, vision, photo |
| `pin-end` | Pin end | system, pin, end, finish, destination, endpoint, marker, map-pin, location, waypoint |
| `pin-invoke` | Pin invoke | system, pin, invoke, trigger, call, activate, marker, map-pin, location, waypoint |
| `point` | Point | system, dot, circle, bullet, marker, spot, small-circle, point |
| `point-off` | Point off | system, dot, bullet, marker, no-dot, hidden, circle, spot, disabled, unavailable, inactive, point, off |
| `pointer` | Pointer | system, cursor, mouse-pointer, mouse, arrow, click, select, cursor-arrow, pointer |
| `pointer-2` | Pointer 2 | system, cursor, mouse-pointer, mouse, arrow, click, select, cursor-arrow, pointer |
| `pointer-bolt` | Pointer bolt | system, cursor, mouse-pointer, mouse, lightning, flash, power, energy, fast, arrow, click, pointer |
| `pointer-cancel` | Pointer cancel | system, cursor, mouse-pointer, mouse, cancel, block, stop, forbidden, ban, arrow, click |
| `pointer-check` | Pointer check | system, cursor, mouse-pointer, mouse, done, success, confirmed, approved, tick, verified, arrow, click |
| `pointer-code` | Pointer code | system, cursor, mouse-pointer, mouse, code, developer, programming, script, arrow, click |
| `pointer-cog` | Pointer cog | system, cursor, mouse-pointer, mouse, settings, gear, configuration, preferences, arrow, click |
| `pointer-collaboration` | Pointer collaboration | system, cursors, multiplayer, collaboration, presence, teamwork, co-editing, real-time, remote, figma, users, pointer |
| `pointer-collaboration-2` | Pointer collaboration 2 | system, cursors, multiplayer, collaboration, presence, teamwork, co-editing, real-time, remote, figma, users, pointer |
| `pointer-dollar` | Pointer dollar | system, cursor, mouse-pointer, mouse, money, price, payment, cost, usd, currency, arrow, click |
| `pointer-down` | Pointer down | system, cursor, mouse-pointer, mouse, download, arrow-down, decrease, lower, arrow, click |
| `pointer-exclamation` | Pointer exclamation | system, cursor, mouse-pointer, mouse, warning, alert, error, attention, important, arrow, click |
| `pointer-flame` | Pointer flame | system, cursor, mouse-pointer, mouse, arrow, click, select, cursor-arrow, pointer, flame, fire, hot, burn, heat, trending |
| `pointer-heart` | Pointer heart | system, cursor, mouse-pointer, mouse, favorite, love, like, wishlist, arrow, click |
| `pointer-key` | Pointer key | system, cursor, mouse-pointer, mouse, arrow, click, select, cursor-arrow, pointer, key, password, access, login, security, unlock, auth |
| `pointer-minus` | Pointer minus | system, cursor, mouse-pointer, mouse, remove, subtract, delete, less, arrow, click, minus |
| `pointer-off` | Pointer off | system, cursor, mouse-pointer, mouse, disabled, unavailable, inactive, hidden, arrow, click, pointer, off |
| `pointer-pause` | Pointer pause | system, cursor, mouse-pointer, mouse, pause, hold, suspended, wait, arrow, click, pointer |
| `pointer-pin` | Pointer pin | system, cursor, mouse-pointer, mouse, pinned, pushpin, location, attach, arrow, click |
| `pointer-plus` | Pointer plus | system, cursor, mouse-pointer, mouse, add, new, create, insert, arrow, click |
| `pointer-question` | Pointer question | system, cursor, mouse-pointer, mouse, help, faq, unknown, support, arrow, click |
| `pointer-search` | Pointer search | system, cursor, mouse-pointer, mouse, find, lookup, magnifier, browse, arrow, click |
| `pointer-share` | Pointer share | system, cursor, mouse-pointer, mouse, share, send, export, forward, arrow, click |
| `pointer-spark` | Pointer spark | system, cursor, mouse-pointer, mouse, arrow, click, select, cursor-arrow, pointer, spark, sparkle, magic, shine |
| `pointer-star` | Pointer star | system, cursor, mouse-pointer, mouse, favorite, featured, rating, bookmark, premium, arrow, click, pointer, star |
| `pointer-up` | Pointer up | system, cursor, mouse-pointer, mouse, upload, arrow-up, increase, raise, arrow, click |
| `pointer-x` | Pointer x | system, cursor, mouse-pointer, mouse, delete, remove, close, cancel, error, arrow, click |
| `pray` | Pray | system, prayer, praying, hands, religion, faith, worship, namaste, thanks, please, pray |
| `premium-rights` | Premium rights | system, royalties, copyright, licensing, premium, rights, money, dollar, payment, intellectual-property |
| `prism-light` | Prism light | system, light, refraction, spectrum, rainbow, dispersion, optics, physics, science, glass |
| `progress` | Progress | system, loading, loader, in-progress, status, pending, partial, percentage, spinner, indicator |
| `progress-alert` | Progress alert | system, progress, loading, warning, error, attention, important, status |
| `progress-bolt` | Progress bolt | system, progress, loading, lightning, flash, power, energy, fast, status |
| `progress-check` | Progress check | system, progress, loading, completed, done, success, finished, tick, task, status |
| `progress-down` | Progress down | system, progress, loading, download, downloading, arrow-down, status |
| `progress-help` | Progress help | system, progress, loading, help, question, unknown, faq, support, status |
| `progress-x` | Progress x | system, progress, loading, cancel, failed, error, abort, stop, close, status |
| `protocol` | Protocol | system, url, http, https, web, address, link, slashes, network, standard |
| `question-mark` | Question mark | system, help, question, faq, unknown, ask, support, info, query, mark |
| `recharging` | Recharging | system, charging, battery, power, charge, electricity, phone, recharging |
| `record-mail` | Record mail | system, voicemail, voice-message, message, voice, recording, phone, answering-machine, record, mail |
| `record-mail-off` | Record mail off | system, voicemail, voice-message, message, voice, recording, phone, answering-machine, disabled, unavailable, inactive, hidden, record, mail, off |
| `reduce-motion` | Reduce motion | system, accessibility, a11y, animation, motion, prefers-reduced-motion, settings, preferences, vestibular, reduce |
| `reorder` | Reorder | system, drag, sort, arrange, rearrange, order, list, move, drag-and-drop |
| `replace` | Replace | system, swap, exchange, switch, substitute, change, move, replace |
| `replace-off` | Replace off | system, swap, exchange, switch, substitute, change, move, disabled, unavailable, inactive, hidden, replace, off |
| `replace-user` | Replace user | system, switch-user, swap-user, change-user, substitute, account, user, person, exchange |
| `reserved-line` | Reserved line | system, reserved, reservation, booking, sign, table-sign, status, unavailable, line |
| `restore` | Restore | system, recover, restore-backup, undo, reset, revert, history, retrieve, backup |
| `rotate-3d` | Rotate 3D | system, rotate, 3d, rotation, orbit, model, view, 360 |
| `route-scan` | Route scan | system, route, path, tracking, gps, navigation, scan, directions, map |
| `sandbox` | Sandbox | system, sandpit, test, testing, playground, experiment, sand, bucket, kids |
| `scale` | Scale | system, balance, scales, justice, law, weigh, libra, legal, equality, scale |
| `scale-off` | Scale off | system, balance, scales, justice, weigh, law, libra, legal, disabled, unavailable, inactive, hidden, scale, off |
| `scale-outline` | Scale outline | system, weight, weighing-scale, bathroom-scale, weigh, diet, fitness, measurement, scale, outline |
| `scale-outline-off` | Scale outline off | system, weight, weighing-scale, weigh, diet, bathroom-scale, fitness, measurement, disabled, unavailable, inactive, hidden, scale, outline, off |
| `scan` | Scan | system, scanner, barcode, qr-code, document-scan, camera, viewfinder, focus, scan |
| `scan-cube` | Scan cube | system, 3d-scan, scan, cube, model, capture, augmented-reality, ar |
| `scan-eye` | Scan eye | system, eye-scan, retina, biometric, face-id, view, visibility, security, scan, eye |
| `scan-position` | Scan position | system, scan, position, target, locate, cursor, pointer, viewfinder |
| `search` | Search | system, find, magnifier, magnifying-glass, lookup, zoom, explore, query, browse, search |
| `search-off` | Search off | system, find, magnifier, magnifying-glass, no-results, not-found, lookup, zoom, disabled, unavailable, inactive, hidden, search, off |
| `secret-phrases` | Secret phrases | system, seed-phrase, recovery-phrase, mnemonic, wallet, crypto, backup, password, words, security |
| `select-all` | Select all | system, check-all, select-all, selection, highlight, checkbox, all |
| `settings` | Settings | system, cog, gear, preferences, configuration, options, config, setup, control, settings |
| `settings-2` | Settings 2 | system, cog, gear, preferences, configuration, options, config, setup, control, settings |
| `settings-ai` | Settings AI | system, cog, gear, preferences, ai, artificial-intelligence, machine-learning, smart, configuration, options, config, settings |
| `settings-automation` | Settings automation | system, cog, gear, preferences, automation, automate, workflow, auto, play, configuration, options, config, settings |
| `settings-bolt` | Settings bolt | system, cog, gear, preferences, lightning, flash, power, energy, fast, configuration, options, config |
| `settings-cancel` | Settings cancel | system, cog, gear, preferences, cancel, block, stop, forbidden, ban, configuration, options, config |
| `settings-check` | Settings check | system, cog, gear, preferences, done, success, confirmed, approved, tick, verified, configuration, options, config |
| `settings-code` | Settings code | system, cog, gear, preferences, code, developer, programming, script, configuration, options, config |
| `settings-cog` | Settings cog | system, cog, gear, preferences, settings, configuration, options, config |
| `settings-dollar` | Settings dollar | system, cog, gear, preferences, money, price, payment, cost, usd, currency, configuration, options, config |
| `settings-down` | Settings down | system, cog, gear, preferences, download, arrow-down, decrease, lower, configuration, options, config |
| `settings-exclamation` | Settings exclamation | system, cog, gear, preferences, warning, alert, error, attention, important, configuration, options, config |
| `settings-flame` | Settings flame | system, cog, gear, preferences, configuration, options, config, setup, control, settings, flame, fire, hot, burn, heat, trending |
| `settings-heart` | Settings heart | system, cog, gear, preferences, favorite, love, like, wishlist, configuration, options, config |
| `settings-key` | Settings key | system, cog, gear, preferences, configuration, options, config, setup, control, settings, key, password, access, login, security, unlock, auth |
| `settings-minus` | Settings minus | system, cog, gear, preferences, remove, subtract, delete, less, configuration, options, config |
| `settings-off` | Settings off | system, cog, gear, preferences, disabled, unavailable, inactive, hidden, configuration, options, config, settings, off |
| `settings-pause` | Settings pause | system, cog, gear, preferences, pause, hold, suspended, wait, configuration, options, config |
| `settings-pin` | Settings pin | system, cog, gear, preferences, pinned, pushpin, location, attach, configuration, options, config |
| `settings-plus` | Settings plus | system, cog, gear, preferences, add, new, create, insert, configuration, options, config |
| `settings-question` | Settings question | system, cog, gear, preferences, help, faq, unknown, support, configuration, options, config |
| `settings-search` | Settings search | system, cog, gear, preferences, find, lookup, magnifier, browse, configuration, options, config, search |
| `settings-share` | Settings share | system, cog, gear, preferences, share, send, export, forward, configuration, options, config |
| `settings-spark` | Settings spark | system, cog, gear, preferences, ai, magic, sparkle, smart, configuration, options, config, settings, spark |
| `settings-star` | Settings star | system, cog, gear, preferences, favorite, featured, rating, bookmark, premium, configuration, options, config |
| `settings-up` | Settings up | system, cog, gear, preferences, upload, arrow-up, increase, raise, configuration, options, config |
| `settings-x` | Settings x | system, cog, gear, preferences, delete, remove, close, cancel, error, configuration, options, config |
| `share` | Share | system, share-nodes, network, connect, social, send, link, distribute, share |
| `share-off` | Share off | system, share-nodes, network, unshare, private, connect, social, send, disabled, unavailable, inactive, hidden, share, off |
| `shield` | Shield | system, security, protection, protect, guard, safety, secure, defense, antivirus, shield |
| `shield-bolt` | Shield bolt | system, security, protection, protect, lightning, flash, power, energy, fast, guard, safety, secure, bolt |
| `shield-cancel` | Shield cancel | system, security, protection, protect, cancel, block, stop, forbidden, ban, guard, safety, secure |
| `shield-check` | Shield check | system, security, protection, protect, verified, secured, safe, approved, check, tick, guard, safety, secure, shield |
| `shield-checkered` | Shield checkered | system, security, protection, shield, coat-of-arms, crest, knight, heraldry, guard, checkered |
| `shield-chevron` | Shield chevron | system, security, protection, shield, badge, rank, military, crest, guard, chevron |
| `shield-code` | Shield code | system, security, protection, protect, code, developer, programming, script, guard, safety, secure, shield |
| `shield-cog` | Shield cog | system, security, protection, protect, settings, gear, configuration, preferences, guard, safety, secure, shield |
| `shield-dollar` | Shield dollar | system, security, protection, protect, money, price, payment, cost, usd, currency, guard, safety, secure |
| `shield-down` | Shield down | system, security, protection, protect, download, arrow-down, decrease, lower, guard, safety, secure |
| `shield-exclamation` | Shield exclamation | system, security, protection, protect, warning, alert, error, attention, important, guard, safety, secure |
| `shield-flame` | Shield flame | system, security, protection, protect, guard, safety, secure, defense, antivirus, shield, flame, fire, hot, burn, heat, trending |
| `shield-half` | Shield half | system, security, protection, shield, half, partial, safety, guard, secure |
| `shield-heart` | Shield heart | system, security, protection, protect, favorite, love, like, wishlist, guard, safety, secure |
| `shield-key` | Shield key | system, security, protection, protect, guard, safety, secure, defense, antivirus, shield, key, password, access, login, unlock, auth |
| `shield-lock` | Shield lock | system, security, protection, protect, lock, locked, private, encrypted, password, guard, safety, secure, shield |
| `shield-minus` | Shield minus | system, security, protection, protect, remove, subtract, delete, less, guard, safety, secure |
| `shield-off` | Shield off | system, security, protection, protect, unprotected, insecure, disabled, unsafe, guard, safety, secure, shield, off |
| `shield-pause` | Shield pause | system, security, protection, protect, pause, hold, suspended, wait, guard, safety, secure |
| `shield-pin` | Shield pin | system, security, protection, protect, pinned, pushpin, location, attach, guard, safety, secure |
| `shield-plus` | Shield plus | system, security, protection, protect, add, new, create, insert, guard, safety, secure |
| `shield-question` | Shield question | system, security, protection, protect, help, faq, unknown, support, guard, safety, secure |
| `shield-search` | Shield search | system, security, protection, protect, find, lookup, magnifier, browse, guard, safety, secure |
| `shield-share` | Shield share | system, security, protection, protect, share, send, export, forward, guard, safety, secure |
| `shield-spark` | Shield spark | system, security, protection, protect, guard, safety, secure, defense, antivirus, shield, spark, sparkle, magic, shine |
| `shield-star` | Shield star | system, security, protection, protect, favorite, featured, rating, bookmark, premium, guard, safety, secure |
| `shield-up` | Shield up | system, security, protection, protect, upload, arrow-up, increase, raise, guard, safety, secure |
| `shield-x` | Shield x | system, security, protection, protect, unprotected, insecure, unsafe, error, not-secure, guard, safety, secure, shield |
| `slashes` | Slashes | system, double-slash, comment, code, separator, divide, slashes |
| `social` | Social | system, community, network, people, connections, group, society, social |
| `social-off` | Social off | system, community, network, people, connections, group, society, disabled, unavailable, inactive, hidden, social, off |
| `sort-ascending-shapes` | Sort ascending shapes | system, sort, ascending, asc, order, arrange, shapes |
| `sort-ascending-small-big` | Sort ascending small big | system, sort, ascending, asc, order, size, arrange |
| `sort-descending-shapes` | Sort descending shapes | system, sort, descending, desc, order, arrange, shapes |
| `sort-descending-small-big` | Sort descending small big | system, sort, descending, desc, order, size, arrange |
| `sos` | Sos | system, help, emergency, distress, signal, alert, rescue, sos |
| `spaces` | Spaces | system, workspaces, spaces, circles, overlap, groups |
| `sparkles` | Sparkles | system, stars, shine, glitter, magic, ai, new, clean, sparkles |
| `spiral` | Spiral | system, swirl, hypnosis, spin, rotate, vortex, twirl, loop, whirl, spiral |
| `spiral-off` | Spiral off | system, swirl, hypnosis, spin, rotate, vortex, twirl, loop, disabled, unavailable, inactive, hidden, spiral, off |
| `spray` | Spray | system, spray-can, aerosol, paint, graffiti, cleaning, spray |
| `spy` | Spy | system, incognito, private-browsing, privacy, anonymous, secret, agent, detective, spy |
| `spy-off` | Spy off | system, incognito, private-browsing, privacy, anonymous, secret, agent, detective, disabled, unavailable, inactive, hidden, spy, off |
| `square-f0` | Square f0 | system, function-key, f0, keyboard, key, button, hotkey, shortcut, square |
| `square-f1` | Square f1 | system, function-key, f1, keyboard, key, button, hotkey, shortcut, square |
| `square-f2` | Square f2 | system, function-key, f2, keyboard, key, button, hotkey, shortcut, square |
| `square-f3` | Square f3 | system, function-key, f3, keyboard, key, button, hotkey, shortcut, square |
| `square-f4` | Square f4 | system, function-key, f4, keyboard, key, button, hotkey, shortcut, square |
| `square-f5` | Square f5 | system, function-key, f5, keyboard, key, button, hotkey, shortcut, square |
| `square-f6` | Square f6 | system, function-key, f6, keyboard, key, button, hotkey, shortcut, square |
| `square-f7` | Square f7 | system, function-key, f7, keyboard, key, button, hotkey, shortcut, square |
| `square-f8` | Square f8 | system, function-key, f8, keyboard, key, button, hotkey, shortcut, square |
| `square-f9` | Square f9 | system, function-key, f9, keyboard, key, button, hotkey, shortcut, square |
| `stack-back` | Stack back | system, layers, send-to-back, arrange, order, z-index, depth, background, bottom |
| `stack-backward` | Stack backward | system, layers, send-backward, arrange, order, z-index, depth, move-down, z-order, stacked |
| `stack-forward` | Stack forward | system, layers, bring-forward, arrange, order, z-index, depth, move-up, z-order, stacked |
| `stack-front` | Stack front | system, layers, bring-to-front, arrange, order, z-index, depth, foreground, top, front |
| `stack-middle` | Stack middle | system, layers, arrange, order, z-index, depth, center, middle, z-order, stacked |
| `star` | Star | system, favorite, rating, rate, review, bookmark, like, featured, favourite, star |
| `star-half` | Star half | system, rating, half-star, rate, review, score, favorite, partial, stars, rating-star, star, half |
| `star-off` | Star off | system, unfavorite, favorite, rating, bookmark, disabled, inactive, remove, stars, rating-star, star, off |
| `stars` | Stars | system, sparkle, rating, favorites, night, sky, space, magic, shine, stars |
| `stars-off` | Stars off | system, sparkle, rating, favorites, night, sky, space, disabled, inactive, stars |
| `status-change` | Status change | system, status, state, toggle, switch, available, unavailable, online, offline, presence, change |
| `steam` | Steam | system, valve, gaming, games, platform, store, pc-gaming, app, network, nodes, steam |
| `stereo-glasses` | Stereo glasses | system, 3d, glasses, cinema, movie, film, eyewear, anaglyph, 3d-glasses, vr, stereo |
| `stopwatch` | Stopwatch | system, timer, time, chronometer, stop-watch, clock, race, lap, countdown, stopwatch |
| `subtask` | Subtask | system, subtask, task, todo, checklist, hierarchy, tree, project, management |
| `swipe` | Swipe | system, gesture, touch, swipe, slide, drag, hand, mobile, finger |
| `tab-close` | Tab close | system, tab, close, browser, window, panel, dismiss, remove, close-tab, x |
| `table-dashed` | Table dashed | system, table, dashed, grid, spreadsheet, placeholder, draft, cells, excel, sheet |
| `tabs` | Tabs | system, tabs, browser, tabbed, panel, navigation, window, ui, tab, tabbed-navigation |
| `telescope` | Telescope | system, astronomy, space, stars, observe, observatory, explore, discover, telescopic, science, telescope |
| `telescope-off` | Telescope off | system, astronomy, space, stars, observe, disabled, inactive, telescopic, science, telescope, off |
| `text-scan-2` | Text scan 2 | system, ocr, scan, text-recognition, document, extract, read, capture, formula, text |
| `text-scan-ai` | Text scan AI | system, ocr, ai, artificial-intelligence, scan, text-recognition, document, extract, formula, text |
| `texture` | Texture | system, pattern, texture, background, fabric, surface, grain, material, formula, noise |
| `tilde` | Tilde | system, tilde, approximately, approx, wave, symbol, keyboard, math, swung-dash |
| `time-duration-0` | Time duration 0 | system, duration, zero, timer, time, clock, reset, start, none |
| `time-duration-10` | Time duration 10 | system, duration, ten, 10-minutes, minutes, timer, time, clock, interval |
| `time-duration-15` | Time duration 15 | system, duration, fifteen, 15-minutes, quarter-hour, minutes, timer, time, clock |
| `time-duration-30` | Time duration 30 | system, duration, thirty, 30-minutes, half-hour, minutes, timer, time, clock |
| `time-duration-45` | Time duration 45 | system, duration, forty-five, 45-minutes, three-quarters, minutes, timer, time, clock |
| `time-duration-5` | Time duration 5 | system, duration, five, 5-minutes, minutes, timer, time, clock, interval |
| `time-duration-60` | Time duration 60 | system, duration, sixty, 60-minutes, hour, one-hour, timer, time, clock |
| `time-duration-90` | Time duration 90 | system, duration, ninety, 90-minutes, hour-and-half, timer, time, clock, minutes |
| `time-duration-off` | Time duration off | system, duration, timer, time, clock, disabled, inactive, minutes, no-timer, off |
| `timeline` | Timeline | system, timeline, history, roadmap, progress, events, process, steps, chronology |
| `timezone` | Timezone | system, time-zone, timezone, utc, gmt, world-clock, offset, region, clock |
| `toggle-left` | Toggle left | system, toggle, switch, off, on-off, checkbox, setting, control, disabled, left |
| `toggle-right` | Toggle right | system, toggle, switch, on, on-off, checkbox, setting, control, enabled, right |
| `toilet-paper` | Toilet paper | system, toilet-paper, toilet-roll, tissue, bathroom, restroom, wc, hygiene, toilet, paper |
| `toilet-paper-off` | Toilet paper off | system, toilet-paper, toilet-roll, tissue, bathroom, wc, disabled, inactive, toilet, paper, off |
| `tool` | Tool | system, wrench, spanner, tool, repair, fix, settings, maintenance, tools |
| `tooltip` | Tooltip | system, tooltip, hint, popover, info, help, hover, callout, tools, tip |
| `transfer` | Transfer | system, transfer, swap, exchange, arrows, move, send, receive, transaction |
| `transfer-vertical` | Transfer vertical | system, transfer, swap, exchange, arrows, up-down, sort, vertical, transaction |
| `trash` | Trash | system, delete, remove, bin, garbage, rubbish, waste-basket, trash-can, recycle-bin, trash |
| `trash-off` | Trash off | system, delete, remove, bin, garbage, trash-can, disabled, inactive, waste, rubbish, trash, off |
| `trash-x` | Trash x | system, delete, remove, bin, garbage, trash-can, empty-trash, discard, waste, rubbish, trash |
| `trowel` | Trowel | system, trowel, garden, gardening, tool, masonry, construction, plaster, spade |
| `uhd` | Uhd | system, uhd, 4k, ultra-hd, resolution, video, quality, display, ultra-high-definition |
| `universe` | Universe | system, universe, galaxy, cosmos, space, orbit, planets, solar-system, stars |
| `urgent` | Urgent | system, urgent, alarm, siren, emergency, alert, important, priority, beacon |
| `user` | User | system, person, account, profile, avatar, member, people, human, login, identity, user |
| `user-bitcoin` | User bitcoin | system, person, account, profile, avatar, member, crypto, cryptocurrency, btc, blockchain, wallet, investor |
| `user-bolt` | User bolt | system, person, account, profile, avatar, member, lightning, fast, flash, power, energy, power-user |
| `user-cancel` | User cancel | system, person, account, profile, avatar, member, cancel, blocked, ban, stop, abort, deny, user |
| `user-check` | User check | system, person, account, profile, avatar, member, verified, approved, confirmed, done, success, tick, user, check |
| `user-circle` | User circle | system, avatar, profile, account, person, user-profile, circle, login, user-avatar, user |
| `user-code` | User code | system, person, account, profile, avatar, member, developer, programmer, engineer, coder |
| `user-cog` | User cog | system, person, account, profile, avatar, member, settings, gear, account-settings, preferences, configure, admin |
| `user-dollar` | User dollar | system, person, account, profile, avatar, member, money, payment, salary, finance, customer, client, usd |
| `user-down` | User down | system, person, account, profile, avatar, member, arrow-down, download, demote, lower, user |
| `user-edit` | User edit | system, person, account, profile, avatar, member, edit, pencil, modify, edit-profile, update |
| `user-exclamation` | User exclamation | system, person, account, profile, avatar, member, warning, alert, error, attention, important, report, user, exclamation |
| `user-flame` | User flame | system, person, account, profile, avatar, member, people, human, login, identity, user, flame, fire, hot, burn, heat, trending |
| `user-heart` | User heart | system, person, account, profile, avatar, member, favorite, love, like, follower, fan |
| `user-hexagon` | User hexagon | system, person, account, profile, avatar, member, hexagon, badge, shape |
| `user-minus` | User minus | system, person, account, profile, avatar, member, remove, delete, unfollow, unsubscribe, subtract, user, minus |
| `user-off` | User off | system, person, account, profile, avatar, member, disabled, inactive, blocked, deactivated, offline, user, off |
| `user-pause` | User pause | system, person, account, profile, avatar, member, paused, suspended, hold, away, inactive |
| `user-pentagon` | User pentagon | system, person, account, profile, avatar, member, pentagon, badge, shape |
| `user-pin` | User pin | system, person, account, profile, avatar, member, location, marker, place, map, address |
| `user-plus` | User plus | system, person, account, profile, avatar, member, add, new, invite, follow, register, signup, subscribe, user, plus |
| `user-question` | User question | system, person, account, profile, avatar, member, help, unknown, faq, ask, support, anonymous, guest |
| `user-scan` | User scan | system, face-id, face-recognition, biometric, scan, identity, verification, user, authentication |
| `user-search` | User search | system, person, account, profile, avatar, member, search, find, lookup, magnifier, directory, user |
| `user-share` | User share | system, person, account, profile, avatar, member, share, send, forward, invite, refer |
| `user-shield` | User shield | system, person, account, profile, avatar, member, security, protection, admin, privacy, secure, guard, shield |
| `user-spark` | User spark | system, person, account, profile, avatar, member, people, human, login, identity, user, spark, sparkle, magic, shine |
| `user-square` | User square | system, person, account, profile, avatar, member, square, badge, frame |
| `user-square-rounded` | User square rounded | system, person, account, profile, avatar, member, square, rounded, squircle, badge, frame |
| `user-star` | User star | system, person, account, profile, avatar, member, favorite, featured, vip, rating, bookmark |
| `user-up` | User up | system, person, account, profile, avatar, member, arrow-up, upload, promote, raise |
| `user-x` | User x | system, person, account, profile, avatar, member, remove, delete, cancel, close, block, unfollow, user |
| `users` | Users | system, people, group, team, persons, accounts, members, community, user, users |
| `users-bolt` | Users bolt | system, people, group, team, persons, accounts, members, community, user, users, lightning, flash, energy, fast, power, bolt |
| `users-cancel` | Users cancel | system, people, group, team, persons, accounts, members, community, user, users, forbidden, stop, cancel, abort, blocked, denied |
| `users-check` | Users check | system, people, group, team, persons, accounts, members, community, user, users, check, done, success, confirmed, approved, verified |
| `users-code` | Users code | system, people, group, team, persons, accounts, members, community, user, users, developer, programming, code, embed, coding, script |
| `users-cog` | Users cog | system, people, group, team, persons, accounts, members, community, user, users, settings, cog, gear, configure, preferences, options |
| `users-dollar` | Users dollar | system, people, group, team, persons, accounts, members, community, user, users, money, payment, price, cost, usd, finance, currency, dollar |
| `users-down` | Users down | system, people, group, team, persons, accounts, members, community, user, users, arrow-down, download, decrease, lower, down |
| `users-exclamation` | Users exclamation | system, people, group, team, persons, accounts, members, community, user, users, warning, alert, error, attention, important, exclamation |
| `users-group` | Users group | system, people, group, team, persons, community, organization, members, crowd |
| `users-heart` | Users heart | system, people, group, team, persons, accounts, members, community, user, users, favorite, love, like, heart, favourite, wishlist |
| `users-minus` | Users minus | system, people, group, team, remove, delete, subtract, members, user |
| `users-pause` | Users pause | system, people, group, team, persons, accounts, members, community, user, users, hold, paused, wait, suspend, pause, break |
| `users-pin` | Users pin | system, people, group, team, persons, accounts, members, community, user, users, location, marker, place, map-pin, pinned, pin, gps |
| `users-plus` | Users plus | system, people, group, team, add, invite, new, members, user |
| `users-question` | Users question | system, people, group, team, persons, accounts, members, community, user, users, help, unknown, faq, support, ask, question |
| `users-search` | Users search | system, people, group, team, persons, accounts, members, community, user, users, find, lookup, magnifier, search, zoom, magnifying-glass |
| `users-share` | Users share | system, people, group, team, persons, accounts, members, community, user, users, send, forward, export, social, share, distribute |
| `users-star` | Users star | system, people, group, team, persons, accounts, members, community, user, users, favorite, rating, bookmark, featured, starred, star |
| `users-up` | Users up | system, people, group, team, persons, accounts, members, community, user, users, arrow-up, upload, increase, raise, up |
| `users-x` | Users x | system, people, group, team, persons, accounts, members, community, user, users, remove, delete, close, cancel, error, clear, x |
| `vacuum-cleaner` | Vacuum cleaner | system, vacuum, hoover, robot-vacuum, roomba, cleaning, housework, home, cleaner |
| `vault` | Vault | system, vault, safe, security, bank, lock, secure, storage, money |
| `view-360` | View 360 | system, 360, panorama, panoramic, degrees, rotate, view, vr, 360-view |
| `view-360-arrow` | View 360 arrow | system, 360, panorama, panoramic, degrees, rotate, view, vr, arrow |
| `view-360-number` | View 360 number | system, 360, panorama, panoramic, degrees, rotate, view, vr, 360-view, number |
| `view-360-off` | View 360 off | system, 360, panorama, panoramic, degrees, view, disabled, inactive, 360-view, off |
| `viewport-short` | Viewport short | system, viewport, short, shrink, height, compress, collapse, responsive, arrows |
| `viewport-tall` | Viewport tall | system, viewport, tall, expand, height, stretch, responsive, arrows, screen |
| `vip` | VIP | system, vip, premium, exclusive, member, membership, vip-access, vip-pass, premium-member |
| `vip-2` | VIP 2 | system, vip, premium, exclusive, member, membership, vip-access, vip-pass, premium-member |
| `vip-off` | VIP off | system, vip, premium, exclusive, member, disabled, inactive, vip-access, vip-pass, off |
| `virtual-space` | Virtual space | system, virtual-reality, vr, metaverse, 3d, space, immersive, augmented-reality, vr-headset, virtual |
| `vs` | Vs | system, versus, vs, compare, comparison, battle, match, fight, opponents |
| `wallpaper` | Wallpaper | system, wallpaper, background, image, picture, decor, bricks, backdrop, desktop-background |
| `wallpaper-off` | Wallpaper off | system, wallpaper, background, image, picture, disabled, inactive, bricks, backdrop, off |
| `wand` | Wand | system, magic, magic-wand, wizard, auto, ai, sparkle, tool, magic-trick, wand |
| `wand-off` | Wand off | system, magic, magic-wand, wizard, tool, disabled, inactive, magic-trick, magic-off, wand, off |
| `wave-saw-tool` | Wave saw tool | system, sawtooth, wave, waveform, signal, oscillator, audio, synth, sound-wave, saw, tool |
| `wave-sine` | Wave sine | system, sine, wave, waveform, signal, oscillator, audio, frequency, sound-wave |
| `wave-square` | Wave square | system, square-wave, wave, waveform, signal, pulse, digital, oscillator, sound-wave, square |
| `waves-electricity` | Waves electricity | system, electricity, electric, current, power, energy, waves, signal, sound-wave, voltage |
| `weight` | Weight | system, weight, kettlebell, scale, mass, heavy, gym, fitness, kg |
| `window-maximize` | Window maximize | system, maximize, fullscreen, expand, enlarge, window, resize, gust, windows, maximise |
| `window-minimize` | Window minimize | system, minimize, shrink, collapse, window, resize, gust, windows, minimise, hide |
| `x` | X | system, close, cancel, remove, delete, dismiss, exit, clear, cross, times, multiply, x |
| `x-mark` | X mark | system, close, cancel, remove, delete, dismiss, exit, clear, cross, times, x |
| `xd` | Xd | system, xd, laugh, lol, emoticon, funny, smiley, haha, emoji |
| `xxx` | Xxx | system, xxx, adult, nsfw, explicit, mature, restricted, 18-plus, censored |
| `zoom-scan` | Zoom scan | system, zoom, magnifier, magnifying-glass, search, scan, focus, analyze, inspect |
| `zzz` | Zzz | system, sleep, sleeping, snooze, rest, nap, idle, sleepy, tired, asleep, zzz |
| `zzz-off` | Zzz off | system, sleep, sleeping, snooze, wake, awake, disabled, sleepy, wake-up, zzz, off |
| `git-branch` | Git branch | version-control, git, branch, vcs, source-control, repository, github, gitlab, code |
| `git-branch-check` | Git branch check | version-control, git, branch, merged, done, success, checks-passed, github, approved, check |
| `git-branch-deleted` | Git branch deleted | version-control, git, branch, deleted, removed, vcs, github, gitlab, repository |
| `git-branch-x` | Git branch x | version-control, git, branch, delete, remove, close, cancel, failed, github |
| `git-cherry-pick` | Git cherry pick | version-control, git, cherry-pick, commit, vcs, github, gitlab, repository, pick, cherry |
| `git-commit` | Git commit | version-control, git, commit, vcs, history, changes, github, gitlab, repository, push |
| `git-compare` | Git compare | version-control, git, compare, diff, difference, changes, github, gitlab, review |
| `git-fork` | Git fork | version-control, git, fork, branch, copy, vcs, github, gitlab, repository, open-source |
| `git-merge` | Git merge | version-control, git, merge, branch, combine, vcs, github, gitlab, repository |
| `git-merge-ai` | Git merge AI | version-control, git, merge, branch, combine, vcs, github, gitlab, repository, ai, artificial-intelligence, smart, sparkle |
| `git-merge-queue` | Git merge queue | version-control, git, merge-queue, queue, merge, ci, pipeline, github, automation |
| `git-pull-request` | Git pull request | version-control, git, pull-request, pr, merge-request, mr, code-review, github, gitlab, pull, request |
| `git-pull-request-closed` | Git pull request closed | version-control, git, pull-request, pr, closed, merge-request, rejected, github, gitlab, pull, request |
| `git-pull-request-closed-ai` | Git pull request closed AI | version-control, git, pull-request, pr, closed, merge-request, rejected, github, gitlab, pull, request, ai, artificial-intelligence, sparkle |
| `git-pull-request-conflict` | Git pull request conflict | version-control, git, pull-request, pr, merge-conflict, conflict, rebase, github, gitlab |
| `git-pull-request-draft` | Git pull request draft | version-control, git, pull-request, pr, draft, work-in-progress, wip, github, gitlab, pull, request |
| `git-pull-request-draft-ai` | Git pull request draft AI | version-control, git, pull-request, pr, draft, work-in-progress, wip, github, gitlab, pull, request, ai, artificial-intelligence, sparkle |
| `git-pull-request-locked` | Git pull request locked | version-control, git, pull-request, pr, locked, protected, secure, github, gitlab, pull, request |
| `git-pull-request-locked-ai` | Git pull request locked AI | version-control, git, pull-request, pr, locked, protected, secure, github, gitlab, pull, request, ai, artificial-intelligence, sparkle |
| `git-pull-request-unlisted` | Git pull request unlisted | version-control, git, pull-request, pr, unlisted, hidden, private, github, gitlab, pull, request |
| `chart-arcs` | Chart arcs | charts, chart, graph, statistics, analytics, data, report, diagram, arcs, radial, progress, gauge, visualization |
| `chart-arcs-3` | Chart arcs 3 | charts, chart, graph, statistics, analytics, data, report, diagram, arcs, radial, progress, gauge, visualization |
| `chart-area` | Chart area | charts, chart, graph, statistics, analytics, data, report, diagram, area-chart, area, trend, visualization |
| `chart-area-line` | Chart area line | charts, chart, graph, statistics, analytics, data, report, diagram, area-chart, line-chart, area, trend, visualization, line |
| `chart-arrows` | Chart arrows | charts, chart, graph, statistics, analytics, data, report, diagram, arrows, trend, growth, progress, horizontal, visualization |
| `chart-arrows-vertical` | Chart arrows vertical | charts, chart, graph, statistics, analytics, data, report, diagram, arrows, trend, growth, progress, vertical, visualization |
| `chart-bar` | Chart bar | charts, chart, graph, statistics, analytics, data, report, diagram, bar-chart, bars, histogram, column, visualization, bar |
| `chart-bar-off` | Chart bar off | charts, chart, graph, statistics, analytics, data, report, diagram, disabled, off, unavailable, inactive, bar-chart, no-data, visualization, bar |
| `chart-bar-popular` | Chart bar popular | charts, chart, graph, statistics, analytics, data, report, diagram, bar-chart, popular, trending, ranking, visualization |
| `chart-bubble` | Chart bubble | charts, chart, graph, statistics, analytics, data, report, diagram, bubble-chart, bubbles, visualization, bubble |
| `chart-candle` | Chart candle | charts, chart, graph, statistics, analytics, data, report, diagram, candlestick, stock, trading, finance, market, visualization, candle |
| `chart-circles` | Chart circles | charts, chart, graph, statistics, analytics, data, report, diagram, circles, venn, overlap, visualization |
| `chart-cohort` | Chart cohort | charts, chart, graph, statistics, analytics, data, report, diagram, cohort, retention, table, heatmap, visualization |
| `chart-column` | Chart column | charts, chart, graph, statistics, analytics, data, report, diagram, column-chart, bar-chart, bars, vertical, visualization |
| `chart-covariate` | Chart covariate | charts, chart, graph, statistics, analytics, data, report, diagram, covariate, correlation, regression, trend-line, scatter, visualization |
| `chart-donut` | Chart donut | charts, chart, graph, statistics, analytics, data, report, diagram, donut-chart, doughnut, ring, pie, visualization, donut |
| `chart-donut-2` | Chart donut 2 | charts, chart, graph, statistics, analytics, data, report, diagram, donut-chart, doughnut, ring, pie, visualization, donut |
| `chart-donut-3` | Chart donut 3 | charts, chart, graph, statistics, analytics, data, report, diagram, donut-chart, doughnut, ring, pie, visualization, donut |
| `chart-donut-4` | Chart donut 4 | charts, chart, graph, statistics, analytics, data, report, diagram, donut-chart, doughnut, ring, pie, visualization, donut |
| `chart-dots` | Chart dots | charts, chart, graph, statistics, analytics, data, report, diagram, dots, scatter, plot, points, visualization |
| `chart-dots-2` | Chart dots 2 | charts, chart, graph, statistics, analytics, data, report, diagram, dots, scatter, plot, points, visualization |
| `chart-dots-3` | Chart dots 3 | charts, chart, graph, statistics, analytics, data, report, diagram, dots, scatter, plot, points, visualization |
| `chart-funnel` | Chart funnel | charts, chart, graph, statistics, analytics, data, report, diagram, funnel, conversion, sales-funnel, pipeline, visualization |
| `chart-gantt` | Chart gantt | charts, chart, graph, gantt, timeline, schedule, planning, project |
| `chart-grid-dots` | Chart grid dots | charts, chart, graph, statistics, analytics, data, report, diagram, grid, dots, dot-plot, matrix, visualization |
| `chart-histogram` | Chart histogram | charts, chart, graph, statistics, analytics, data, report, diagram, histogram, distribution, bell-curve, visualization |
| `chart-infographic` | Chart infographic | charts, chart, graph, statistics, analytics, data, report, diagram, infographic, dashboard, visualization |
| `chart-line` | Chart line | charts, chart, graph, statistics, analytics, data, report, diagram, line-chart, trend, growth, visualization, line |
| `chart-pie` | Chart pie | charts, chart, graph, statistics, analytics, data, report, diagram, pie-chart, pie, percentage, visualization |
| `chart-pie-2` | Chart pie 2 | charts, chart, graph, statistics, analytics, data, report, diagram, pie-chart, pie, percentage, visualization |
| `chart-pie-3` | Chart pie 3 | charts, chart, graph, statistics, analytics, data, report, diagram, pie-chart, pie, percentage, visualization |
| `chart-pie-4` | Chart pie 4 | charts, chart, graph, statistics, analytics, data, report, diagram, pie-chart, pie, percentage, visualization |
| `chart-pie-off` | Chart pie off | charts, chart, graph, statistics, analytics, data, report, diagram, disabled, off, unavailable, inactive, pie-chart, visualization, pie |
| `chart-ppf` | Chart ppf | charts, chart, graph, statistics, analytics, data, report, diagram, ppf, production-possibility-frontier, curve, economics, visualization |
| `chart-radar` | Chart radar | charts, chart, graph, statistics, analytics, data, report, diagram, radar-chart, spider-chart, web-chart, visualization, radar |
| `chart-sankey` | Chart sankey | charts, chart, graph, statistics, analytics, data, report, diagram, sankey, flow, visualization |
| `chart-scatter` | Chart scatter | charts, chart, graph, statistics, analytics, data, report, diagram, scatter, scatter-plot, plot, points, visualization |
| `chart-scatter-3d` | Chart scatter 3D | charts, chart, graph, statistics, analytics, data, report, diagram, scatter, scatter-plot, 3d, plot, visualization |
| `chart-treemap` | Chart treemap | charts, chart, graph, statistics, analytics, data, report, diagram, treemap, hierarchy, blocks, visualization |
| `trending-up-down` | Trending up down | charts, trend, up, down, volatility, fluctuation, chart, statistics, market |
| `circuit-ammeter` | Circuit ammeter | electrical, ammeter, current, amperes, amp, meter, measure, circuit, electronics, schematic, diagram, electricity, component |
| `circuit-battery` | Circuit battery | electrical, battery, cell, power, dc, voltage, source, circuit, electronics, schematic, diagram, electricity, component |
| `circuit-bulb` | Circuit bulb | electrical, bulb, lamp, light, lightbulb, circuit, electronics, schematic, diagram, electricity, component |
| `circuit-capacitor` | Circuit capacitor | electrical, capacitor, charge, condenser, circuit, electronics, schematic, diagram, electricity, component |
| `circuit-capacitor-polarized` | Circuit capacitor polarized | electrical, capacitor, polarized, electrolytic, charge, circuit, electronics, schematic, diagram, electricity, component |
| `circuit-cell` | Circuit cell | electrical, cell, battery, power, dc, voltage, circuit, electronics, schematic, diagram, electricity, component |
| `circuit-cell-plus` | Circuit cell plus | electrical, cell, battery, positive, plus, power, voltage, circuit, electronics, schematic, diagram, electricity, component |
| `circuit-changeover` | Circuit changeover | electrical, changeover, switch, toggle, spdt, relay, circuit, electronics, schematic, diagram, electricity, component |
| `circuit-diode` | Circuit diode | electrical, diode, semiconductor, led, rectifier, circuit, electronics, schematic, diagram, electricity, component |
| `circuit-diode-zener` | Circuit diode zener | electrical, zener, diode, semiconductor, voltage-regulator, circuit, electronics, schematic, diagram, electricity, component |
| `circuit-ground` | Circuit ground | electrical, ground, earth, gnd, circuit, electronics, schematic, diagram, electricity, component |
| `circuit-ground-digital` | Circuit ground digital | electrical, ground, digital, gnd, earth, circuit, electronics, schematic, diagram, electricity, component |
| `circuit-inductor` | Circuit inductor | electrical, inductor, coil, inductance, circuit, electronics, schematic, diagram, electricity, component |
| `circuit-motor` | Circuit motor | electrical, motor, engine, electric-motor, circuit, electronics, schematic, diagram, electricity, component |
| `circuit-pushbutton` | Circuit pushbutton | electrical, pushbutton, button, switch, push, momentary, circuit, electronics, schematic, diagram, electricity, component |
| `circuit-resistor` | Circuit resistor | electrical, resistor, resistance, ohm, circuit, electronics, schematic, diagram, electricity, component |
| `circuit-resistor-iec` | Circuit resistor iec | electrical, resistor, resistance, ohm, circuit, electronics, schematic, iec |
| `circuit-switch-closed` | Circuit switch closed | electrical, switch, closed, on, connected, circuit, electronics, schematic, diagram, electricity, component |
| `circuit-switch-open` | Circuit switch open | electrical, switch, open, off, disconnected, circuit, electronics, schematic, diagram, electricity, component |
| `circuit-voltmeter` | Circuit voltmeter | electrical, voltmeter, voltage, volts, meter, measure, circuit, electronics, schematic, diagram, electricity, component |
| `solar-electricity` | Solar electricity | electrical, solar-power, solar, energy, renewable, panel, sun, green |
| `solar-panel` | Solar panel | electrical, solar-power, solar, energy, renewable, panel, photovoltaic, sun, green |
| `solar-panel-2` | Solar panel 2 | electrical, solar-power, solar, energy, renewable, panel, photovoltaic, sun, green |
| `logic-and` | Logic and | logic, gate, boolean, circuit, electronics, digital, operator, binary, conjunction, schematic, electrical, and |
| `logic-buffer` | Logic buffer | logic, gate, boolean, circuit, electronics, digital, operator, binary, repeater, schematic, electrical, buffer |
| `logic-nand` | Logic nand | logic, gate, boolean, circuit, electronics, digital, operator, binary, not-and, schematic, electrical, nand |
| `logic-nor` | Logic nor | logic, gate, boolean, circuit, electronics, digital, operator, binary, not-or, schematic, electrical, nor |
| `logic-not` | Logic not | logic, gate, boolean, circuit, electronics, digital, operator, binary, inverter, negation, schematic, electrical, not |
| `logic-or` | Logic or | logic, gate, boolean, circuit, electronics, digital, operator, binary, disjunction, schematic, electrical, or |
| `logic-xnor` | Logic xnor | logic, gate, boolean, circuit, electronics, digital, operator, binary, equivalence, exclusive, schematic, electrical, xnor |
| `logic-xor` | Logic xor | logic, gate, boolean, circuit, electronics, digital, operator, binary, exclusive-or, exclusive, schematic, electrical, xor |
| `file-code` | File code | document, code, source-code, programming, script, developer, html, file, coding |
| `file-code-2` | File code 2 | document, code, source-code, programming, script, developer, html, brackets, coding, file |
| `file-text-code` | File text code | document, text, txt, doc, article, page, notes, file, content, paper, developer, programming, code, embed, coding, script |
| `file-type-bmp` | File type bmp | document, bmp, bitmap, image, raster, picture, graphic, file-format, extension, file |
| `file-type-css` | File type css | document, css, stylesheet, styles, web, frontend, html, file-format, extension, code |
| `file-type-csv` | File type csv | document, csv, comma-separated-values, spreadsheet, data, table, export, excel, file-format, extension |
| `file-type-doc` | File type doc | document, doc, word, microsoft-word, text, office, file-format, extension, file |
| `file-type-docx` | File type docx | document, docx, word, microsoft-word, text, office, file-format, extension, file |
| `file-type-html` | File type html | document, html, web, markup, webpage, website, browser, code, file-format, extension |
| `file-type-jpg` | File type jpg | document, jpg, jpeg, image, photo, picture, raster, file-format, extension, graphic, file, type |
| `file-type-js` | File type js | document, js, javascript, script, code, web, frontend, node, file-format, extension |
| `file-type-jsx` | File type jsx | document, jsx, react, javascript, component, code, frontend, file-format, extension |
| `file-type-pdf` | File type pdf | document, pdf, adobe, acrobat, portable-document-format, ebook, print, file-format, extension, file |
| `file-type-php` | File type php | document, php, script, backend, server, web, code, wordpress, laravel, file-format, extension |
| `file-type-png` | File type png | document, png, image, picture, graphic, transparent, raster, screenshot, file-format, extension, file, type |
| `file-type-ppt` | File type ppt | document, ppt, pptx, powerpoint, presentation, slides, microsoft, office, deck, file-format, extension |
| `file-type-rs` | File type rs | document, rs, rust, code, programming, systems, source, file-format, extension |
| `file-type-sql` | File type sql | document, sql, database, query, db, mysql, postgresql, script, file-format, extension |
| `file-type-svg` | File type svg | document, svg, vector, graphic, image, icon, illustration, xml, file-format, extension, file, type |
| `file-type-ts` | File type ts | document, ts, typescript, javascript, code, programming, file-format, extension |
| `file-type-tsx` | File type tsx | document, tsx, typescript, react, component, jsx, code, frontend, file-format, extension |
| `file-type-txt` | File type txt | document, txt, text, plain-text, notes, readme, file-format, extension, file |
| `file-type-vue` | File type vue | document, vue, vuejs, component, javascript, frontend, framework, sfc, file-format, extension |
| `file-type-xls` | File type xls | document, xls, xlsx, excel, spreadsheet, microsoft, office, table, file-format, extension |
| `file-type-xml` | File type xml | document, xml, markup, data, config, feed, schema, code, file-format, extension |
| `file-type-zip` | File type zip | document, zip, archive, compressed, compression, rar, 7z, package, bundle, file-format, extension, file |
| `folder-code` | Folder code | document, directory, dir, files, code, programming, developer, coding, archive, project, html, embed |

<!-- The end of the rows of lonely-chart/icons. -->

## History

| Date | What changed |
|---|---|
| 2026-12-12 | First written, with `lonely-chart/icons` 0.1.0, imported from Tabler Icons 3.57.0. |
