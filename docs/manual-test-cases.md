# Manual Test Cases: Login Feature v1.0 (Web)

Browser checks that Postman cannot do. Written by Elena (QA, Xemxao Engineer HQ) and adjusted by Claude to match the built app:
real test users, exact messages, and testing tips. TC-MAN-13 to TC-MAN-18 were added to cover the rest of the test plan.

**Browsers:** latest 2 versions of Chrome, Edge, Firefox and Safari on desktop.
**Test users:** see the README (main user: `alice_test` / `Sunny-Day-2026`).
**Out of scope:** security testing and the password-reset flow.

| ID | Title | Steps | Test data | Expected result | Priority |
|---|---|---|---|---|---|
| TC-MAN-01 | Show/hide password with the mouse | 1. Open the login page. 2. Type a password. 3. Click **Show**. 4. Click **Hide**. | `Sunny-Day-2026` | Password is hidden by default. **Show** reveals it and the button changes to **Hide**. **Hide** hides it again. The form is not submitted. | High |
| TC-MAN-02 | Show/hide resets on reload | 1. Type a password and click **Show**. 2. Reload the page. | `Sunny-Day-2026` | After reload the password field is empty and hidden again. | Medium |
| TC-MAN-03 | Full login with keyboard only | 1. Open the login page (focus starts in Username). 2. Press Tab through: Username → Password → Show → Remember me → Forgot password? → Log in. 3. Type the username and password, press Space on Remember me, press Enter. | `alice_test` / `Sunny-Day-2026` | Every control is reached in that order with a clear blue focus outline. Space ticks the checkbox. Enter logs in and opens the Home feed. | High |
| TC-MAN-04 | Keyboard-only error handling | 1. Leave both fields empty and press Enter. 2. Use Shift+Tab / Tab to fix the fields. 3. Press Enter again. | Empty, then `alice_test` / `Sunny-Day-2026` | Errors "Enter your username." and "Enter your password." appear, focus moves to the first field with an error, focus is never trapped, and the corrected form logs in. | Medium |
| TC-MAN-05 | Screen reader: labels and states | 1. Turn on NVDA (Windows) or VoiceOver (Mac). 2. Move through every control. | – | Reads "Username, edit, required" and "Password, required"; the toggle as "Show password, toggle button, not pressed" (then "Hide password, pressed"); "Remember me, checkbox, not checked"; "Forgot password?, link"; "Log in, button". | High |
| TC-MAN-06 | Screen reader: error and timeout messages | 1. With the screen reader on, log in with a wrong password. 2. Trigger a session timeout (see tip below) and reload the home page. | `alice_test` / `Wrong-Password-1` | "Incorrect username or password. Please try again." is read out automatically. After the timeout, "Your session has expired. Please log in again." is read out on the login page. | High |
| TC-MAN-07 | Remember me keeps you logged in after closing the browser | 1. Log in with **Remember me** ticked. 2. Close every browser window. 3. Reopen the browser and go to the app. | `alice_test` / `Sunny-Day-2026` | You go straight to the Home feed. In DevTools → Application → Cookies, `sid` expires 30 days after login. | High |
| TC-MAN-08 | Without Remember me, closing the browser logs you out | 1. Log in with **Remember me** not ticked. 2. Close every browser window. 3. Reopen and go to the app. | `alice_test` / `Sunny-Day-2026` | The login page appears. In DevTools the `sid` cookie shows **Session** as its expiry. **Note:** turn off "Continue where you left off" (Chrome/Edge) first, because that setting keeps session cookies alive. | High |
| TC-MAN-09 | Session timeout message after 30 idle minutes | 1. Log in without Remember me. 2. Leave the app untouched for 30 minutes. 3. Reload or switch back to the tab. | `alice_test` / `Sunny-Day-2026` | You are sent to the login page with "Your session has expired. Please log in again." | High |
| TC-MAN-10 | Activity resets the idle timer | 1. Log in without Remember me. 2. After 20 minutes, reload the Home feed. 3. Wait another 20 minutes and reload again. | `alice_test` / `Sunny-Day-2026` | You stay logged in both times: you were never idle for 30 minutes in a row. | Medium |
| TC-MAN-11 | Forgot password link | 1. On the login page, click **Forgot password?** (or Tab to it and press Enter). 2. Reload the page. | – | The "Forgot password" placeholder page opens at `/forgot-password`, also after reload, with no errors. **Back to log in** returns to the login page. | Medium |
| TC-MAN-12 | All 4 browsers | Repeat TC-MAN-01, 03, 07, 09, 11, 13 and 14 in Chrome, Edge, Firefox and Safari. | As above | Same layout and behaviour in every browser; nothing overlaps or is cut off. | High |
| TC-MAN-13 | Wrong username or password | 1. Log in with a wrong password. 2. Log in with an unknown username. | `alice_test` / `Wrong-Password-1`; `nobody_here` / `Sunny-Day-2026` | Both show the same message: "Incorrect username or password. Please try again." The password field is cleared; the username stays. | High |
| TC-MAN-14 | Username format message | Enter each username with any password and press **Log in**. | `ab`; `alice-test`; `alice@example.com`; 31 characters | Each shows "Username must be 3–30 characters and use only letters, numbers, dots or underscores." | High |
| TC-MAN-15 | Username is not case-sensitive | Log in with mixed case and spaces around the username. | `  Alice_TEST  ` / `Sunny-Day-2026` | Login works; Home feed shows @alice_test. | Medium |
| TC-MAN-16 | Logout | 1. Log in. 2. Click **Log out**. 3. Press the browser Back button. | `alice_test` / `Sunny-Day-2026` | Login page shows "You have been logged out." Going Back does not show the Home feed; you stay on (or return to) the login page. | High |
| TC-MAN-17 | Pages need the right login state | 1. While logged out, open `/home`. 2. While logged in, open `/login`. | – | 1. You are sent to the login page. 2. You are sent to the Home feed. | Medium |
| TC-MAN-18 | Small and large windows | View the login page at about 400 px wide and at full screen. | – | Everything fits and is readable; no sideways scrolling; buttons are easy to click. | Medium |

## Tip: test the timeout without waiting 30 minutes

On a local or test server, start it with `IDLE_TIMEOUT_MINUTES=1 npm start` (1 minute).
For TC-MAN-06, 09 and 10, wait 1 minute instead of 30 (for TC-MAN-10, reload after 40 seconds, then again after another 40 seconds).
Run the real 30-minute check once on staging.
