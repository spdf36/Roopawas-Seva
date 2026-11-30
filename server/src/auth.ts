import { Session } from '@shared/api';
import { Role } from '@shared/data';
import { Request } from 'express';
import { createHash, randomBytes } from 'node:crypto';
import { Types } from 'mongoose';
import { fail } from './http';
import { AccountDoc, AccountModel, SessionModel } from './models';
import { toUser } from './serialize';

/** Logins last this long; after that the user logs in again. */
const SESSION_DAYS = 30;

/** Sessions are stored by this hash, never by the token itself. */
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

/** The token from `Authorization: Bearer <token>`, if any. */
export const bearerToken = (req: Request) => /^Bearer\s+(\S+)$/i.exec(req.get('authorization') ?? '')?.[1];

/** Starts a session for the account and returns what the login endpoint answers with. */
export async function startSession(account: AccountDoc): Promise<Session> {
  const token = randomBytes(32).toString('base64url');
  await SessionModel.create({
    _id: hashToken(token),
    accountId: account._id,
    expiresAt: new Date(Date.now() + SESSION_DAYS * 86_400_000),
  });
  return { token, user: toUser(account) };
}

export const endSession = (token: string) => SessionModel.deleteOne({ _id: hashToken(token) });

/** Logs an account out everywhere, e.g. when it is deactivated or removed; `keepToken` stays logged in. */
export const endAllSessions = (accountId: Types.ObjectId, keepToken?: string) =>
  SessionModel.deleteMany({ accountId, ...(keepToken ? { _id: { $ne: hashToken(keepToken) } } : {}) });

/** The logged-in, active account, or undefined (for endpoints that guests may also call). */
export async function currentUser(req: Request): Promise<AccountDoc | undefined> {
  const token = bearerToken(req);
  if (!token) return undefined;
  // One round trip for the session and its account: this runs on every logged-in call, and each trip to Atlas
  // costs well over 100 ms. MongoDB removes expired sessions only about once a minute, so check the time as well.
  const [found] = await SessionModel.aggregate<{ account: AccountDoc[] }>([
    { $match: { _id: hashToken(token), expiresAt: { $gt: new Date() } } },
    { $limit: 1 },
    { $lookup: { from: AccountModel.collection.name, localField: 'accountId', foreignField: '_id', as: 'account' } },
  ]);
  const account = found?.account[0];
  return account?.active ? account : undefined;
}

/** The logged-in account; rejects with 401 (no valid session) or 403 (a role not in `roles`). */
export async function authenticate(req: Request, roles?: Role[]): Promise<AccountDoc> {
  const account = await currentUser(req);
  if (!account) return fail(401, 'unauthorized');
  if (roles && !roles.includes(account.role)) return fail(403, 'forbidden');
  return account;
}

export const STAFF: Role[] = ['admin', 'superadmin'];
