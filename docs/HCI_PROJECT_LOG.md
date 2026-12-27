# AccessWay – HCI Semester Project Documentation & Prompt Log

> **Important Note:** All campus buildings, classrooms, facilities, coordinates, and accessibility issues in the current demo dataset belong to **AccessWay University**, a **fictional university campus** created for demonstration and HCI evaluation purposes.

## Project Metadata
- **Project Title:** AccessWay – Accessible Campus Navigation System
- **Author / Role:** HCI Semester Project
- **IDE:** Google Antigravity
- **AI Model:** Gemini 4 Hydrogen
- **Target Platforms:**
  1. Responsive SaaS Web Application (`web/`) — React, Vite, JavaScript, Tailwind CSS
  2. Mobile Application (`mobile/`) — React Native, Expo
  3. Backend Architecture (`firebase/`) — Firebase Authentication, Cloud Firestore, Firebase Storage (with Demo/Local Fallback Mode)

---

## Chronological Prompt & Implementation Log

### Prompt 1 — Initial Project Analysis & Architecture Request
- **User Goal:** Analyze the "AccessWay – Accessible Campus Navigation System" HCI project and propose a complete architecture, folder structure, minimum 10 website pages, minimum 10 mobile screens, database structure, and development plan without generating the project immediately.
- **Outcome:** Delivered initial architectural analysis, 12-page web plan, 12-screen mobile plan, Firestore schema, WCAG/HCI design system, and 6-phase plan, and asked clarifying questions about Firebase credentials and campus dataset preference.

> **Correction (Prompt 3 audit):** this log originally stated 24 graph nodes and 32 path edges. The dataset actually contains **17 nodes and 22 edges**. The log has been corrected; the dataset itself was never changed.

### Prompt 2 — Detailed Specifications & Phase 1 Execution
- **User Decisions & Requirements:**
  - Confirmed Demo/Local Fallback Mode first (no Firebase project yet), structured so Firebase can be connected later without rewriting application code.
  - Defined fictional campus **"AccessWay University"** with 6–8 buildings, 15+ classrooms, accessible entrances, ramps, elevators, washrooms, connected walking paths, map locations, and sample issues.
  - Specified exact brand palette (`#123B67` Deep Navy Blue, `#167D8D` Accessible Teal, `#EAF3F9` Soft Background, `#FFFFFF` White, `#172B40` Dark Text) and typography (`Inter` / `Plus Jakarta Sans`).
  - Specified 12 website pages, 12 mobile screens, graph-based accessible routing, HCI heuristics, accessibility controls, and strict phased execution (**Phase 1 ONLY**).
- **Phase 1 Implementation Decisions:**
  1. **Unified Design Tokens:** Defined consistent color, typography, spacing, radius, and semantic status tokens across `web/tailwind.config.js`, `web/src/styles/tokens.css`, and `mobile/src/theme/tokens.js`.
  2. **Consistent Fictional Campus Dataset:** Authored identical "AccessWay University" datasets in `web/src/data/campusData.js`, `mobile/src/data/campusData.js`, and `firebase/seedCampusData.js` (7 buildings, 18 classrooms, 6 elevators, 7 ramps, 7 accessible washrooms, 17 graph nodes, 22 path edges, and 5 sample issues).
  3. **Adapter-Based Data Service:** Built `dataService.js` in both `web/` and `mobile/` supporting `"demo"` mode (local in-memory/localStorage state) and `"firebase"` mode via environment config, preventing any UI rewrites when Firebase keys are added later.
  4. **Zero-Emoji Iconography & Non-Color-Only Status:** Enforced `lucide-react` (web) and `@expo/vector-icons` (mobile) for all UI icons, pairing every facility status with distinct icons and explicit text badges (`Operational`, `Caution`, `Out of Service`).

---

## Folder Structure Overview

```text
AccessWay/
├── docs/
│   └── HCI_PROJECT_LOG.md
├── firebase/
│   ├── README.md
│   ├── firebaseConfig.template.js
│   ├── firestore.rules
│   ├── storage.rules
│   └── seedCampusData.js
├── web/
│   └── (React + Vite + JavaScript + Tailwind CSS)
└── mobile/
    └── (React Native + Expo)
```


---

### Prompt 3 — Audit and Full Implementation

**Audit findings (before any change).** The mobile app could not start (`@expo/vector-icons` imported but not installed; uploaded `node_modules` incomplete); web high-contrast mode left navy text on a black background because Tailwind colors were hard-coded hex values; the pathfinder reported every blocked facility on campus instead of the relevant ones and gave no reason when a destination was unreachable; mobile Demo Mode was in-memory only; `vite` was only present as a peer dependency; React Router 6 had 2 advisories; `SafeAreaView` from `react-native` is deprecated; the log overstated the graph size.

