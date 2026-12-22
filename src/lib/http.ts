export class HttpError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

type HttpOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
};

export async function http<T>(url: string, options: HttpOptions = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body !== undefined) headers.set("Content-Type", "application/json");

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: "same-origin",
    cache: "no-store",
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });
  const result = response.status === 204 ? undefined : await response.json().catch(() => undefined);

  if (!response.ok) {
    const message = result && typeof result.message === "string" ? result.message : "The request could not be completed.";
    throw new HttpError(message, response.status);
  }

  return result as T;
}