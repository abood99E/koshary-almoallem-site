"use client";

export class ApiClientError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** Thin fetch wrapper used by every client component. Always sends the
 * `x-udb-client` marker (see lib/http.ts assertSameOriginRequest) and
 * normalizes error handling so callers just `await apiFetch(...)`. */
export async function apiFetch<T = unknown>(
  input: string,
  init?: RequestInit & { json?: unknown }
): Promise<T> {
  const { json, headers, ...rest } = init ?? {};

  const res = await fetch(input, {
    ...rest,
    method: rest.method ?? (json !== undefined ? "POST" : "GET"),
    credentials: "same-origin",
    headers: {
      "x-udb-client": "1",
      ...(json !== undefined ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    body: json !== undefined ? JSON.stringify(json) : rest.body,
  });

  const isJson = res.headers.get("content-type")?.includes("application/json");
  const data = isJson ? await res.json().catch(() => null) : null;

  if (!res.ok) {
    const message = (data && (data as { error?: string }).error) || res.statusText;
    throw new ApiClientError(res.status, message);
  }

  return data as T;
}
