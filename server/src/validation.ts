// Login form rules. The React page uses the same rules and messages (web/src/validation.ts).

export const USERNAME_PATTERN = /^[A-Za-z0-9._]{3,30}$/;
export const PASSWORD_MAX_LENGTH = 128;

export const messages = {
  usernameRequired: 'Enter your username.',
  usernameFormat: 'Username must be 3–30 characters and use only letters, numbers, dots or underscores.',
  passwordRequired: 'Enter your password.',
  passwordTooLong: `Password can be at most ${PASSWORD_MAX_LENGTH} characters.`,
  wrongCredentials: 'Incorrect username or password. Please try again.',
  notLoggedIn: 'You are not logged in.',
  sessionExpired: 'Your session has expired. Please log in again.',
};

export type LoginErrors = { username?: string; password?: string };

export function validateLogin(body: unknown): { username: string; password: string; rememberMe: boolean; errors: LoginErrors } {
  const data = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  // Spaces around the username are ignored; the password is used exactly as typed.
  const username = typeof data.username === 'string' ? data.username.trim() : '';
  const password = typeof data.password === 'string' ? data.password : '';
  const rememberMe = data.remember_me === true;

  const errors: LoginErrors = {};
  if (!username) errors.username = messages.usernameRequired;
  else if (!USERNAME_PATTERN.test(username)) errors.username = messages.usernameFormat;

  if (!password) errors.password = messages.passwordRequired;
  else if (password.length > PASSWORD_MAX_LENGTH) errors.password = messages.passwordTooLong;

  return { username, password, rememberMe, errors };
}
