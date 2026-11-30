# Roopawas Seva – backend API

Express 5 + TypeScript (run directly with `tsx`, no build step) + MongoDB Atlas via Mongoose. It
implements the API contract in `../shared/api.ts`, which the website also uses; types and rules come from
`../shared`.

**Status:** every endpoint in `../shared/api.ts` is implemented: auth and accounts (`/auth/*`,
`/accounts/*`), requests and photos (`/requests/*`, `/photos/*`), content (`/notices`, `/schemes`),
village Yojnas (`/yojnas/*`, `/bills/*`), the village figures (`/stats/*`) and the demo reset (`/demo/reset`,
demo mode only). The website uses it when `VITE_API_URL` is set.

## Content

- Notices, schemes and the public village figures are readable by anyone; only staff
  change them. Input is checked by `../shared/validate.ts`, which the website's mock uses too.
- A scheme citizens have applied for cannot be deleted (`409 in_use`) – close it instead; closed schemes
  are hidden from everyone but staff.
- `POST /demo/reset` reloads the sample data, ends every session and deletes the photos the server saved.
  It only exists with `DEMO_MODE=true`; otherwise it is a 404.

## Village Yojnas

- Public to read (`GET /yojnas`, `GET /yojnas/:id`); staff create and change them. Each yojna is one
  document holding its approval levels, funds with their instalments, and expenses.
- Rules: approved levels must come first, in order; a fund never receives more than it was sanctioned, and
  its sanctioned amount cannot drop below what was received; amounts are whole rupees; a fund with
  instalments or expenses, and a yojna with funds or expenses, cannot be deleted (`409 in_use`).
- Changes to one yojna run one after another in the server, and every save is checked against the version
  it read (retrying on a conflict), so two staff saving at once never lose each other's changes.
- Bill photos are checked like complaint photos and saved as `bill-<yojna>-<random>.jpg`. Unlike complaint
  photos they are public, so `/bills/<file>` needs no signed link. Replacing or removing a bill, or deleting
  its expense, deletes the file.

## Requests and photos

- Request numbers (`RP-2026-00128`) come from an atomic counter, so simultaneous complaints never share a
  number; everything is checked before a number is taken, so rejected complaints leave no gaps.
- Status changes only go forward (`nextStatuses`) and are saved only if the request is still in the status
  the admin saw: when two staff act at once, one succeeds and the other gets `400 invalid`.
- Photos arrive as data: URLs (at most `MAX_PHOTO_BYTES`), must really be JPEG, PNG or WebP (checked by
  their first bytes), and are written to `UPLOADS_DIR` under a name the server chooses.
- Photos are shown with `<img>` tags, which cannot send the login token, so a request's `photo` is a
  **signed link** (`/photos/RP-…?expires=…&sig=…`) handed only to people who may see the request. Links stop
  working after 1–2 hours and cannot be altered or reused for another request. Set `PHOTO_SECRET` to keep
  links valid across restarts.

## Logins and security

- A login returns a random token (sent back as `Authorization: Bearer <token>`); sessions last 30 days.
  Logout, deactivation and removal end sessions at once.
- Failed logins are limited to 5 per login ID and 30 per address in 15 minutes (`429 rate_limited`). The counters live in memory, which is fine
  for one server process. Behind a proxy, set `TRUST_PROXY` so the limits see visitors' real addresses.
- **No self sign-up:** there is no SMS provider for an OTP, so citizens cannot register themselves. Staff
  create citizen accounts (`POST /accounts/citizens`, User Management on the website and in the app). The first
  PIN is the last 4 digits of the mobile number (`defaultPin` in `shared/data.ts`); users change it with
  `POST /auth/pin`, which logs out their other devices. Staff reset a forgotten PIN to the same default
  (`POST /accounts/:id/reset-pin`).
