// DEMO ONLY (npm run build:demo). Replaces the real API with an in-browser copy of
// server/src/app.ts so the page can be tried without a server. Never used in the real build.
import { validateLogin } from './validation';

export const DEMO_IDLE_MINUTES = 2;
const REMEMBER_DAYS = 30;
const KEY = 'login-demo-session';

// Same synthetic test users as server/db/seed.ts
const USERS = [
  { id: 1, username: 'alice_test', displayName: 'Alice Test', password: 'Sunny-Day-2026' },
  { id: 2, username: 'bob.tester', displayName: 'Bob Tester', password: 'Green.Apple.77' },
  { id: 3, username: 'eve', displayName: 'Eve (3-char username)', password: 'Short-Name-01' },
  { id: 4, username: 'max_length_username_abcdefghij', displayName: 'Max Length (30 chars)', password: 'Long-Name-2026' },
  { id: 5, username: 'special.pass_user', displayName: 'Special Password', password: 'P@ss w0rd!#$%^&*()_+ é' },
];

type Session = { userId: number; rememberMe: boolean; lastActivity: number; expires: number | null };
let memory: Session | null = null;

// "Remember me" sessions live in localStorage (survive closing the browser);
// others in sessionStorage (gone when the browser closes), like the real cookie.
function load(): Session | null {
  try {
    const raw = localStorage.getItem(KEY) ?? sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Session) : null;
  } catch {
    return memory;
  }
}
function save(s: Session | null) {
  memory = s;
  try {
    localStorage.removeItem(KEY);
    sessionStorage.removeItem(KEY);
    if (s) (s.rememberMe ? localStorage : sessionStorage).setItem(KEY, JSON.stringify(s));
  } catch {
    /* storage blocked: keep it in memory */
  }
}

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const pub = (u: (typeof USERS)[number]) => ({ id: u.id, username: u.username, displayName: u.displayName });

async function handle(method: string, path: string, body: string | null): Promise<Response> {
  await wait(250); // feel like a real network call
  if (method === 'POST' && path === '/api/login') {
    let data: unknown;
    try {
      data = body ? JSON.parse(body) : {};
    } catch {
      return json(400, { code: 'bad_request', message: 'The request body is not valid JSON.' });
    }
    const d = (data ?? {}) as Record<string, unknown>;
    const username = typeof d.username === 'string' ? d.username : '';
    const password = typeof d.password === 'string' ? d.password : '';
    const errors = validateLogin(username, password);
    if (errors.username || errors.password)
      return json(422, { code: 'validation_error', message: 'Please fix the highlighted fields.', errors });
    const user = USERS.find((u) => u.username === username.trim().toLowerCase());
    if (!user || user.password !== password)
      return json(401, { code: 'wrong_credentials', message: 'Incorrect username or password. Please try again.' });
    const rememberMe = d.remember_me === true;
    save({
      userId: user.id,
      rememberMe,
      lastActivity: Date.now(),
      expires: rememberMe ? Date.now() + REMEMBER_DAYS * 86400000 : null,
    });
    return json(200, { user: pub(user), rememberMe });
  }
  if (method === 'POST' && path === '/api/logout') {
    save(null);
    return json(200, { message: 'You have been logged out.' });
  }
  if (method === 'GET' && path === '/api/me') {
    const s = load();
    const user = s && USERS.find((u) => u.id === s.userId);
    if (!s || !user || (s.expires && Date.now() > s.expires)) {
      save(null);
      return json(401, { code: 'not_logged_in', message: 'You are not logged in.' });
    }
    if (!s.rememberMe && Date.now() - s.lastActivity > DEMO_IDLE_MINUTES * 60000) {
      save(null);
      return json(401, { code: 'session_expired', message: 'Your session has expired. Please log in again.' });
    }
    save({ ...s, lastActivity: Date.now() });
    return json(200, { user: pub(user), rememberMe: s.rememberMe });
  }
  return json(404, { code: 'not_found', message: 'Not found.' });
}

export function installDemoApi() {
  const realFetch = window.fetch.bind(window);
  window.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    const path = new URL(url, 'http://demo.local').pathname;
    if (!path.startsWith('/api/')) return realFetch(input, init);
    return handle((init?.method ?? 'GET').toUpperCase(), path, (init?.body as string) ?? null);
  };
}
