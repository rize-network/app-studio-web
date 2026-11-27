# Expo pilot QA

The fixture runs the sign-in form and settings panel with the package as a consumer. It uses Expo 56, React Native 0.85.3 and Hermes, with no backend or private data.

Build the package first with `npm run build` and `npm run build:native`. Copy this folder into a scratch directory, pack the component package there with `npm pack --ignore-scripts --pack-destination <scratch>`, then from the scratch directory run:

```sh
npm install --ignore-scripts --legacy-peer-deps ./app-studio-components-*.tgz
npx expo export --platform all
npx expo prebuild --platform ios
npx expo run:ios --configuration Release
```

The RNSVG resource target declares iOS 12.4. If the installed Xcode SDK rejects that minimum, build the generated workspace with `xcodebuild … IPHONEOS_DEPLOYMENT_TARGET=16.4` to use the fixture's Expo deployment target uniformly.

For Android, use `expo run:android --variant release` on an installed SDK or device build environment.

Check the following on each target. Record the OS, device, archive version and whether VoiceOver or TalkBack was enabled.

1. Open the sign-in screen. The screen reader should announce the email and password labels, followed by the sign-in action in reading order.
2. Submit with empty fields. Confirm the error appears and its announcement is clear. Enter a synthetic email and password, submit again and verify the disabled state followed by the simulated rejection.
3. Switch to settings. Toggle notifications, open the appearance picker and select Dark. Confirm that notifications stay enabled and the controls remain readable.
4. Return to Light. Check focus when the appearance picker opens and closes, and confirm that hardware back or dismiss behaves normally.

For a settings-first smoke test, export with `EXPO_PUBLIC_PILOT_START=settings`. Once the fixture is running, `app-studio-pilot://settings` and `app-studio-pilot://sign-in` open the corresponding screens. The simulator may ask for confirmation the first time it opens the scheme.

Exported Hermes bundles check package resolution and native compilation. Launch, touch input and assistive technology are separate checks.

## Tamagui comparison

In a second scratch copy of this fixture, use `App.tamagui.tsx` as `App.tsx`, install `tamagui@3.3.3`, `@tamagui/config@3.3.3`, and `react-dom@19.2.3`, then run the same Expo exports. The shell, mock rejection and settings are shared. Compare the size of the Hermes files in `dist/_expo/static/js` by platform. These results measure the fixture bundles, including the shared Expo runtime. The Tamagui appearance picker uses a React Native modal to keep the comparison usable on touch devices.
