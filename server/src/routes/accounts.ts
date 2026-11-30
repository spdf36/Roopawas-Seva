import { CitizenDetails } from '@shared/api';
import { DESIGNATIONS, defaultPin, isMobile, isPin, isStaffLoginId, normaliseLoginId } from '@shared/data';
import { Router } from 'express';
import { isValidObjectId } from 'mongoose';
import { STAFF, authenticate, endAllSessions } from '../auth';
import { citizenFields, mobileTaken } from '../citizens';
import { body, fail, param, str } from '../http';
import { AccountDoc, AccountModel, RequestModel } from '../models';
import { deletePhoto } from '../photos';
import { hashPin } from '../pins';
import { toUser } from '../serialize';

export const accountsRouter = Router();

/** Designations an admin can be given (district administration is the super admin's own). */
const ADMIN_DESIGNATIONS = new Set(DESIGNATIONS.filter((d) => d.id !== 'district').map((d) => d.id));

const findAccount = async (id: string) => (isValidObjectId(id) && (await AccountModel.findById(id).lean())) || fail(404, 'not_found');

/** Nobody manages themselves or the super admin here; admins manage citizens; only the super admin manages admins. */
function checkCanManage(me: AccountDoc, account: AccountDoc) {
  if (account._id.equals(me._id) || account.role === 'superadmin' || (account.role === 'admin' && me.role !== 'superadmin')) {
    fail(403, 'forbidden');
  }
}

accountsRouter.get('/', async (req, res) => {
  const filter = str(req.query.role);
  if (filter !== 'citizen' && filter !== 'staff') fail(400, 'invalid');
  await authenticate(req, filter === 'citizen' ? STAFF : ['superadmin']);
  const list = await AccountModel.find(filter === 'citizen' ? { role: 'citizen' } : { role: { $in: STAFF } }).sort({ createdAt: 1 }).lean();
  res.json(list.map(toUser));
});

accountsRouter.post('/', async (req, res) => {
  await authenticate(req, ['superadmin']);
  const b = body(req);
  const name = str(b.name).trim();
  const loginId = normaliseLoginId(str(b.loginId));
  const mobile = str(b.mobile);
  const pin = str(b.pin);
  const designation = str(b.designation);
  if (!name || name.length > 80 || !isStaffLoginId(loginId) || !isMobile(mobile) || !isPin(pin) || !ADMIN_DESIGNATIONS.has(designation)) {
    fail(400, 'invalid');
  }
  // A taken login ID is rejected by the unique index (409 via the error handler).
  const account = await AccountModel.create({ role: 'admin', name, loginId, mobile, designation, pinHash: await hashPin(pin) });
  res.status(201).json(toUser(account.toObject()));
});

// Citizens cannot sign up themselves (no SMS provider for an OTP), so the Panchayat staff create their accounts.
accountsRouter.post('/citizens', async (req, res) => {
  await authenticate(req, STAFF);
  const details = body(req);
  const fields = citizenFields(details, false) as Required<Omit<CitizenDetails, 'mobile'>>;
  const mobile = str(details.mobile);
  if (!isMobile(mobile)) fail(400, 'invalid');
  if (await mobileTaken(mobile)) fail(409, 'exists');
  // Two staff adding the same number at once: the unique index rejects the second (409 via the error handler).
  // The citizen logs in with the last 4 digits of their number and then changes the PIN.
  const account = await AccountModel.create({ ...fields, role: 'citizen', mobile, loginId: mobile, pinHash: await hashPin(defaultPin(mobile)) });
  res.status(201).json(toUser(account.toObject()));
});

accountsRouter.patch('/:id', async (req, res) => {
  const me = await authenticate(req, STAFF);
  const active = body(req).active;
  if (typeof active !== 'boolean') fail(400, 'invalid');
  const account = await findAccount(param(req, 'id'));
  checkCanManage(me, account);
  const updated = await AccountModel.findByIdAndUpdate(account._id, { active }, { returnDocument: 'after' }).lean();
  // A deactivated account is logged out everywhere at once.
  if (!active) await endAllSessions(account._id);
  res.json(toUser(updated!));
});

// A forgotten PIN: staff set it back to the last 4 digits of the mobile number, and the user changes it again.
accountsRouter.post('/:id/reset-pin', async (req, res) => {
  const me = await authenticate(req, STAFF);
  const account = await findAccount(param(req, 'id'));
  checkCanManage(me, account);
  await AccountModel.updateOne({ _id: account._id }, { pinHash: await hashPin(defaultPin(account.mobile)) });
  await endAllSessions(account._id);
  res.status(204).end();
});

accountsRouter.delete('/:id', async (req, res) => {
  const me = await authenticate(req, STAFF);
  const account = await findAccount(param(req, 'id'));
  checkCanManage(me, account);
  await AccountModel.deleteOne({ _id: account._id });
  await endAllSessions(account._id);
  // Deleting a citizen (their deletion request) also deletes everything they sent: requests and photos.
  if (account.role === 'citizen') {
    const requests = await RequestModel.find({ 'citizen.mobile': account.mobile }, { photo: 1 }).lean();
    await RequestModel.deleteMany({ _id: { $in: requests.map((r) => r._id) } });
    await Promise.all(requests.flatMap((r) => (r.photo ? [deletePhoto(r.photo)] : [])));
  }
  res.status(204).end();
});
