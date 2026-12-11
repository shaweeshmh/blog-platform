import { createAsyncThunk, createSlice, isAnyOf } from "@reduxjs/toolkit";
import { apiRequest } from "@/lib/api-client";
import type { LoginInput, RegisterInput } from "@/lib/schemas/auth";
import type { RootState } from "@/store/store";

export type User = {
  id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
};

type AuthState = {
  user: User | null;
  // Until the first session check finishes we don't know whether the visitor
  // is signed in, and the UI shouldn't flash "Log in" at someone who is.
  session: "idle" | "loading" | "loaded";
};

const initialState: AuthState = { user: null, session: "idle" };

const createAppAsyncThunk = createAsyncThunk.withTypes<{ state: RootState }>();

export const fetchCurrentUser = createAppAsyncThunk(
  "auth/fetchCurrentUser",
  async () => {
    const { user } = await apiRequest<{ user: User | null }>("/api/auth/me");
    return user;
  },
  {
    // React runs effects twice in development, so this can be dispatched
    // twice on startup. Only the first one sends a request.
    condition: (_, { getState }) => getState().auth.session === "idle",
  },
);

export const login = createAppAsyncThunk(
  "auth/login",
  async (input: LoginInput) => {
    const { user } = await apiRequest<{ user: User }>("/api/auth/login", {
      method: "POST",
      body: input,
    });
    return user;
  },
);

export const register = createAppAsyncThunk(
  "auth/register",
  async (input: RegisterInput) => {
    const { user } = await apiRequest<{ user: User }>("/api/auth/register", {
      method: "POST",
      body: input,
    });
    return user;
  },
);

export const logout = createAppAsyncThunk("auth/logout", async () => {
  await apiRequest("/api/auth/logout", { method: "POST" });
});

export const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchCurrentUser.pending, (state) => {
        state.session = "loading";
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        // On a slow connection the user can log in before this check comes
        // back. The login is newer, so the stale answer is ignored.
        if (state.session === "loaded") return;
        state.user = action.payload;
        state.session = "loaded";
      })
      .addCase(fetchCurrentUser.rejected, (state) => {
        state.session = "loaded";
      })
      .addCase(logout.fulfilled, (state) => {
        state.user = null;
      })
      .addMatcher(
        isAnyOf(login.fulfilled, register.fulfilled),
        (state, action) => {
          state.user = action.payload;
          state.session = "loaded";
        },
      );
  },
  selectors: {
    selectCurrentUser: (state) => state.user,
    selectSessionLoaded: (state) => state.session === "loaded",
  },
});

export const { selectCurrentUser, selectSessionLoaded } = authSlice.selectors;
