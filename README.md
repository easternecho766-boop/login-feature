# Login Feature v1.0 (Web)

The login feature for our social media web app, built to match **Login_Test_Plan.docx**.

- **Login with username + password only** (no email login, no Google/Apple, no two-factor)
- Clear error messages for empty fields, wrong username format, wrong password and unknown username
- Show/hide password, **Remember me** (30 days), logout, **session timeout** (30 minutes idle)
- "Forgot password?" link opens a placeholder page (the reset flow is a separate feature)
- Keyboard and screen-reader friendly (WCAG 2.1 AA)
- Tested with **Postman** (45 requests, 200 checks), **unit tests** (`npm test` in `server/`) and manual testing (23 cases)

| Part | Tech | Folder |
|---|---|---|
| API | Node.js 22, Express, TypeScript | `server/` |
| Database | PostgreSQL 16 | `server/db/` |
| Web page | React 19, Vite, TypeScript | `web/` |
| API tests | Postman collection (v2.1) | `postman/` |

## Run it locally

You need Node.js 22+ and PostgreSQL.

```bash
# 1. Create the database
createdb login_feature

# 2. API: install, create tables + test users
cd server
npm install
cp .env.example .env        # edit DATABASE_URL if needed
npm run db:setup

# 3. Web page: install and build
cd ../web
npm install
npm run build

# 4. Start (serves the API and the built page)
cd ../server
npm start                   # open http://localhost:3000
```

For page development with hot reload, run `npm run dev` in `server/` and in `web/`, then open http://localhost:5173.

## Settings (`server/.env`)

| Variable | Default | Meaning |
|---|---|---|
| `DATABASE_URL` | `postgres://postgres:postgres@localhost:5432/login_feature` | PostgreSQL connection |
| `SESSION_SECRET` | `change-me-in-staging` | Signs the session cookie. **Set a long random value on staging.** |
| `IDLE_TIMEOUT_MINUTES` | `30` | Log out after this many idle minutes (Remember me off) |
| `REMEMBER_ME_DAYS` | `30` | How long Remember me keeps the user logged in |
| `SECURE_COOKIES` | `false` | Set to `true` when staging uses HTTPS |
| `PORT` | `3000` | Server port |

## API

| Method | Path | Body | Responses |
|---|---|---|---|
| POST | `/api/login` | `{ "username", "password", "remember_me" }` | **200** user · **422** field errors · **401** wrong username or password · **400** bad JSON |
| POST | `/api/logout` | – | **200** |
| GET | `/api/me` | – | **200** user · **401** `not_logged_in` or `session_expired` |
| GET | `/api/health` | – | **200** |

How it behaves:
- Usernames are **not** case-sensitive (`Alice_Test` = `alice_test`) and spaces around them are ignored.
- Passwords **are** case-sensitive and used exactly as typed.
- Wrong password and unknown username return the **same** message.
- **Remember me off:** the cookie ends when the browser closes, and the server ends the session after 30 idle minutes. The page then shows "Your session has expired. Please log in again."
- **Remember me on:** the user stays logged in for 30 days.

## Test users (synthetic, staging only)

Created by `npm run db:setup` (see `server/db/seed.ts`):

| Username | Password | Why |
|---|---|---|
| `alice_test` | `Sunny-Day-2026` | Main test user |
| `bob.tester` | `Green.Apple.77` | Username with a dot |
| `eve` | `Short-Name-01` | Shortest username (3 characters) |
| `max_length_username_abcdefghij` | `Long-Name-2026` | Longest username (30 characters) |
| `special.pass_user` | `P@ss w0rd!#$%^&*()_+ é` | Password with spaces and special characters |

## Postman tests

1. Import `postman/login.postman_collection.json` into Postman.
2. Set the collection variable `baseUrl` (default `http://localhost:3000`, change it to your staging URL).
3. Run the whole collection **in order**. The session cookie carries over between requests.

Or from the command line: `npx newman run postman/login.postman_collection.json`

To change the tests, edit `postman/build_collection.py` and run `python3 postman/build_collection.py`.

**Session timeout test:** waiting 30 minutes is slow, so start the server with a short timeout
(`IDLE_TIMEOUT_MINUTES=0.05 npm start`, about 3 seconds), log in without Remember me, wait 5 seconds,
then call `GET /api/me`. You should get **401** with `"code": "session_expired"`.

## Unit tests

The login validation rules have unit tests: `cd server && npm test` (7 tests, no database needed).

## Manual tests

Browser checks that Postman can't do (show/hide, keyboard, screen reader, Remember me, timeout, browsers):
see [docs/manual-test-cases.md](docs/manual-test-cases.md).

## Out of scope (see the test plan)

Sign-up, the password-reset flow, features after login, security and penetration testing,
iOS/Android apps, and languages other than English.
