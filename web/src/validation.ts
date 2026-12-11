// Same rules and messages as the API (server/src/validation.ts).

export const USERNAME_PATTERN = /^[A-Za-z0-9._]{3,30}$/;
export const PASSWORD_MAX_LENGTH = 128;

export type LoginErrors = { username?: string; password?: string };

export function validateLogin(username: string, password: string): LoginErrors {
  const errors: LoginErrors = {};
  const u = username.trim();
  if (!u) errors.username = 'Enter your username.';
  else if (!USERNAME_PATTERN.test(u))
    errors.username = 'Username must be 3–30 characters and use only letters, numbers, dots or underscores.';

  if (!password) errors.password = 'Enter your password.';
  else if (password.length > PASSWORD_MAX_LENGTH)
    errors.password = `Password can be at most ${PASSWORD_MAX_LENGTH} characters.`;
  return errors;
}
