import express from 'express';
import session from 'express-session';
import { generateRegistrationOptions, 
         verifyRegistrationResponse, 
         generateAuthenticationOptions,
         verifyAuthenticationResponse
 } from '@simplewebauthn/server';
import { randomInt } from 'node:crypto';

const app = express();
const port = 3000;

const rpName = 'WebAuthn Lab';
const rpID = 'app.localhost';                 
const origin = `http://${rpID}:${port}`; 

app.use(express.json());   
app.use(express.static('public'));
app.use(session({       
  secret: 'dev-only-secret',
  resave: false,
  saveUninitialized: true,
}));

const users = new Map();

app.post('/register/options', async (req, res) => {
  const { username } = req.body;        

  let user = users.get(username);       
  if (!user) {                          
    user = { username, credentials: [] };
    users.set(username, user);
  }

  const options = await generateRegistrationOptions({  
    rpName,
    rpID,
    userName: username,
  });

  req.session.challenge = options.challenge; 
  req.session.username = username;
  res.json(options);                        
});

app.post('/register/verify', async (req, res) => {
  const user = users.get(req.session.username); 
  if(!user) {
    return res.status(400).json({error: 'no registration in progress - start again'});
  }

  const verification = await verifyRegistrationResponse({
    response: req.body,
    expectedChallenge: req.session.challenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
  });

  if (verification.verified) {
    user.credentials.push(verification.registrationInfo.credential);
  }
  req.session.challenge = undefined;
  res.json({ verified: verification.verified });
});

app.post('/login/options', async (req, res) => {
  const { username } = req.body;
  const user = users.get(username);
  if(!user || user.credentials.length === 0){
    return res.status(400).json({error:'no credentials for that user - register first'});
  }

  const options = await generateAuthenticationOptions({
    rpID,
    allowCredentials: user.credentials.map((c) => ({
      id: c.id,
      transports: c.transports,
    })),
  });

  req.session.challenge = options.challenge;
  req.session.username = username;
  res.json(options);
});

app.post('/login/verify', async (req, res) => {
  const user = users.get(req.session.username); 

  
  const credential = user.credentials.find((c) => c.id === req.body.id);

  let verification;
  try{
  verification = await verifyAuthenticationResponse({
    response: req.body,
    expectedChallenge: req.session.challenge,
    expectedOrigin: origin,
    expectedRPID: rpID,
    credential,
  });
} catch (err) {
    req.session.challenge = undefined;
    return res.status(400).json({ verified: false, error: err.message});
  }


  if (verification.verified) {
    credential.counter = verification.authenticationInfo.newCounter;
    req.session.loggedInUser = user.username;
  }
  req.session.challenge = undefined;
  res.json({ verified: verification.verified });
});

app.post('/recover/start', (req, res) => {
  const { username } = req.body;
  const user = users.get(username);
  if (!user) return res.status(400).json({ error: 'unknown user' });

  const code = String(randomInt(0, 1000000)).padStart(6, '0');
  user.recoveryCode = code;
  user.recoveryExpires = Date.now() + 10 * 60 * 1000;

  console.log(`[simulated email] To: ${username}, your recovery code is ${code}`);
  res.json({ sent: true });
});

app.post('/recover/verify', (req, res) => {
  const { username, code } = req.body;
  const user = users.get(username);
  if (!user || !user.recoveryCode) return res.status(400).json({ error: 'no recovery in progress' });
  if (Date.now() > user.recoveryExpires) return res.status(400).json({ error: 'code expired' });
  if (code !== user.recoveryCode) return res.status(400).json({ error: 'wrong code' });

  user.recoveryCode = undefined;          
  req.session.loggedInUser = username;    
  res.json({ recovered: true });
});

app.get('/me', (req, res) => {
  res.json({ loggedInUser: req.session.loggedInUser || null });
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});