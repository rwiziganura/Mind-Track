export function serviceUnavailable(message = "Service unavailable") {
  return { status: 503 as const, body: { error: message } };
}

export function unauthorized(message = "Unauthorized") {
  return { status: 401 as const, body: { error: message } };
}

export function badRequest(message = "Bad request") {
  return { status: 400 as const, body: { error: message } };
}

