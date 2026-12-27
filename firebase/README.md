# AccessWay Firebase Backend Configuration

AccessWay currently runs in **Demo / Local Fallback Mode** using the fictional **AccessWay University** sample dataset so all features work immediately without requiring live Firebase credentials.

## Connecting Your Firebase Project Later

1. Create a project in the [Firebase Console](https://console.firebase.google.com/).
2. Enable:
   - **Authentication** (Email/Password provider)
   - **Cloud Firestore**
   - **Firebase Storage**
3. Copy `firebaseConfig.template.js` values into:
   - `web/.env` (`VITE_FIREBASE_*` variables, with `VITE_DATA_MODE=firebase`)
   - `mobile/.env` (`EXPO_PUBLIC_FIREBASE_*` variables, with `EXPO_PUBLIC_DATA_MODE=firebase`)
4. Deploy `firestore.rules` and `storage.rules` via Firebase CLI.
5. Seed initial campus data using `seedCampusData.js` (or import the JSON collections into Firestore).
