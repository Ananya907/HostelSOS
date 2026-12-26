# SafeNest — Safety update verification (25 December 2026)

## Verified in the development environment
- 22/22 automated pure-logic and injected-provider tests passed. Tests cover phone numbers, contact and message validation, map links, privacy, mode persistence, test alert text, GPS permission denial, disabled services, fresh location, recent last-known fallback, inaccurate/stale coordinates, cancellation, and bounded landmark notes.
- TypeScript typecheck and Expo lint passed.
- Android production JavaScript bundle export passed.
- Web production JavaScript bundle export passed.

These are software checks, not real phone verification. A headless browser interaction check could not run because the installed Chromium launcher has no browser executable. Prior screenshots in preview/ are retained as reference only. No emulator, physical Android device, carrier, WhatsApp account, signed APK, or live emergency contact was available here. The Windows update script was checked for its explicit source-file allowlist and backup logic but has not been executed on Windows in this environment.

## Required before submission
1. Install on an actual Android handset. Start in Practice, add a consenting test contact, explicitly enable Live mode.
2. Check GPS; grant precise location permission (while using the app) and turn on the phone's location service. Confirm the map link, time and accuracy are reasonable. Test location denied, disabled and skipped; use a landmark if necessary. Test retry.
3. Use the dedicated Send test alert button. Select another contact if desired, enter a landmark, check the fixed test text and recipient. Open SMS and **manually tap Send**. Confirm receipt directly with your consenting contact. Test WhatsApp if available. Confirm no real alert is sent in practice mode or when the countdown is cancelled.
4. Verify add/edit/delete, primary selection, direct dialer, dark mode, history, and restart behavior. Test slow/no-network conditions. Verify the native APK on a second Android device.
5. Record your real phone demo, update screenshots and truthful reflection, and compare every feature to the official Hostel SOS task document. The certificate is issued by Ascent Labs after their review; no approval or certificate is guaranteed.

## Limitations
SafeNest is a student safety companion, not a monitored emergency service. GPS can fail or be inaccurate. A last-known location may be outdated, so the message includes its capture time. SMS requires a functioning SMS app and suitable service; WhatsApp needs the app/service. The app never automatically sends a message, never claims verified delivery, and does not track your movement. SecureStore protects contact and custom message records at rest on native devices, but is not a guarantee of security in all circumstances.