**Fixes applied**
| Issue | Resolution |
|---|---|
| Mobile startup | Added and pinned SDK-58-compatible dependencies via `expo install` (navigation, safe-area, screens, SVG, AsyncStorage, speech, vector icons, fonts). Android, iOS and web bundles compile. |
| High contrast (web) | All Tailwind colors now map to CSS variables (`tokens.css`); `data-contrast='high'` swaps the palette app-wide (AAA contrast, verified by tests). |
| Outage reporting | `findAccessibleRoutes` compares a baseline route (ignoring outages) with the real route and reports only facilities on the shortest path that the user was routed around. |
| Unreachable destinations | Structured `failure` object with code `blocked` / `slope` / `stairs` / `disconnected`, the facilities or slope involved, alternative entrances, and a suggested action. Default slope limit remains **6%**; the user can allow the minimum needed slope (e.g. 7.8%) for one trip or change the default in Settings. |
| Mobile persistence | AsyncStorage adapter under the shared `createDemoStore`. |
| Missing data operations | Update/confirm/resolve issues, set facility status, reset demo, demo sign-in/out, recent routes, saved places. |
| Dependencies | `vite` declared explicitly; `react-router-dom` upgraded to 7.18.8 (`npm audit` 0 vulnerabilities for `web/`). |
| Deprecated API | `SafeAreaView` replaced by `react-native-safe-area-context`. |
| Repo hygiene | Root, `web/` and `mobile/` `.gitignore`; committed `web/dist` and Expo template `LICENSE` removed. |

**Architecture**
* One `AppDataContext` per app owns data, session, profile, issues and facility state. `AccessibilityContext` derives theme and preferences from the persisted profile.
* `utils/demoStore.js` is a storage-agnostic "mini backend" (same code on web and mobile) so Firebase can later replace it behind the same method names.
* `utils/pathfinder.js` and `utils/domain.js` are shared logic copies kept identical in `web/` and `mobile/`.
* A facility with an **open high-severity issue** is displayed and routed as out of service; resolving the issue restores it.

**Nielsen's heuristics: where they appear**
| Heuristic | Examples |
|---|---|
| Visibility of system status | Status badges on every facility; live result counts (`aria-live`); route step progress; toasts for every save; "Routed around an outage" notices |
| Match with the real world | Plain-language errors ("No step-free route… because Curie North Wing Elevator is out of service"); building names and codes, not IDs |
| User control and freedom | Per-trip slope/stairs overrides, swap start/destination, clear filters, reopen resolved reports, reset demo data, Escape closes dialogs |
| Consistency and standards | One UI kit, one icon set, identical behavior and wording on web and mobile |
| Error prevention | Confirm dialogs for resolve and reset (with the consequence stated), duplicate-confirmation guard, "this will reroute people" warning before submitting a high-severity report |
| Recognition over recall | Saved places, recent routes, pick-lists instead of free text, prefilled report forms from facility links |
| Flexibility and efficiency | Global search, deep links such as `/route?from=…&to=…`, quick actions, keyboard operation |
| Aesthetic and minimalist design | Calm palette, one primary action per card, details behind disclosure |
| Help users recover from errors | Inline field errors with focus moved to the first error; no-route messages offer a next step |
| Help and documentation | Settings → Help (FAQ, keyboard shortcuts, demo credentials) |

**Accessibility measures:** contrast ratios asserted in unit tests (AA standard theme, AAA high contrast); skip link, landmarks, focus management on route change and dialogs; visible 3-4 px focus rings; keyboard-operable map; status never by color alone; 44 px touch targets; reduced motion (OS setting and in-app); text scaling 100-160%; screen-reader labels and live regions; every spoken instruction is also shown as text.

**Test evidence (what was actually run)**
| Test | Result |
|---|---|
| `web`: `npm test` (node:test) | 37 / 37 passed (14 pathfinder, 6 demo-store, 17 contrast) |
| `web`: `npm run build` | Passed |
| `web`: browser smoke (Chromium, 87 checks: all 12 pages, interactions, voice via mocked speech, persistence, reset, responsive 390/768 px, console clean) | 87 / 87 passed |
| `mobile`: Metro bundle Android / iOS / web | All three compiled |
| `mobile`: real screens run through react-native-web in Chromium at 390 px (57 checks: onboarding, login, all tabs, map, finder, details, routing edge cases, voice flow, facilities, washrooms, report, tracker, settings, persistence across reload, reset, sign-out) | 57 / 57 passed |
| Physical device, Expo Go, Android emulator, iOS simulator | **Not tested** (not available in the build environment) |

**Pathfinder scenarios verified:** normal route (Turing Hall to Solaris North, 405 m); blocked ramp (Solaris West Plaza Ramp, with alternative entrance); detour around a newly blocked ramp (reported as avoided); blocked elevator (Curie North Wing, with suggestion to use the Curie entrance); steep ramp (Hawthorne 7.8% vs the 6% limit, then allowed at 7.8%); stairs-only destination (explained; routable only when stairs are allowed); alternative route differs from the primary and remains step-free.

**Known limitations:** see the root README (no hardware testing, small map markers on phones, no photo attachments, local-only data, 7 advisories in Expo build tooling).

#### Final folder structure
```text
AccessWay/
├── README.md
├── .gitignore
├── docs/HCI_PROJECT_LOG.md
├── firebase/                (templates, rules, seed script: unchanged, not connected)
├── web/
│   ├── src/{pages,components,context,services,utils,data,styles}
│   └── tests/               (unit tests + optional e2e)
└── mobile/
    ├── App.js
    ├── src/{screens,navigation,components,context,hooks,services,utils,data,theme}
    └── tests/               (optional react-native-web smoke test)
```
