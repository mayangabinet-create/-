// What someone is told when signing up by email goes wrong. Lifts authProblem
// out of app.js; no account, email or request is made.
//
//     node tests/auth-email.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const app = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const start = app.indexOf('function authProblem(');
const authProblem = new Function(app.slice(start, app.indexOf('\n        }\n', start) + 10) + '\nreturn authProblem;')();

const unconfirmed = authProblem({ code: 'email_not_confirmed', message: 'Email not confirmed' });
assert.ok(unconfirmed.resend && /Confirm your email/.test(unconfirmed.text), 'an unconfirmed account is offered the email again');
assert.ok(authProblem({ code: 'otp_expired' }).resend, 'so is an expired link');

const refused = authProblem({ code: 'email_address_not_authorized', message: 'Email address "a@example.com" not authorized' });
assert.ok(!refused.resend && /our side/.test(refused.text), 'a mailer that refuses the address is not blamed on the learner');
assert.match(authProblem({ code: 'over_email_send_rate_limit' }).text, /Too many emails/);
assert.equal(authProblem({ message: 'Invalid login credentials' }).text, 'Invalid login credentials', 'anything else is passed on');
assert.ok(authProblem(null).text, 'and nothing at all still says something');

assert.match(app, /signUp\(\{ email, password, options: \{ emailRedirectTo: appBaseUrl\(\) \+ '\/' \} \}\)/, 'the confirmation link comes back to this site');
assert.match(app, /identities\?\.length === 0/, 'an address that already has an account is not told to wait for an email');
assert.match(html, /id="authGoogleBtn" hidden/, 'Google is hidden until the project says it is on');
console.log('auth email: ok');
