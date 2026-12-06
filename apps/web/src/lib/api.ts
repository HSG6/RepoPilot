const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "") ?? "";

export class ApiError extends Error {
  status: number;
  code: string;
  fieldErrors?: Record<string, string[]>;

  constructor(message: string, status: number, code = "request_failed", fieldErrors?: Record<string, string[]>) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

let csrfToken: string | null = null;
export function setCsrfToken(token: string | null) {
  csrfToken = token;
}

function cookieToken() {
  if (typeof document === "undefined") return null;
  const value = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith("repopilot_csrf="));
  return value ? decodeURIComponent(value.split("=").slice(1).join("=")) : null;
}

type RequestOptions = Omit<RequestInit, "body"> & { body?: unknown; raw?: boolean };

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const method = (options.method ?? "GET").toUpperCase();
  const headers = new Headers(options.headers);
  if (options.body !== undefined && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  const token = csrfToken ?? cookieToken();
  if (token && !["GET", "HEAD", "OPTIONS"].includes(method)) {
    headers.set("X-CSRF-Token", token);
  }
  const response = await fetch(`${API_BASE}/api/v1${path}`, {
    ...options,
    method,
    credentials: "include",
    headers,
    body: options.body === undefined || options.body instanceof FormData ? undefined : JSON.stringify(options.body),
  });
  if (!response.ok) {
    let payload: { error?: { code?: string; message?: string; field_errors?: Record<string, string[]> } } = {};
    try {
      payload = await response.json();
    } catch {
      payload = {};
    }
    throw new ApiError(
      payload.error?.message ?? `Request failed with status ${response.status}`,
      response.status,
      payload.error?.code,
      payload.error?.field_errors,
    );
  }
  if (options.raw) return response as T;
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export const queryString = (values: Record<string, string | number | boolean | undefined | null>) => {
  const params = new URLSearchParams();
  Object.entries(values).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") params.set(key, String(value));
  });
  const result = params.toString();
  return result ? `?${result}` : "";
};

export function githubLoginUrl() {
  return `${API_BASE}/api/v1/auth/github`;
}
