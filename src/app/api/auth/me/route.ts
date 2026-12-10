import { NextResponse } from "next/server";
import { withErrorHandling } from "@/server/api/handler";
import { getSessionToken, getSessionUser } from "@/server/auth/session";

// Being signed out is a normal answer to "who am I?", not an error, so this
// returns 200 with `user: null` instead of a 401.
export const GET = withErrorHandling(async (request) => {
  const user = await getSessionUser(getSessionToken(request));
  return NextResponse.json({ user });
});
