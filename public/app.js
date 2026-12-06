const { startRegistration, startAuthentication } = SimpleWebAuthnBrowser;

let lastAssertion = null;

document.getElementById('login').onclick = async () => {
  const username = document.getElementById('username').value;

  const options = await fetch('/login/options', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username }),
  }).then((r) => r.json());

  const response = await startAuthentication({ optionsJSON: options });
  lastAssertion = response;

  const verification = await fetch('/login/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(response),
  }).then((r) => r.json());

  document.getElementById('log').textContent = 'login verified: ' + verification.verified;
};

document.getElementById('register').onclick = async () => {
  const username = document.getElementById('username').value;

  const options = await fetch('/register/options', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username }),
  }).then((r) => r.json());

  

  const response = await startRegistration({ optionsJSON: options });

    const verification = await fetch('/register/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(response),
  }).then((r) => r.json());

  document.getElementById('log').textContent = 'verified: ' + verification.verified;
 
};

document.getElementById('recover-start').onclick = async () => {
  const username = document.getElementById('username').value;

  const result = await fetch('/recover/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username }),
  }).then((r) => r.json());

  document.getElementById('log').textContent = result.sent
    ? 'recovery code sent — check the server console (the simulated inbox)'
    : 'error: ' + result.error;
};

document.getElementById('recover-verify').onclick = async () => {
  const username = document.getElementById('username').value;
  const code = document.getElementById('code').value.trim();

  const result = await fetch('/recover/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, code }),
  }).then((r) => r.json());

  document.getElementById('log').textContent = result.recovered
    ? 'recovered: logged in as ' + username + ' (no passkey used)'
    : 'recovery failed: ' + result.error;
};

document.getElementById('replay').onclick = async () => {
  if (!lastAssertion) {
    document.getElementById('log').textContent = 'nothing to replay — log in first';
    return;
  }
  const result = await fetch('/login/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(lastAssertion),
  }).then((r) => r.json());

  document.getElementById('log').textContent =
    'replay: verified ' + result.verified + (result.error ? ' — ' + result.error : '');
};

document.getElementById('me').onclick = async () => {
  const result = await fetch('/me').then((r) => r.json());
  document.getElementById('log').textContent =
    'logged in as: ' + (result.loggedInUser ?? 'nobody');
};

