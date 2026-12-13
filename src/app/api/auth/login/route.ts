import { NextResponse } from "next/server";
import { loginSchema } from "@/lib/schemas/auth";
import { withErrorHandling } from "@/server/api/handler";
import { parseBody } from "@/server/api/validation";
import { authenticate } from "@/server/auth/service";
import { createSession, setSessionCookie } from "@/server/auth/session";

export const POST = withErrorHandling(async (request) => {
  const input = await parseBody(request, loginSchema);
  const user = await authenticate(input);
  const session = await createSession(user.id);

  const response = NextResponse.json({ user });
  setSessionCookie(request, response, session);
  return response;
});
