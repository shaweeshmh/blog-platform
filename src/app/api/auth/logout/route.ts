import { NextResponse } from "next/server";
import { withErrorHandling } from "@/server/api/handler";
import {
  clearSessionCookie,
  deleteSession,
  getSessionToken,
} from "@/server/auth/session";

// Succeeds even without a session, so logging out twice is harmless.
export const POST = withErrorHandling(async (request) => {
  const token = getSessionToken(request);
  if (token) await deleteSession(token);

  const response = new NextResponse(null, { status: 204 });
  clearSessionCookie(request, response);
  return response;
});
