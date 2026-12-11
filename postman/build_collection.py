"""Generates login.postman_collection.json (Postman v2.1).

Run: python3 postman/build_collection.py
Edit the cases here, then regenerate, so the JSON stays consistent.
"""
import json
import pathlib
import uuid

COMMON = [
    "pm.test('Responds in under 3 seconds', () => pm.expect(pm.response.responseTime).to.be.below(3000));",
    "pm.test('Returns JSON', () => pm.response.to.be.json);",
]

USERNAME_FORMAT = "Username must be 3–30 characters and use only letters, numbers, dots or underscores."
WRONG = "Incorrect username or password. Please try again."


def req(name, method, path, body=None, tests=(), raw=None, description=""):
    item = {
        "name": name,
        "event": [{"listen": "test", "script": {"type": "text/javascript", "exec": COMMON + list(tests)}}],
        "request": {
            "method": method,
            "header": [],
            "url": {"raw": "{{baseUrl}}" + path, "host": ["{{baseUrl}}"], "path": path.strip("/").split("/")},
            "description": description,
        },
    }
    if body is not None or raw is not None:
        item["request"]["header"] = [{"key": "Content-Type", "value": "application/json"}]
        item["request"]["body"] = {
            "mode": "raw",
            "raw": raw if raw is not None else json.dumps(body, ensure_ascii=False),
            "options": {"raw": {"language": "json"}},
        }
    return item


def status(code):
    return f"pm.test('Status is {code}', () => pm.response.to.have.status({code}));"


def field_error(field, message):
    return (
        f"pm.test('{field} error: {message[:40]}', () => "
        f"pm.expect(pm.response.json().errors.{field}).to.eql({json.dumps(message, ensure_ascii=False)}));"
    )


def no_field_error(field):
    return f"pm.test('No {field} error', () => pm.expect(pm.response.json().errors).to.not.have.property('{field}'));"


def login_ok(username_expected):
    return [
        status(200),
        f"pm.test('Returns the user', () => pm.expect(pm.response.json().user.username).to.eql('{username_expected}'));",
        "pm.test('Sets an HttpOnly session cookie', () => {"
        " const h = pm.response.headers.get('Set-Cookie') || '';"
        " pm.expect(h).to.include('sid='); pm.expect(h).to.include('HttpOnly'); });",
        "pm.test('Does not return the password', () => pm.expect(pm.response.text()).to.not.include('password'));",
    ]


def logout_item(name="Logout"):
    return req(name, "POST", "/api/logout", tests=[
        status(200),
        "pm.test('Logged-out message', () => pm.expect(pm.response.json().message).to.eql('You have been logged out.'));",
    ])


V = {"u": "{{validUsername}}", "p": "{{validPassword}}"}

