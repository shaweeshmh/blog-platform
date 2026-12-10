import { z } from "zod";
import { ApiError, ValidationError } from "./errors";

export async function parseBody<T extends z.ZodType>(
  request: Request,
  schema: T,
): Promise<z.output<T>> {
  // HTML forms on other sites can't send JSON, and a cross-site fetch that
  // tries is stopped by CORS. Requiring it backs up the SameSite cookie.
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.startsWith("application/json")) {
    throw new ApiError(
      415,
      "UNSUPPORTED_MEDIA_TYPE",
      "Request body must be JSON",
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ValidationError("Request body must be valid JSON");
  }
  return parse(schema, body);
}

export function parseSearchParams<T extends z.ZodType>(
  searchParams: URLSearchParams,
  schema: T,
): z.output<T> {
  return parse(schema, Object.fromEntries(searchParams));
}

function parse<T extends z.ZodType>(schema: T, data: unknown): z.output<T> {
  const result = schema.safeParse(data);
  if (!result.success) {
    const { formErrors, fieldErrors } = z.flattenError(result.error);
    throw new ValidationError(formErrors[0], fieldErrors);
  }
  return result.data;
}
