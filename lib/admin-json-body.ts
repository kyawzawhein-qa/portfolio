export class InvalidJsonBodyError extends Error {
  constructor(message = "Invalid JSON") {
    super(message);
    this.name = "InvalidJsonBodyError";
  }
}

export async function readAdminJsonBody<T>(request: Request): Promise<T> {
  let text: string;
  try {
    text = await request.text();
  } catch {
    throw new InvalidJsonBodyError();
  }
  if (!text.trim()) {
    throw new InvalidJsonBodyError("Empty body");
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new InvalidJsonBodyError();
  }
}