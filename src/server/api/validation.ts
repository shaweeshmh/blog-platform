import { z } from "zod";
import { ValidationError } from "./errors";

export async function parseBody<T extends z.ZodType>(
  request: Request,
  schema: T,
): Promise<z.output<T>> {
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
