# Roopawas Seva – mobile app (React Native)

The citizen + Sarpanch mobile app, built with Expo / React Native. It has the same features as the
website (`../web`) and uses the same API contract (`../shared/api.ts`) and backend (`../server`).

## Where the data comes from

`app/.env` (committed) sets `EXPO_PUBLIC_API_URL=https://api.roopawas.in`, so `npm start` and `npm run build:apk`
use the live server. To use something else on your own computer, create `app/.env.local` (not committed; it wins
over `.env`, also for APK builds):

| `EXPO_PUBLIC_API_URL` | The app uses |
| --- | --- |
| `https://api.roopawas.in` (the default from `.env`) | The live backend. Logins, requests, photos… are real and shared with the website |
| e.g. `http://192.168.1.20:4000` | A backend running on your computer |
| Empty (`EXPO_PUBLIC_API_URL=`) | Built-in sample data saved on the phone (AsyncStorage): a self-contained demo that works offline. Village Yojnas need the server and say so |

With a server, the app covers the screen with a **No internet connection** page whenever the phone is offline
(`src/net.ts`, `src/components/Fallback.tsx`); requests wait and continue by themselves once it is back, and
whatever was on screen is kept. A screen that crashes while rendering shows a *Try again* page instead of
closing the app.

A phone cannot reach `localhost` on the computer: use the computer's address on the Wi-Fi (`ipconfig`),
and allow port 4000 through the Windows firewall. The server's `WEB_ORIGIN` only matters for browsers, not
for the app.

## Run it

```bash
npm install
npm start            # dev server (Expo Go or a dev build)
npm run typecheck
npm run lint
```

## Build for the Play Store (EAS)

`eas.json` has two profiles, both using the live server (`https://api.roopawas.in`):

| Profile | Makes | For |
| --- | --- | --- |
| `production` | A signed `.aab` (versionCode goes up by itself) | Uploading to the Play Store |
| `preview` | A signed `.apk` | Installing on test phones |

```bash
npx eas-cli@latest login                  # free Expo account
npx eas-cli@latest init                   # once: links this folder to an Expo project (adds its ID to app.json)
npx eas-cli@latest build -p android --profile production
```

The first build asks to create the Android signing key; let EAS create and keep it (it is needed for every
future update, so do not lose the Expo account). Download the `.aab` from the link it prints and upload it in
the Play Console (Testing → Internal testing first). Later, `npx eas-cli@latest submit -p android` can upload it
for you once a Play service-account key is set up.

## Build the demo APK

```bash
npm run build:apk    # uses the server from .env / .env.local (the live server by default)
# -> builds/roopawas-seva-<version>.apk
```

After adding a native package or a config plugin, build once with `npm run build:apk -- --clean`.

or directly with Gradle, after `android/` has been generated once:

```powershell
cd android
.\gradlew.bat assembleRelease -PreactNativeArchitectures=arm64-v8a
# -> android\app\build\outputs\apk\release\app-release.apk
```

- Built locally (`expo prebuild` + Gradle), signed with the debug key: fine for installing on
  demo phones, not for the Play Store. Needs JDK 17 and the Android SDK (`ANDROID_HOME`).
- `arm64-v8a` only, which covers practically every current Android phone. For old 32-bit
  phones use `-PreactNativeArchitectures=armeabi-v7a,arm64-v8a`.
- **Windows: keep this folder's path short.** The native build embeds the path twice in
  object-file names and fails with `build.ninja still dirty after 100 tries` once they pass
  260 characters. `subst` drives and junctions do not help.
- `react-native-gesture-handler`, `react-native-reanimated` and `react-native-worklets` are in
  `package.json` only to pin them to the Expo SDK's versions (Expo Router pulls them in);
  newer versions break the Windows build. Add packages with `npx expo install`.
- The build script stops leftover Gradle and Kotlin daemons before and after building.

## Demo script

Village information is open to everyone; the **लॉगिन करें** button (home screen or **अन्य** tab)
serves every role. Demo accounts are listed on the login screen (tap one to fill it in); see the main
README for the full list.

1. As a visitor: home, **ग्राम विकास योजनाएँ** (Village Yojnas), notices, village dashboard, help.
2. Log in as `sarpanch`, **उपयोगकर्ता प्रबंधन** → **नया नागरिक जोड़ें**: the citizen's details. Log out and log in as
   that citizen: their mobile number, and its last 4 digits as the PIN (change it under **अन्य → पिन बदलें**).
3. **मेरी समस्या** – raise a complaint with a photo and your GPS location; you get a number like
   `RP-2026-00129`. Track it under **मेरी आवेदनें**. Apply for a scheme under **योजनाएँ**.
4. Log in as `superadmin` / `0000` → **एडमिन प्रबंधन** to create an admin.
5. Log in as that admin (or `sarpanch` / `1234`): search **सभी आवेदन देखें**, open the complaint, move it
   forward with a note. Publish a notice, manage schemes, record a yojna expense with its bill.
6. Log back in as the citizen: the status, the note and who made the change are shown. A resolved
   complaint can be confirmed, or reopened within 30 days.
7. **अन्य → डेमो रीसेट करें** restores the sample data (on a demo server, or on the phone).

## Where things are

| Path | What |
| --- | --- |
| `src/app/` | Screens (Expo Router). `(tabs)/` = bottom tabs, `admin/` = staff area, `yojnas/` = public Village Yojnas |
| `src/api/` | `hooks.ts` (TanStack Query hooks used by screens), `http.ts` (the backend), `mock.ts` (sample data on the phone) – the website's `web/src/api` adapted for React Native |
| `src/store.ts` | Language and login session only |
| `src/components/` | UI kit (`ui.tsx`), request timeline, Village Yojna views and forms, **placeholder** logo and banner (`Art.tsx`) |
| `src/photo.ts` | Picks a photo and shrinks it below the API's size limit |
| `../shared/` | Types, catalogue, rules, API contract and sample data shared with the website and server (`@shared/...`) |

### Replacing the placeholder logo and banner

- In-app: replace the `Logo` and `Banner` components in `src/components/Art.tsx` with `<Image>`s.
- App icon / splash: replace the PNGs in `assets/` (same file names and sizes), then rebuild
  with `npm run build:apk -- --clean`.