folders = [
    ("1. Health check", [
        req("API is up", "GET", "/api/health", tests=[status(200),
            "pm.test('Status ok', () => pm.expect(pm.response.json().status).to.eql('ok'));"]),
    ]),
    ("2. Not logged in", [
        logout_item("Start clean (logout)"),
        req("Me without logging in", "GET", "/api/me", tests=[status(401),
            "pm.test('Code not_logged_in', () => pm.expect(pm.response.json().code).to.eql('not_logged_in'));"]),
    ]),
    ("3. Validation errors (422)", [
        req("Empty body", "POST", "/api/login", body={}, tests=[status(422),
            field_error("username", "Enter your username."), field_error("password", "Enter your password.")]),
        req("Empty username", "POST", "/api/login", body={"username": "", "password": V["p"]}, tests=[status(422),
            field_error("username", "Enter your username."), no_field_error("password")]),
        req("Username only spaces", "POST", "/api/login", body={"username": "   ", "password": V["p"]}, tests=[status(422),
            field_error("username", "Enter your username.")]),
        req("Empty password", "POST", "/api/login", body={"username": V["u"], "password": ""}, tests=[status(422),
            field_error("password", "Enter your password."), no_field_error("username")]),
        req("Username too short (2 chars)", "POST", "/api/login", body={"username": "ab", "password": V["p"]},
            tests=[status(422), field_error("username", USERNAME_FORMAT)]),
        req("Username too long (31 chars)", "POST", "/api/login", body={"username": "a" * 31, "password": V["p"]},
            tests=[status(422), field_error("username", USERNAME_FORMAT)]),
        req("Username with a hyphen", "POST", "/api/login", body={"username": "alice-test", "password": V["p"]},
            tests=[status(422), field_error("username", USERNAME_FORMAT)]),
        req("Username with a space inside", "POST", "/api/login", body={"username": "alice test", "password": V["p"]},
            tests=[status(422), field_error("username", USERNAME_FORMAT)]),
        req("Username is an email address", "POST", "/api/login", body={"username": "alice@example.com", "password": V["p"]},
            tests=[status(422), field_error("username", USERNAME_FORMAT)]),
        req("Password too long (129 chars)", "POST", "/api/login", body={"username": V["u"], "password": "x" * 129},
            tests=[status(422), field_error("password", "Password can be at most 128 characters.")]),
        req("Invalid JSON", "POST", "/api/login", raw='{"username": "alice_test", ', tests=[status(400),
            "pm.test('Code bad_request', () => pm.expect(pm.response.json().code).to.eql('bad_request'));"]),
    ]),
    ("4. Wrong username or password (401)", [
        req("Wrong password", "POST", "/api/login", body={"username": V["u"], "password": "{{wrongPassword}}"}, tests=[status(401),
            f"pm.test('Wrong-credentials message', () => pm.expect(pm.response.json().message).to.eql({json.dumps(WRONG)}));",
            "pm.collectionVariables.set('wrongPasswordMessage', pm.response.json().message);"]),
        req("Unknown username", "POST", "/api/login", body={"username": "nobody_here", "password": V["p"]}, tests=[status(401),
            "pm.test('Same message as wrong password', () => pm.expect(pm.response.json().message)"
            ".to.eql(pm.collectionVariables.get('wrongPasswordMessage')));"]),
        req("Password in wrong case", "POST", "/api/login", body={"username": V["u"], "password": "sunny-day-2026"},
            tests=[status(401)], description="Passwords are case-sensitive."),
        req("Correct password with extra space", "POST", "/api/login", body={"username": V["u"], "password": V["p"] + " "},
            tests=[status(401)], description="The password is used exactly as typed."),
        req("Password of only spaces", "POST", "/api/login", body={"username": V["u"], "password": "   "},
            tests=[status(401)], description="Spaces count as a password, so this is a wrong password, not an empty field."),
        req("Unknown username with spaces around it", "POST", "/api/login", body={"username": "  nobody_here  ", "password": V["p"]},
            tests=[status(401)]),
        req("Failed login sets no session cookie", "POST", "/api/login", body={"username": V["u"], "password": "{{wrongPassword}}"},
            tests=[status(401), "pm.test('No sid cookie', () => pm.expect(pm.response.headers.get('Set-Cookie') || '').to.not.include('sid='));"]),
        req("Me is still not logged in", "GET", "/api/me", tests=[status(401)]),
    ]),
    ("5. Login, me, logout", [
        req("Login (Remember me off)", "POST", "/api/login", body={"username": V["u"], "password": V["p"], "remember_me": False},
            tests=login_ok("alice_test") + [
                "pm.test('Remember me is off', () => pm.expect(pm.response.json().rememberMe).to.eql(false));",
                "pm.test('Cookie ends when the browser closes (no Expires)', () =>"
                " pm.expect(pm.response.headers.get('Set-Cookie')).to.not.match(/Expires=/i));",
            ]),
        req("Me after login", "GET", "/api/me", tests=[status(200),
            "pm.test('Logged in as alice_test', () => pm.expect(pm.response.json().user.username).to.eql('alice_test'));"]),
        logout_item(),
        req("Me after logout", "GET", "/api/me", tests=[status(401)]),
        logout_item("Logout again (already logged out)"),
    ]),
    ("6. Remember me", [
        req("Login (Remember me on)", "POST", "/api/login", body={"username": V["u"], "password": V["p"], "remember_me": True},
            tests=login_ok("alice_test") + [
                "pm.test('Remember me is on', () => pm.expect(pm.response.json().rememberMe).to.eql(true));",
                "pm.test('Cookie lasts about 30 days', () => {"
                " const h = pm.response.headers.get('Set-Cookie');"
                " const exp = new Date(/Expires=([^;]+)/.exec(h)[1]).getTime();"
                " const days = (exp - Date.now()) / 86400000;"
                " pm.expect(days).to.be.within(29.9, 30.1); });",
            ]),
        req("Me shows Remember me", "GET", "/api/me", tests=[status(200),
            "pm.test('rememberMe true', () => pm.expect(pm.response.json().rememberMe).to.eql(true));"]),
        logout_item(),
    ]),
    ("6b. Remember me only accepts true", [
        req("remember_me sent as the text \"true\"", "POST", "/api/login",
            body={"username": V["u"], "password": V["p"], "remember_me": "true"}, tests=login_ok("alice_test") + [
                "pm.test('Treated as Remember me off', () => pm.expect(pm.response.json().rememberMe).to.eql(false));"]),
        req("Log in as another user without logging out", "POST", "/api/login",
            body={"username": "bob.tester", "password": "Green.Apple.77"}, tests=login_ok("bob.tester")),
        req("Me now shows the second user", "GET", "/api/me", tests=[status(200),
            "pm.test('Session switched to bob.tester', () => pm.expect(pm.response.json().user.username).to.eql('bob.tester'));"]),
        logout_item(),
    ]),
    ("7. Boundary and special cases", [
        req("Username in mixed case with spaces around", "POST", "/api/login",
            body={"username": "  Alice_TEST  ", "password": V["p"]}, tests=login_ok("alice_test"),
            description="Usernames are not case-sensitive; spaces around them are ignored."),
        logout_item(),
        req("3-character username", "POST", "/api/login", body={"username": "eve", "password": "Short-Name-01"},
            tests=login_ok("eve")),
        logout_item(),
        req("30-character username", "POST", "/api/login",
            body={"username": "max_length_username_abcdefghij", "password": "Long-Name-2026"},
            tests=login_ok("max_length_username_abcdefghij")),
        logout_item(),
        req("Password with special characters and spaces", "POST", "/api/login",
            body={"username": "special.pass_user", "password": "P@ss w0rd!#$%^&*()_+ é"}, tests=login_ok("special.pass_user")),
        logout_item(),
        req("Username with dot", "POST", "/api/login", body={"username": "bob.tester", "password": "Green.Apple.77"},
            tests=login_ok("bob.tester")),
        logout_item(),
        req("Unknown API address", "GET", "/api/does-not-exist", tests=[status(404),
            "pm.test('Code not_found', () => pm.expect(pm.response.json().code).to.eql('not_found'));"]),
    ]),
]

collection = {
    "info": {
        "_postman_id": str(uuid.uuid5(uuid.NAMESPACE_URL, "login-feature-v1")),
        "name": "Login Feature v1.0 - API tests",
        "description": (
            "Postman tests for the login API: POST /api/login, POST /api/logout, GET /api/me.\n"
            "Run the folders in order (the session cookie carries over between requests).\n"
            "Uses the synthetic test users from server/db/seed.ts. Set baseUrl to your staging URL."
        ),
        "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
    },
    "item": [{"name": n, "item": items} for n, items in folders],
    "variable": [
        {"key": "baseUrl", "value": "http://localhost:3000"},
        {"key": "validUsername", "value": "alice_test"},
        {"key": "validPassword", "value": "Sunny-Day-2026"},
        {"key": "wrongPassword", "value": "Wrong-Password-1"},
    ],
}

out = pathlib.Path(__file__).with_name("login.postman_collection.json")
out.write_text(json.dumps(collection, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
print(f"Wrote {out} with {sum(len(i) for _, i in folders)} requests")
