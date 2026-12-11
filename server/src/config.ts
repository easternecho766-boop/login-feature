// All settings come from environment variables, with sensible defaults for local use.

const num = (value: string | undefined, fallback: number) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

export const config = {
  port: num(process.env.PORT, 3000),
  databaseUrl: process.env.DATABASE_URL ?? 'postgres://postgres:postgres@localhost:5432/login_feature',
  sessionSecret: process.env.SESSION_SECRET ?? 'change-me-in-staging',
  // Session ends after this many minutes with no activity (when "Remember me" is off)
  idleTimeoutMinutes: num(process.env.IDLE_TIMEOUT_MINUTES, 30),
  // How long "Remember me" keeps the user logged in
  rememberMeDays: num(process.env.REMEMBER_ME_DAYS, 30),
  // Set to true when the site is served over HTTPS (staging)
  secureCookies: process.env.SECURE_COOKIES === 'true',
};

export const MINUTE = 60 * 1000;
export const DAY = 24 * 60 * MINUTE;