- **Deleting a citizen** (`DELETE /accounts/:id`, staff) also deletes their requests and photo files: this is
  how a deletion request is carried out (see the website's `/delete-account` page).

## Run it

```bash
cp .env.example .env     # then fill it in (Windows: copy .env.example .env)
npm install
npm run seed             # demo: load the sample data (needs DEMO_MODE=true)
npm run setup            # real use: indexes + first super admin from SUPERADMIN_* (instead of seed)
npm run dev              # http://localhost:4000, restarts on changes
npm start                # without watching, for production
npm run typecheck
```

Requires Node.js 22 or newer. In Atlas, allow the server's IP address under **Network Access**, or the
connection is refused.

### Demo or real data

- **Demo** (`DEMO_MODE=true`): `npm run seed` loads the same sample data the website's mock uses – demo
  logins `9876543210` / `1111` (citizen), `sarpanch` / `1234` (admin), `superadmin` / `0000`. It refuses
  to run on a database that already has data; `npm run seed -- --reset` deletes everything and reloads.
- **Real** (`DEMO_MODE=false`): `npm run setup` creates the indexes and, if there is no super admin yet,
  one from `SUPERADMIN_LOGIN`, `SUPERADMIN_PIN`, `SUPERADMIN_NAME` and `SUPERADMIN_MOBILE`. It never
  deletes or overwrites anything, so it is safe to run on every deploy.

## Configuration (`.env`)

| Variable | What |
| --- | --- |
| `PORT` | Port to listen on (default 4000) |
| `MONGODB_URI` | MongoDB Atlas connection string |
| `MONGODB_DB` | Database name inside the cluster (default `roopawas-seva`) |
| `TRUST_PROXY` | Number of reverse proxies in front of the server (0 when reached directly) |
| `WEB_ORIGIN` | Website address(es) allowed to call the API, comma-separated |
| `UPLOADS_DIR` | Folder for uploaded photos; must be on a persistent disk in production |
| `PHOTO_SECRET` | Optional secret for signing photo links (otherwise a new one at each start) |
| `DEMO_MODE` | `true` enables demo logins, the reset endpoint and `npm run seed`; keep `false` for real use |
| `SUPERADMIN_*` | The first super admin, used by `npm run setup` only |

`.env` is never committed.

## Data

| Collection | What |
| --- | --- |
| `accounts` | Citizens and staff. Login IDs are unique; one citizen account per mobile number. PINs are stored as bcrypt hashes only. |
| `sessions` | Login sessions, keyed by a SHA-256 hash of the token (never the token itself); MongoDB deletes them when they expire. |
| `requests` | Complaints and scheme applications, keyed by their request number (`RP-2026-00128`). Photos are files in `UPLOADS_DIR`; only the file name is stored. |
| `counters` | The sequence request numbers are taken from. |
| `notices`, `schemes`, `baselines` | Content managed by the Panchayat (schemes keyed by their short ID). |
| `yojnas` | Village Yojnas with their levels, funds, instalments and expenses. Bill photos are files in `UPLOADS_DIR`. |

## Errors

Every error is JSON `{ "code": "..." }` with a matching HTTP status, using the codes in
`ErrorCode` (`../shared/api.ts`), e.g. `401 unauthorized`, `404 not_found`, `413 too_large`,
`500 server_error`. `GET /health` answers 503 while the database is unreachable.

## Where things are

| Path | What |
| --- | --- |
| `src/index.ts` | Connects to MongoDB, then starts the server |
| `src/app.ts` | The Express app: middleware, routes, error handling |
| `src/config.ts` | Settings from the environment / `.env` |
| `src/db.ts` | MongoDB connection |
| `src/models.ts` | Mongoose models (one per collection) |
| `src/serialize.ts` | Turns documents into the shared API types – the only way data leaves the server |
| `src/routes/` | The endpoints, one file per area (`auth`, `accounts`, `requests`, `content`, `yojnas`, `stats`, `demo`) |
| `src/photos.ts` | Checking and saving photos, signed photo links, `GET /photos/:id` and public bills (`GET /bills/:file`) |
| `src/auth.ts` | Sessions: start, end, and `authenticate(req, roles)` for routes |
| `src/citizens.ts` | Checks for citizen details, shared by adding a citizen and profile edits |
| `src/rateLimit.ts` | Attempt counters for logins and Reset demo |
| `src/http.ts` | Reading request bodies safely; `fail(status, code)` |
| `src/pins.ts` | PIN hashing |
| `src/sampleData.ts`, `src/scripts/` | Demo seed and the setup script |
