import { isPin, normaliseLoginId } from '@shared/data';
import { Router } from 'express';
import { authenticate, bearerToken, endAllSessions, endSession, startSession } from '../auth';
import { citizenFields } from '../citizens';
import { body, fail, str } from '../http';
import { AccountModel } from '../models';
import { checkPin, hashPin } from '../pins';
import { checkLimit, countAttempt, resetLimit } from '../rateLimit';
import { toUser } from '../serialize';

export const authRouter = Router();

const MINUTE = 60_000;
/** Compared against when the login ID does not exist, so that case takes as long as a wrong PIN. */
const DUMMY_HASH = await hashPin('0000');

authRouter.post('/login', async (req, res) => {
  const loginId = normaliseLoginId(str(body(req).loginId));
  const pin = str(body(req).pin);
  // Failed logins count per login ID (stops guessing one account's PIN) and per address (stops trying many accounts).
  const idKey = `login:${loginId}`;
  const ipKey = `login-ip:${req.ip}`;
  checkLimit(idKey, 5);
  checkLimit(ipKey, 30);

  const account = loginId ? await AccountModel.findOne({ loginId }).lean() : null;
  const pinOk = await checkPin(pin, account?.pinHash ?? DUMMY_HASH);
  if (!account || !pinOk) {
    countAttempt(idKey, 15 * MINUTE);
    countAttempt(ipKey, 15 * MINUTE);
    fail(401, 'invalid_login');
  }
  if (!account!.active) fail(403, 'inactive');
  resetLimit(idKey);
  res.json(await startSession(account!));
});

authRouter.post('/logout', async (req, res) => {
  const token = bearerToken(req);
  if (token) await endSession(token);
  res.status(204).end();
});

authRouter.get('/me', async (req, res) => {
  res.json(toUser(await authenticate(req)));
});

authRouter.patch('/me', async (req, res) => {
  const me = await authenticate(req, ['citizen']);
  const patch = citizenFields(body(req), true);
  const updated = await AccountModel.findByIdAndUpdate(me._id, patch, { returnDocument: 'after' }).lean();
  res.json(toUser(updated!));
});

authRouter.post('/pin', async (req, res) => {
  const me = await authenticate(req);
  const b = body(req);
  const pin = str(b.pin);
  if (!isPin(pin)) fail(400, 'invalid');
  // Someone with a borrowed, logged-in phone must not be able to guess the current PIN.
  const key = `pin:${me._id}`;
  checkLimit(key, 5);
  if (!(await checkPin(str(b.current), me.pinHash))) {
    countAttempt(key, 15 * MINUTE);
    fail(401, 'invalid_login');
  }
  resetLimit(key);
  await AccountModel.updateOne({ _id: me._id }, { pinHash: await hashPin(pin) });
  // Other devices logged in with the old PIN are logged out; this one stays in.
  await endAllSessions(me._id, bearerToken(req));
  res.status(204).end();
});
