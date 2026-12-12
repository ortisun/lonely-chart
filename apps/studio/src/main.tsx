// The page of the studio: it reads its address, starts the compiler's worker, follows the
// theme the system asks for, and renders the studio over the document the address names, or
// the home page when it names none.
import "@lonely-chart/design-system/styles.css";
import "./page.css";
import "./shell.css";
import "./code.css";
import "./home.css";

import { type Platform, PlatformContext } from "@lonely-chart/design-system";
import { useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";

import dark from "../../../libraries/themes/dark/tokens.json" with { type: "json" };
import light from "../../../libraries/themes/light/tokens.json" with { type: "json" };
import { studioAddress } from "./address.ts";
import { Studio } from "./app.tsx";
import { Home } from "./home.tsx";
import { workerSession } from "./protocol.ts";

const DARK = matchMedia("(prefers-color-scheme: dark)");
const platform: Platform = /Mac|iPhone|iPad/.test(navigator.platform) ? "mac" : "other";
const address = studioAddress(location);
const fetcher = fetch.bind(globalThis);
const session = () => workerSession(new Worker(new URL("./worker.ts", import.meta.url), { type: "module", name: "compiler" }));

function Page() {
  const isDark = useSyncExternalStore(
    (changed) => {
      DARK.addEventListener("change", changed);
      return () => DARK.removeEventListener("change", changed);
    },
    () => DARK.matches,
  );
  return (
    <PlatformContext.Provider value={platform}>
      {address.path ? (
        <Studio address={address} fetcher={fetcher} session={session} tokens={isDark ? dark : light} />
      ) : (
        <Home root={address.root} fetcher={fetcher} session={session} tokens={isDark ? dark : light} />
      )}
    </PlatformContext.Provider>
  );
}

createRoot(document.getElementById("studio") as HTMLElement).render(<Page />);
