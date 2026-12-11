// Unit tests for the login validation rules. Run: npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { messages, validateLogin } from './validation.js';

const ok = { username: 'alice_test', password: 'Sunny-Day-2026' };

test('valid username and password give no errors', () => {
  assert.deepEqual(validateLogin(ok).errors, {});
});

test('empty or missing fields', () => {
  assert.equal(validateLogin({}).errors.username, messages.usernameRequired);
  assert.equal(validateLogin({}).errors.password, messages.passwordRequired);
  assert.equal(validateLogin({ ...ok, username: '   ' }).errors.username, messages.usernameRequired);
});

test('username length boundaries: 3 and 30 pass, 2 and 31 fail', () => {
  assert.equal(validateLogin({ ...ok, username: 'eve' }).errors.username, undefined);
  assert.equal(validateLogin({ ...ok, username: 'a'.repeat(30) }).errors.username, undefined);
  assert.equal(validateLogin({ ...ok, username: 'ab' }).errors.username, messages.usernameFormat);
  assert.equal(validateLogin({ ...ok, username: 'a'.repeat(31) }).errors.username, messages.usernameFormat);
});

test('username allows only letters, numbers, dots and underscores', () => {
  for (const bad of ['alice-test', 'alice test', 'alice@example.com', 'ålice']) {
    assert.equal(validateLogin({ ...ok, username: bad }).errors.username, messages.usernameFormat, bad);
  }
  assert.equal(validateLogin({ ...ok, username: 'bob.tester' }).errors.username, undefined);
});

test('spaces around the username are trimmed; the password is kept exactly', () => {
  const r = validateLogin({ username: '  Alice_TEST  ', password: ' pw ' });
  assert.equal(r.username, 'Alice_TEST');
  assert.equal(r.password, ' pw ');
});

test('password length: 128 passes, 129 fails', () => {
  assert.equal(validateLogin({ ...ok, password: 'x'.repeat(128) }).errors.password, undefined);
  assert.equal(validateLogin({ ...ok, password: 'x'.repeat(129) }).errors.password, messages.passwordTooLong);
});

test('remember_me is only true when sent as true', () => {
  assert.equal(validateLogin({ ...ok, remember_me: true }).rememberMe, true);
  assert.equal(validateLogin({ ...ok, remember_me: 'true' }).rememberMe, false);
  assert.equal(validateLogin(ok).rememberMe, false);
});
