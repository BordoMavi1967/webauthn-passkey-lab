# webauthn-passkey-lab
passkey-recovery-lab
A small local demo of passkey (WebAuthn) login with an e-mail recovery path, built for a university project on passkey security and account recovery. Node.js, Express and SimpleWebAuthn.

Not secure by design. This project contains deliberate weaknesses so the experiments have something to measure. Do not use it as a template for a real service.

Goal

The project asks how WebAuthn passkeys protect against phishing and replay attacks through origin binding and challenge-response, and to what extent account recovery and other login methods can weaken that protection.

What has been done
Passkey registration and login with SimpleWebAuthn, with the expected origin, RP ID and a single-use challenge fixed on the server.
A simulated phishing site: the same server is reachable as app.localhost (legitimate) and evil.localhost (attacker).
A simple recovery path: a six-digit code, valid for ten minutes and single use, "sent" by printing it to the server console.
Four experiments, all run and recorded in the report:
Experiment	Result
Correct origin	Login succeeds
Incorrect origin	Browser refuses the passkey (SecurityError)
Replayed assertion	Server rejects it (challenge mismatch)
Weaker fallback	Recovery code gives access on the phishing origin
Vulnerabilities left in on purpose
The recovery code is not bound to an origin. It works from evil.localhost, which is the weakness the fallback experiment demonstrates.
Registration is not gated. Anyone can add a passkey to an existing username.
/recover/start reveals whether a username exists.
No rate limiting on recovery attempts, so a six-digit code could be guessed.
Hard-coded session secret, plain HTTP and in-memory storage. Fine for localhost, not for anything real.
Run it

Requires Node 20 or later and Chrome.

npm install
node server.js

Open http://app.localhost:3000. Restarting the server wipes all users and sessions, so register again before logging in. Tests used the Chrome DevTools WebAuthn virtual authenticator, which belongs to one tab and is removed when DevTools is closed.
