import { NextRequest } from "next/server";

type Options = { cookie?: string };

const BASE_URL = "http://localhost";

export function get(path: string, { cookie }: Options = {}) {
  return new NextRequest(new URL(path, BASE_URL), {
    headers: cookie ? { cookie } : {},
  });
}

export function post(path: string, body?: unknown, options: Options = {}) {
  return jsonRequest("POST", path, body, options);
}

export function patch(path: string, body?: unknown, options: Options = {}) {
  return jsonRequest("PATCH", path, body, options);
}

export function put(path: string, body?: unknown, options: Options = {}) {
  return jsonRequest("PUT", path, body, options);
}

export function del(path: string, { cookie }: Options = {}) {
  return new NextRequest(new URL(path, BASE_URL), {
    method: "DELETE",
    headers: cookie ? { cookie } : {},
  });
}

function jsonRequest(
  method: string,
  path: string,
  body: unknown,
  { cookie }: Options,
) {
  return new NextRequest(new URL(path, BASE_URL), {
    method,
    headers: {
      "content-type": "application/json",
      ...(cookie ? { cookie } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

/** The session cookie a response set, ready to send back as a `cookie` header. */
export function sessionCookie(response: Response) {
  const header = response.headers.get("set-cookie") ?? "";
  const token = header.match(/(?:^|,\s*)session=([^;]*)/)?.[1];
  return token ? `session=${token}` : undefined;
}
