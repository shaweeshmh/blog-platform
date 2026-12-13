import { NextResponse } from "next/server";
import { registerSchema } from "@/lib/schemas/auth";
import { withErrorHandling } from "@/server/api/handler";
import { parseBody } from "@/server/api/validation";
import { registerUser } from "@/server/auth/service";
import { createSession, setSessionCookie } from "@/server/auth/session";

export const POST = withErrorHandling(async (request) => {
  const input = await parseBody(request, registerSchema);
  const user = await registerUser(input);
  const session = await createSession(user.id);

  const response = NextResponse.json({ user }, { status: 201 });
  setSessionCookie(request, response, session);
  return response;
});
