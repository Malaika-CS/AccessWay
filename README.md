# AccessWay – Accessible Campus Navigation System

An HCI semester project: a responsive **React + Vite + Tailwind** web app and a **React Native + Expo** mobile app that plan step-free routes across a **fictional** campus, show live ramp / elevator / washroom status, speak directions aloud and let people report and track accessibility barriers.

> **All campus data is fictional.** AccessWay University, its buildings, classrooms, ramps, elevators, washrooms, paths and reported issues were invented for this project. See [About the data](#about-the-fictional-campus-data).

```
AccessWay/
├── web/        React + Vite + JavaScript + Tailwind CSS  (12 pages)
├── mobile/     React Native + Expo + React Navigation     (12 screens)
├── firebase/   Firebase templates, rules and seed script (NOT connected yet)
└── docs/       HCI_PROJECT_LOG.md – design decisions, heuristics, test evidence
```

## Demo account (no Firebase needed)

| | |
|---|---|
| Email | `alex.rivera@accessway-uni.edu` |
| Password | `AccessWay2026!` |

Both apps also have a **Continue as Alex Rivera** button. Everything you do (reports, status changes, saved places, settings) is saved **on your device only** and survives restarts. **Settings → Reset demo data** restores the original sample.

---

## Run on Windows 11

### 1. One-time setup
1. Install **Node.js 22 LTS (22.13 or newer)** from <https://nodejs.org>. Check with `node -v`.
   The mobile app's tooling (Expo SDK 58 / React Native 0.88) requires Node 22.13+ or 24.3+. The web app needs Node 20.19+ or 22.12+.
2. Open **Windows Terminal** (PowerShell).
3. If PowerShell says *"running scripts is disabled"* when you run `npm`, run this once:
   ```powershell
   Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
   ```
4. If you received this project as a ZIP, extract it, then **delete any existing `node_modules` folders** inside `web\` and `mobile\` (the ZIP from this build does not contain them).

### 2. Run the website
```powershell
cd AccessWay\web
npm install
npm run dev
```
Open <http://localhost:5173>. Sign in with the demo account (or press **Try the demo**).

Other web commands:
```powershell
npm run build      # production build into web\dist
npm run preview    # serve the production build at http://localhost:4173
npm test           # 37 automated tests (pathfinder, demo store, color contrast)
```

### 3. Run the mobile app
```powershell
cd AccessWay\mobile
npm install
npx expo start
```
* **On a phone:** install **Expo Go**, keep the phone on the **same Wi-Fi** as the PC, scan the QR code from the terminal. Expo Go must support **Expo SDK 58**; if your store version does not, use a development build (`npx expo run:android`) or the browser option below.
* **In the browser (quickest check):** press **`w`** in the terminal, or run `npx expo start --web`.
* **Android emulator:** start an emulator from Android Studio, then press **`a`**.
* **Different network / firewall problems:** `npx expo start --tunnel` (Expo may ask to install `@expo/ngrok`; answer yes). Allow Node.js through **Windows Defender Firewall** on private networks if the phone cannot connect.
* **Stale cache or odd errors:** `npx expo start -c`

### Troubleshooting
| Problem | Fix |
|---|---|
| `Unable to resolve module ...` | Delete `mobile\node_modules`, run `npm install`, then `npx expo start -c` |
| `EADDRINUSE` / port busy | Close the other dev server, or run `npm run dev -- --port 5174` |
| White page in the browser | Open DevTools (F12) → Console; then **Settings → Reset demo data** or clear site data for `localhost` |
| Voice is silent | Turn on **Settings → Speak directions**; check device volume; some browsers have no speech voices installed |
| Fonts look different offline | The website loads Inter / Plus Jakarta Sans from Google Fonts and falls back to system fonts offline |

---

## What is implemented

### Website – 12 pages (`web/src/pages`)
| # | Page | Route |
|---|---|---|
| 1 | Welcome / Landing (live example route map) | `/` |
| 2 | Login (working demo login, validation, show/hide password) | `/login` |
| 3 | Dashboard (alerts, stats, saved places, recent routes) | `/dashboard` |
| 4 | Interactive Campus Map (layers, zoom/pan, keyboard) | `/map` |
| 5 | Route Planner (primary + alternative, slope choice, voice guidance) | `/route` |
| 6 | Building and Classroom Finder (search + filters) | `/finder` |
| 7 | Building Details | `/buildings/:id` |
| 8 | Ramps and Elevators (status + staff status update) | `/facilities` |
| 9 | Accessible Washrooms (nearest-by-route, feature filters) | `/washrooms` |
| 10 | Report an Issue (validated form) | `/report` |
| 11 | Alerts and Issue Tracker (confirm / review / resolve / reopen) | `/alerts` |
| 12 | Settings and Help (profile, display, voice, route defaults, reset) | `/settings` |

### Mobile – 12 screens (`mobile/src/screens`)
Welcome/Onboarding · Login · Home · Dashboard · Campus Map · Building Finder · Building Details · Route Planner · Voice Navigation · Facilities and Elevators · Washrooms and Issue Reporting (Washrooms / Report / Tracker) · Profile and Settings.
Navigation: React Navigation **bottom tabs** (Home, Dashboard, Map, Routes, Profile) plus a **native stack** for the other screens.

### Core features (both apps)
* **Accessible routing** – Dijkstra over the campus graph; avoids stairs, slopes above your limit (**default 6%**) and blocked facilities; offers an alternative route.
* **Clear failure explanations** – if no route exists the app says why (outage, slope, stairs) and offers a choice, e.g. *Allow up to 7.8% for this trip* for the Hawthorne ramp, or *Go to Solaris North entrance instead* when the west ramp is out of service. Only **relevant** outages are reported.
* **Interactive map** drawn from the dataset coordinates, with R/E/W shapes plus ✓ / ! / × status badges (never color alone).
* **Finder** for buildings and classrooms; **ramp, elevator and washroom locator**.
* **Voice guidance** – Web Speech API on web, `expo-speech` on mobile; adjustable speed; spoken text is also shown on screen.
* **Issue reporting and tracking** – a high-severity report on a ramp/elevator reroutes everyone until resolved; resolving restores the facility.
* **Settings** – routing profile, slope default, high contrast, text scale (100–160%), reduced motion, voice, saved places, reset demo data.
* **Persistent Demo Mode** – `localStorage` (web) / `AsyncStorage` (mobile); no credentials.

### Accessibility and HCI
WCAG-oriented: contrast checked in tests (AA for the standard theme, AAA for high contrast), full keyboard operation, skip link, visible focus rings, ARIA labels/live regions/dialog focus handling, 44 px minimum touch targets, reduced motion, status by icon + text. Heuristic-by-heuristic notes are in [`docs/HCI_PROJECT_LOG.md`](docs/HCI_PROJECT_LOG.md).

## Demo Mode and Firebase

Firebase is **not configured and not required**. All screens use a `dataService` that reads and writes local storage. The `firebase/` folder keeps the config template, Firestore/Storage rules and a seed script for later. To add Firebase later, implement a store with the same method names as `createDemoStore` (`web/src/utils/demoStore.js`) and switch `dataService.getMode()`; no screen needs to change.

## About the fictional campus data

AccessWay University has **7 buildings, 18 classrooms, 6 elevators, 7 ramps, 7 accessible washrooms, 17 walking-graph nodes, 22 path edges and 5 sample issues**. The sample data deliberately includes a blocked ramp (Solaris West Plaza Ramp), an elevator outage (Curie North Wing), a steep 7.8% ramp (Hawthorne Courtyard) and a stairs shortcut, so routing edge cases can be demonstrated. The dataset files (`web/src/data/campusData.js`, `mobile/src/data/campusData.js`) were not modified in this build.

## Testing

| Layer | How to run | What it covers |
|---|---|---|
| Unit | `cd web && npm test` | 37 tests: normal route, blocked ramp, blocked elevator, steep ramp, inaccessible destination, alternative route, outage relevance, issue lifecycle, persistence, reset, contrast ratios |
| Web browser (optional) | `cd web && npm run build`, `npx vite preview --port 4173`, then `python tests/e2e/browser_smoke.py` (needs Python + `pip install playwright` + `playwright install chromium`) | 87 checks over all 12 pages |
| Mobile logic in a browser (optional) | see header of `mobile/tests/mobile_web_smoke.py` | 57 checks of the real mobile screens through react-native-web |
| Mobile bundling | `cd mobile && npx expo export --platform android` (also `ios`, `web`) | Metro resolves and compiles every module |

**Not tested:** a physical phone, Expo Go, an Android emulator or an iOS simulator. The mobile screens were exercised through react-native-web in Chromium and bundled for Android, iOS and web. Native text-to-speech output, touch gestures and real device layout still need a manual check on hardware.

## Known limitations
* Map markers on a phone are small at 1× zoom; use the zoom buttons or the item lists under the map (screen-reader alternative). Pinch-zoom is not implemented.
* No photo attachments on reports; no real authentication, multi-user sync or push notifications (Demo Mode is single-device).
* Walking time uses a fixed 55 m/min estimate.
* `npm audit` on `mobile/` reports 7 moderate/high advisories in Expo's own build tooling (`@expo/fingerprint` → `minimatch`, `domutils`). They are development-time packages, not bundled into the app, and the suggested fix is a forced breaking downgrade, so they were left as-is. `web/` reports 0.
* `web/` and `mobile/` each hold a copy of the shared logic (`utils/pathfinder.js`, `domain.js`, `demoStore.js`) because the apps are separate packages. Keep the copies identical when editing.
