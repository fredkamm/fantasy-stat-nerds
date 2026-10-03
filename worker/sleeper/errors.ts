export type SleeperErrorCode =
  "not_found" | "rate_limit" | "validation" | "unavailable" | "request";

export type SleeperErrorDetails = {
  endpoint: string;
  status?: number;
  durationMs?: number;
  causeMessage?: string;
};

export class SleeperError extends Error {
  readonly code: SleeperErrorCode;
  readonly endpoint: string;
  readonly status?: number;
  readonly durationMs?: number;
  readonly causeMessage?: string;

  constructor(code: SleeperErrorCode, message: string, details: SleeperErrorDetails) {
    super(message);
    this.name = "SleeperError";
    this.code = code;
    this.endpoint = details.endpoint;
    this.status = details.status;
    this.durationMs = details.durationMs;
    this.causeMessage = details.causeMessage;
  }
}

export class SleeperNotFoundError extends SleeperError {
  constructor(details: SleeperErrorDetails, message = "Sleeper resource not found") {
    super("not_found", message, details);
    this.name = "SleeperNotFoundError";
  }
}

export class SleeperRateLimitError extends SleeperError {
  constructor(
    details: SleeperErrorDetails,
    message = "Sleeper is busy, try again in a minute",
  ) {
    super("rate_limit", message, details);
    this.name = "SleeperRateLimitError";
  }
}

export class SleeperValidationError extends SleeperError {
  constructor(
    details: SleeperErrorDetails,
    message = "Sleeper response failed validation",
  ) {
    super("validation", message, details);
    this.name = "SleeperValidationError";
  }
}

export class SleeperUnavailableError extends SleeperError {
  constructor(details: SleeperErrorDetails, message = "Sleeper service unavailable") {
    super("unavailable", message, details);
    this.name = "SleeperUnavailableError";
  }
}

export class SleeperRequestError extends SleeperError {
  constructor(details: SleeperErrorDetails, message = "Sleeper request failed") {
    super("request", message, details);
    this.name = "SleeperRequestError";
  }
}

/** Safe browser-facing payload — never include stack traces or raw upstream bodies. */
export function toPublicSleeperError(error: unknown): {
  error: SleeperErrorCode | "unknown";
  message: string;
  endpoint?: string;
} {
  if (error instanceof SleeperError) {
    return {
      error: error.code,
      message: error.message,
      endpoint: error.endpoint,
    };
  }

  return {
    error: "unknown",
    message: "Unexpected server error",
  };
}
