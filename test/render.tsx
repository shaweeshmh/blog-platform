import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { Provider } from "react-redux";
import { makeStore, type RootState } from "@/store/store";

/** Renders with a real store, so tests see what the user would see. */
export function renderWithStore(
  ui: ReactElement,
  preloadedState?: Partial<RootState>,
) {
  const store = makeStore(preloadedState);
  const user = userEvent.setup();
  return {
    store,
    user,
    ...render(<Provider store={store}>{ui}</Provider>),
  };
}
