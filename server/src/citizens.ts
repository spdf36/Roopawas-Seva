import { ProfilePatch } from '@shared/api';
import { AGE_GROUPS, OCCUPATIONS, WARDS } from '@shared/data';
import { fail, str } from './http';
import { AccountModel } from './models';

const ids = (list: { id: string }[]) => new Set(list.map((x) => x.id));
const AGE_GROUP_IDS = ids(AGE_GROUPS);
const WARD_IDS = ids(WARDS);
const OCCUPATION_IDS = ids(OCCUPATIONS);
const MAX_NAME = 80;

/** Citizen detail fields from a request body; `partial` allows leaving fields out (profile edits). */
export function citizenFields(raw: Record<string, unknown>, partial: boolean): ProfilePatch {
  const out: ProfilePatch = {};
  const check = (key: keyof ProfilePatch, valid: (v: string) => boolean) => {
    if (partial && raw[key] === undefined) return;
    const v = str(raw[key]).trim();
    if (!valid(v)) fail(400, 'invalid');
    out[key] = v;
  };
  check('name', (v) => v.length > 0 && v.length <= MAX_NAME);
  check('ageGroup', (v) => AGE_GROUP_IDS.has(v));
  check('ward', (v) => WARD_IDS.has(v));
  check('occupation', (v) => OCCUPATION_IDS.has(v));
  check('family', (v) => /^\d{0,2}$/.test(v));
  return out;
}

/** A citizen logs in with their mobile number, so it must not be another citizen's number or anyone's login ID. */
export const mobileTaken = async (mobile: string) => !!(await AccountModel.exists({ $or: [{ role: 'citizen', mobile }, { loginId: mobile }] }));
