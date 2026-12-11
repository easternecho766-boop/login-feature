// Small wrapper around the login API. Cookies carry the session.

export type User = { id: number; username: string; displayName: string };

export type ApiError = {
  status: number;
  code?: string;
  message: string;
  errors?: { username?: string; password?: string };
};

async function request<T>(method: string, url: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      credentials: 'same-origin',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw { status: 0, message: 'Can’t reach the server. Check your connection and try again.' } satisfies ApiError;
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw {
      status: res.status,
      code: data.code,
      message: data.message ?? 'Something went wrong. Please try again.',
      errors: data.errors,
    } satisfies ApiError;
  }
  return data as T;
}

export const api = {
  login: (username: string, password: string, rememberMe: boolean) =>
    request<{ user: User; rememberMe: boolean }>('POST', '/api/login', {
      username,
      password,
      remember_me: rememberMe,
    }),
  logout: () => request<{ message: string }>('POST', '/api/logout'),
  me: () => request<{ user: User; rememberMe: boolean }>('GET', '/api/me'),
};
