import { combineSlices, configureStore } from "@reduxjs/toolkit";
import { authSlice } from "@/features/auth/auth-slice";
import { commentsSlice } from "@/features/comments/comments-slice";
import { likesSlice } from "@/features/likes/likes-slice";
import { postsSlice } from "@/features/posts/posts-slice";

const rootReducer = combineSlices(
  authSlice,
  postsSlice,
  likesSlice,
  commentsSlice,
);

export type RootState = ReturnType<typeof rootReducer>;

// A function rather than one shared store: on the server, Next renders pages
// for many visitors in the same process, and a module-level store would leak
// one visitor's state into another's page.
export function makeStore(preloadedState?: Partial<RootState>) {
  return configureStore({ reducer: rootReducer, preloadedState });
}

export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore["dispatch"];
