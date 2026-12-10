export type FieldErrors = Partial<Record<string, string[]>>;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = new.target.name;
  }

  toJSON() {
    return { code: this.code, message: this.message };
  }
}

export class ValidationError extends ApiError {
  constructor(
    message = "Some fields are invalid",
    readonly fields?: FieldErrors,
  ) {
    super(400, "VALIDATION_ERROR", message);
  }

  toJSON() {
    return { ...super.toJSON(), fields: this.fields };
  }
}

export class UnauthorizedError extends ApiError {
  constructor(message = "You need to sign in to do that") {
    super(401, "UNAUTHORIZED", message);
  }
}

export class NotFoundError extends ApiError {
  constructor(message = "Not found") {
    super(404, "NOT_FOUND", message);
  }
}

export class ConflictError extends ApiError {
  constructor(message = "This already exists") {
    super(409, "CONFLICT", message);
  }
}
