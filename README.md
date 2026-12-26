# SafeNest — Hostel SOS · Safety update

A React Native and TypeScript personal-safety companion built for a campus/hostel internship project. SafeNest prepares a location-based alert to a trusted contact. It is not an emergency dispatch platform and must not be relied on as the only way to get help.

## Features

- New teal and muted-red design system, original SafeNest icon, light and dark appearance, and first-run onboarding.
- Animated SOS press, tactile feedback on supported devices, five-second cancel window, and review-before-sharing message flow.
- GPS permission and location-service checks; a 15-second high-accuracy request, followed by a short lookup for a recent, sufficiently accurate cached fix. The review distinguishes a recent last-known position from a fresh fix and shows the capture time and estimated accuracy. The user may cancel or continue without location.
- Optional in-app OpenStreetMap preview (native mobile, online) and external Google Maps link. The user explicitly chooses to load a map; this discloses the snapshot to its provider.
- Contacts and customizable alert text stored using Expo SecureStore on Android/iOS, rather than plaintext AsyncStorage.
- Six trusted contacts with add, edit, remove, direct call, validation, and a selectable primary contact. Select any saved contact in the alert review. No contact is messaged without the user confirming in their messaging app.
- Clearly labelled live test alerts (the emergency message is replaced by a fixed test notice); optional hostel room or landmark if GPS is unavailable; retry location without losing the recipient or landmark.
- Practice mode on first launch, with a clearly visible Home action to add a contact or enable live mode; location and external communication are never accessed in that mode. Browser is practice only.

## Run on your laptop and phone

Install a supported Node.js LTS (Node 22.13+ for SDK 58), VS Code, and matching Expo Go on Android/iOS. Extract the ZIP to a **new folder**. Do not overwrite the earlier HostelSOS project.

Open the inner `SafeNest` folder in VS Code. In the integrated terminal:

```sh
npm ci
npx expo start
```

Connect your phone to the same Wi-Fi and scan the QR code using Expo Go on Android or Camera on iOS. Use the current Expo Go version matching SDK 58. If needed, sign into the same Expo account on the phone and CLI. For connection problems try `npx expo start --tunnel`.

For a layout preview on your computer:

```sh
npm run web
```

In web preview contacts and custom messages are held in memory and reset on reload. GPS and real messages are disabled; only non-sensitive settings and practice history persist. This is intentional: the browser is not a substitute for the native app.

## Architecture

```
App.tsx                     SOS flow, views, onboarding, permission handling
src/ui.tsx                  Themed reusable UI components
src/domain.ts               Types, validation, alert composition, coordinate links, private/public data split
src/location.ts             Bounded location request and validated fallback; injectable provider
src/storage.ts              SecureStore + AsyncStorage persistence
src/MapPreview.native.tsx   Native opted-in map viewer
src/MapPreview.tsx          Safe browser fallback
tests/domain.test.mjs       Pure-logic automated tests
app.json                    Native configuration and app identity
eas.json                    APK preview build profile
```

The four views use a simple state-driven tab bar rather than a routing library, keeping the code accessible to a new React Native developer. No backend, API key or account login is required for the basic app; online map and external message apps need their respective network/service availability.

### Privacy and reliability

- On device, contact names/phone numbers/primary choice and custom alert message are saved in encrypted native SecureStore records. A maximum of six short contacts, input length limits, and error handling keep payloads small. No claim of biometric protection is made.
- Settings and up to 50 generic activity labels are saved with AsyncStorage, which is not encrypted.
- GPS snapshots and generated alert text are kept in memory, not written to local history. No background tracking or server is involved.
- Map preview is an explicit network request to OpenStreetMap. It can be unavailable offline; a Google Maps link is still an alternative when online. The app never opens the map automatically.
- Sending opens the phone's SMS composer or WhatsApp. Open or sent status is not proof of receipt. Android SMS outcomes may be unknown.
- The app starts in practice mode on first installation. After explicit opt-in with a saved contact, live mode is remembered across native launches. Removing all contacts returns to practice. Browser sessions remain practice-only. It cancels any running countdown if sent to background. It requires a primary contact for live mode. The test alert feature still requests real location and opens a real messaging app, so use a consenting contact. A location snapshot may be approximate or outdated by the time you share it.
- If secure storage fails, the app reports a storage warning; do not assume unsaved edits survived a restart.
- This renamed version uses a separate app identity and storage namespace from Hostel SOS 1.0. Previous contacts and settings are not migrated automatically. Re-enter consenting test contacts in SafeNest.

