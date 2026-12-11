import { createAsyncThunk } from "@reduxjs/toolkit";
import type { RootState } from "./store";

// createAsyncThunk with our state type filled in, so thunks can read the
// store through getState() without casting.
export const createAppAsyncThunk = createAsyncThunk.withTypes<{
  state: RootState;
}>();
