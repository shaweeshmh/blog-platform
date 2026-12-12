"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Provider } from "react-redux";
import { fetchCurrentUser } from "@/features/auth/auth-slice";
import { makeStore } from "./store";

export function StoreProvider({ children }: { children: ReactNode }) {
  // Created once per browser tab (and once per request on the server).
  const [store] = useState(makeStore);
  // What the server rendered with. Parts of a page that stream in are
  // hydrated later, often after the session check below has finished, so
  // they must hydrate against this state to match the server's HTML. React
  // updates them to the current state right after.
  const [serverState] = useState(() => store.getState());

  useEffect(() => {
    store.dispatch(fetchCurrentUser());
  }, [store]);

  return (
    <Provider store={store} serverState={serverState}>
      {children}
    </Provider>
  );
}