## Walkthrough & testing checklist

Run the automated checks:
```sh
npm test
npm run typecheck
npm run lint
npx expo-doctor
```

Then test on the actual Android/iOS device:

- [ ] First launch onboarding; start in practice mode. From Home, add a consenting contact, then tap Enable live mode. Tap **Send test alert** from Home for a fixed, clearly labelled test message.
- [ ] Add, edit, select, remove contacts; test invalid and duplicate phone numbers, six-contact limit.
- [ ] Edit emergency message; restart native app to verify secure contacts and message persist.
- [ ] Change appearance; restart to verify appearance and chosen mode persist; remove all contacts to verify return to practice.
- [ ] Practise alert; cancel countdown; verify no GPS, no SMS, no WhatsApp, no calls.
- [ ] Complete practice alert; confirm custom message preview and practice history.
- [ ] Enable live mode with a consenting test contact.
- [ ] Deny permission or turn GPS off; verify useful message, landmark input and recovery. Test Continue without GPS and Cancel during acquisition. Verify late results do not replace a cancelled or skipped alert.
- [ ] Grant foreground GPS; verify location check shows timestamp, plausible coordinates and estimated accuracy.
- [ ] Load the optional native map only after reading its disclosure; verify pin and attribution; try it offline and confirm fallback.
- [ ] Use Send test alert; verify the test-only text, selected recipient, map link, timestamp and landmark; retry GPS without losing recipient or landmark. Tap Open SMS composer, verify the recipient and message, then manually press Send to a consenting test contact. Confirm receipt with the contact outside the app. Test the equivalent WhatsApp flow if available.
- [ ] Preview a live SOS without actually sending an emergency message. Confirm custom SOS text is shown and cancel the composer.
- [ ] Confirm external apps require user action to send/call and that no delivery status is falsely claimed.
- [ ] Put the app in background during countdown and verify it cancels.
- [ ] Clear history; verify restart.
- [ ] Confirm dark appearance, keyboard/form behavior and screen readability on a real device.

## Build an Android APK

Once you've completed physical-device testing, keep the same package identifier and EAS project ID if updating an existing installation. An Expo account and an online EAS build are required:

```sh
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile preview
```

Download the resulting APK and install/test it on Android. The supplied ZIP is **source code**, not an APK. Rebuild and install a new APK; an older build will not contain these changes.

## Portfolio walkthrough

Explain the state-driven screens and typed contact data, why encrypted native storage is separate from generic history, the GPS permission and timeout flow, the prepare/review/send separation, and how automated tests validate pure URL and input functions. Mention the app's limitations and describe your own changes and actual physical-device tests. This source was upgraded with AI assistance. Represent your contribution accurately; understand and test the code yourself before certifying authorship or submitting it.

Reference: [Expo Location](https://docs.expo.dev/versions/v58.0.0/sdk/location/), [Expo SecureStore](https://docs.expo.dev/versions/v58.0.0/sdk/securestore/), [Expo SMS](https://docs.expo.dev/versions/v58.0.0/sdk/sms/), [OpenStreetMap](https://www.openstreetmap.org/copyright).

## Rendered screen previews

These are actual mobile-sized browser previews of the **previous 2.0 build** in practice mode. They are retained as visual references only, not evidence of the updated UI or native functionality. Replace them with screenshots taken on your Android phone after testing this update.

| Onboarding | Home | Dark appearance |
| --- | --- | --- |
| ![Onboarding](preview/onboarding-web.png) | ![Home](preview/home-web.png) | ![Dark](preview/dark-web.png) |

Additional screens: [Contacts](preview/contacts-web.png), [Location practice](preview/location-practice-web.png), [Countdown](preview/countdown-web.png), [Practice alert](preview/practice-web.png), [Activity](preview/activity-web.png), [Settings](preview/settings-web.png).

See [VERIFICATION.md](VERIFICATION.md) for checks passed and phone checks still required.
