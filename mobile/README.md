# AccessWay – Mobile app

React Native 0.88 + Expo SDK 58 + React Navigation (bottom tabs + native stack). See the [root README](../README.md) for Windows setup, demo credentials and the feature list. Requires **Node 22.13+**.

```powershell
npm install
npx expo start          # scan the QR code with Expo Go, or press w (browser) / a (Android emulator)
npx expo start -c       # clear the Metro cache
npx expo export --platform android   # verify bundling without a device
```

## Structure
```
App.js                    providers, font loading, loading/error gate
src/navigation/           RootNavigator (auth-aware stack + 5 tabs)
src/screens/              12 screens
src/components/           ui.js (UI kit), CampusMap (react-native-svg), FacilityCard, StatusBadge, BrandLogo
src/context/              AppDataContext, AccessibilityContext, ToastContext
src/hooks/useVoice.js     expo-speech wrapper
src/services/             dataService (Demo Mode over AsyncStorage), firebase (dormant)
src/utils/                pathfinder, domain, demoStore (identical to web/)
src/data/campusData.js    fictional AccessWay University (unchanged)
tests/mobile_web_smoke.py optional: runs the real screens in a browser via react-native-web
```

## Notes
* Demo Mode persists to AsyncStorage (`accessway_demo_*` keys). **Profile → Reset demo data** restores the sample.
* Fonts: Plus Jakarta Sans via `@expo-google-fonts/plus-jakarta-sans`; the app falls back to the system font if loading fails.
* `react-dom`, `react-native-web` and `@expo/metro-runtime` are included so `npx expo start --web` works.
* Not tested on physical hardware (see root README).
