"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Provider } from "react-redux";
import { fetchCurrentUser } from "@/features/auth/auth-slice";
import { makeStore } from "./store";

export function StoreProvider({ children }: { children: ReactNode }) {
  // Created once per browser tab (and once per request on the server).
  const [store] = useState(makeStore);

  useEffect(() => {
    store.dispatch(fetchCurrentUser());
  }, [store]);

  return <Provider store={store}>{children}</Provider>;
}
