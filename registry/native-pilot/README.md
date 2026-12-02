# Expo pilot QA

The fixture runs the sign-in form and settings panel with the package as a consumer. It uses Expo 56, React Native 0.85.3 and Hermes, with no backend or private data.

To test all ten pilot components, copy `App.components.tsx` over `App.tsx` in your scratch project before building. The third screen adds Checkbox, Tabs, Avatar and Modal. It can also be opened with `app-studio-pilot://components`. The original two-screen entry remains the one used by the bundle benchmark.

Copy this folder to a scratch directory. For the public pilot, use components 0.12.3 with engine 0.10.0:

```sh
npm install --ignore-scripts --legacy-peer-deps @app-studio/components@0.12.3
npx expo export --platform all
npx expo prebuild --platform ios
npx expo run:ios --configuration Release
```

Before publication, pass both the engine and component archives to `npm install`. Engine 0.10.0 converts CSS letter spacing to the numeric value expected by the Android text renderer.

The fixture keeps Reanimated and Worklets optional. The two pilot blocks use React Native's built-in controls and system modal. To measure the cost of adding the animation packages, export both platforms from this fixture, then install the pinned animation packages and export again:

```sh
npx expo export --platform all --output-dir dist-minimal
npm install --legacy-peer-deps react-native-reanimated@4.3.1 react-native-worklets@0.8.3
npx expo export --platform all --output-dir dist-with-animation
```

For a paired runtime check, use the same native shell with the exported Hermes bundles and alternate their order on the same device. Report the app's memory footprint on iOS and proportional set size on Android. Take idle snapshots at Sign-in, in light Settings and after a Dark → Light cycle.

The RNSVG resource target declares iOS 12.4. If the installed Xcode SDK rejects that minimum, build the generated workspace with `xcodebuild … IPHONEOS_DEPLOYMENT_TARGET=16.4` to use the fixture's Expo deployment target uniformly.

The fixture's Expo config plugin installs the scene manifest and starts React Native inside a `UIWindowScene`. Copy the plugin along with the other fixture files when generating the native project. [UIKit scene lifecycle requirements](https://developer.apple.com/documentation/UIKit/transitioning-to-the-uikit-scene-based-life-cycle)

With an Android SDK and an authorized device, build and install the ARM64 Release APK:

```sh
npx expo prebuild --platform android --no-install
(cd android && ./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a)
adb install android/app/build/outputs/apk/release/app-release.apk
```

The generated Expo project signs this APK with the Android test certificate.

### Reproduce the Android Release check

Run the verifier with the APK installed on an unlocked portrait device or emulator. Use the serial shown by `adb devices`.

```sh
python3 -m venv .pilot-venv
.pilot-venv/bin/python -m pip install Pillow
.pilot-venv/bin/python verify-android.py <serial> qa-output --theme-cycles 3
```

The verifier cold-starts the pilot, types synthetic credentials, exercises the notification switch and returns the theme to Light after each cycle. It saves screenshots, the startup report, Android frame statistics for the interaction window and memory snapshots taken in Light before and after the cycles. Keep those measurements with the device model, OS and tested archive. Repeat the same workload on the same physical device for a comparison.

Pass `--components` with the three-screen build. The verifier checks native checkbox state, tab selection and content, avatar image recovery, and dialog dismissal through the close button and Android Back. The avatar uses an embedded image, so this check can run offline.

To repeat the test with editable source, use CLI 0.1.1 or later to install both blocks from the registry you are qualifying.

```sh
npx @app-studio/cli@0.1.1 add sign-in --registry "$registry_url" --platform android
npx @app-studio/cli@0.1.1 add settings-panel --registry "$registry_url" --platform android
npx @app-studio/cli@0.1.1 add theme --registry "$registry_url" --platform android
```

Replace the two block imports and the theme provider import in `App.tsx` with the relative entry paths printed by the CLI. Use a scratch project with the engine and the listed dependencies. Rebuild the APK and run the verifier with a separate output directory.

For the three-screen entry, also install `avatar`, `checkbox`, `modal` and `tabs` from the same registry and replace their four imports in `App.tsx`. Use `--platform ios` for the iOS build.

### Reproduce the iOS simulator release check

Build the three-screen Expo pilot in Release mode for the simulator. Install the resulting app on a dedicated booted iOS simulator. The test runner looks for the pilot by its bundle identifier, so it can test the same app built from npm imports or copied source.

```sh
xcrun simctl install "$ios_simulator" /path/to/AppStudioPilotQA.app
cp -R ios-tests "$scratch_dir/ios-tests"
(
  cd "$scratch_dir/ios-tests"
  xcodegen generate
  xcodebuild test -scheme AppStudioPilotAcceptance -configuration Release \
    -destination "platform=iOS Simulator,id=$ios_simulator" \
    -derivedDataPath ./DerivedData -parallel-testing-enabled NO \
    -resultBundlePath ./Pilot.xcresult
)
```

The tests exercise invalid and valid form submission, the native switch's accessible name and state, appearance changes, checkbox states, tab selection, avatar recovery and dialog dismissal. They sample the rendered colors for the theme and avatar and attach screenshots to the result bundle. Complete the VoiceOver checklist separately on a physical iPhone. [Apple Xcode test results guide](https://developer.apple.com/documentation/xcode/running-tests-and-interpreting-results)

### Screen-reader and physical-device checks

Check the following on each target. Record the OS, device, archive version and whether VoiceOver or TalkBack was enabled.

1. Open the sign-in screen. The screen reader should announce each field label once and identify the password as a secure field, followed by the sign-in action in reading order.
2. Submit with empty fields twice. The error should announce itself each time while focus stays on the submit button. Enter a synthetic email and password, submit again and verify the disabled state followed by the simulated rejection.
3. Switch to settings. Toggle notifications, open the appearance picker and select Dark. Confirm that notifications stay enabled and the controls remain readable.
4. Return to Light. Check focus when the appearance picker opens and closes, and confirm that hardware back or dismiss behaves normally.
5. Open Components. Confirm that the screen reader announces the checked, unchecked, mixed and disabled checkbox states. Change Product updates and confirm its announced state changes. Select Activity and verify its selected state and content.
6. Confirm the fallback initials display, then load the replacement avatar. Open Review Settings and check that the modal’s title, body and close button are reachable. Confirm that tapping the body keeps it open. Close it through its button, then test the platform’s dismiss gesture or Back action and verify where focus returns.

For a settings-first smoke test, export with `EXPO_PUBLIC_PILOT_START=settings`. Once the fixture is running, `app-studio-pilot://settings` and `app-studio-pilot://sign-in` open the corresponding screens. The simulator may ask for confirmation the first time it opens the scheme.

For the physical-device performance pass, run the Android verifier on the phone, then repeat the same theme sequence on the iPhone with Instruments attached to the signed pilot. Use **Animation Hitches** for frame behavior and **Allocations** for memory. Start on Light, enable Notifications, and return to Light after each Dark selection. Use the same number of cycles and the same handset when repeating a comparison.

### Measure iOS launch

Use the same physical iPhone and signed Release shell for both distributions. Do a calibration run, then capture npm, source, source and npm in that order. Reinstall the selected build before each trace and start with the pilot process stopped. Keep system caches warm across the sequence.

```sh
xcrun devicectl device install app --device "$iphone" "$app"
xcrun xctrace record --template 'App Launch' --device "$iphone" \
  --time-limit 5s --output "$trace" --launch -- dev.appstudio.pilotqa
xcrun xctrace export --input "$trace" \
  --xpath '/trace-toc/run[@number="1"]/data/table[@schema="life-cycle-period"]'
```

Use the `start-time` of `Initializing - System Interface Initialization` as the origin. Subtract that origin from the end of `Launching - Initial Frame Rendering` and from the start of `Foreground - Active`. Save raw durations and Hermes bundle hashes with the median per build. [Recorded launch samples](ios-launch-results.json)

For idle memory, launch each screen separately. Use the regular launch for sign-in and the `app-studio-pilot://settings` payload for Light settings. Wait at least three seconds, attach the **Activity Monitor** template to the pilot’s process ID, and record for five seconds. Export the `activity-monitor-process-live` table. Filter to the pilot, discard the first second of samples, and compute the median physical footprint and resident memory per screen and run. [Recorded idle memory samples](ios-pilot-memory-results.json)

### Measure controlled settings updates and memory

Build the signed iOS Release pilot from `App.performance.tsx` in place of `App.tsx`. For copied source, install `settings-panel`, `sign-in` and `theme` for iOS with the CLI and replace the three package imports with their installed entries. Set `EXPO_PUBLIC_PILOT_DISTRIBUTION` to `npm` or `source` at bundle time. Use the same handset and native shell, and run npm, source, source and npm in order.

```sh
xcrun devicectl device install app --device "$iphone" "$app"
xcrun xctrace record --template 'Activity Monitor' --device "$iphone" \
  --time-limit 25s --output "$trace" --launch -- dev.appstudio.pilotqa
xcrun devicectl device copy from --device "$iphone" \
  --domain-type appDataContainer --domain-identifier dev.appstudio.pilotqa \
  --source Documents/pilot-state-performance.json --destination "$report"
xcrun xctrace export --input "$trace" \
  --xpath '/trace-toc/run[@number="1"]/data/table[@schema="activity-monitor-process-live"]'
```

The fixture starts in Light and runs eight cycles of notifications on, Dark, Light and notifications off. The first cycle is a warm-up. The report measures initial settings layout after imports, then callback-to-React-commit and callback-to-first-JavaScript-frame durations. The fixture calls the controlled settings callbacks directly. Picker presentation, touch dispatch and final display presentation are outside these timings. Use the recorded epoch timestamps and the trace’s start date to sample the pilot’s memory before and after the update sequence. [Recorded samples](ios-settings-performance-results.json) · [React Native layout timing](https://reactnative.dev/docs/view#onlayout) · [Apple Animation Hitches](https://developer.apple.com/documentation/xcode/understanding-hitches-in-your-app)

Exported Hermes bundles check package resolution and native compilation. Launch, touch input and assistive technology are separate checks.

## Tamagui comparison

In a second scratch copy of this fixture, use `App.tamagui.tsx` as `App.tsx`, install `tamagui@3.3.3`, `@tamagui/config@3.3.3`, and `react-dom@19.2.3`, then run the same Expo exports. The shell, mock rejection and settings are shared. Compare the size of the Hermes files in `dist/_expo/static/js` by platform. These results measure the fixture bundles, including the shared Expo runtime. The Tamagui appearance picker uses a React Native modal to keep the comparison usable on touch devices.

Build the two-screen ARM64 Release APK for each fixture with the same Expo project, Android SDK, test certificate and application ID (`dev.appstudio.pilotqa`). Run the comparison on an unlocked portrait device:

```sh
.pilot-venv/bin/python benchmark-android.py <serial> paired-android-output \
  --app-studio /path/to/app-studio.apk \
  --tamagui /path/to/tamagui.apk \
  --restore-apk /path/to/pilot-components.apk
```

The runner installs each APK over the shared pilot app and warms up its Activity once. It alternates fixture order, runs four pairs with three theme cycles per trial, and saves each journey's raw evidence and the medians in `benchmark.json`. The report records the device, emulator flag, and APK sizes and hashes. `--restore-apk` reinstalls the selected pilot build after the run. Use a physical device for release performance results.

### Compare the iPhone memory footprint

Use the signed two-screen builds on the same iPhone with the same native project. Install App Studio and Tamagui in alternating order. For each build, cold-launch Sign-in, wait three seconds, and record the process memory. Open Settings in Light, wait two seconds, and record a second sample. Select Dark, return to Light, wait two seconds, and record the last sample.

Use the PID of the pilot app to limit the snapshot to that process. Record the exact Hermes bundle hashes, OS and device with the results. The paired samples report the process's memory footprint and resident size. Measure rendering and interaction timing separately. [PyMobileDevice3 process monitoring](https://doronz88.github.io/pymobiledevice3/latest/reference/cli/developer/)

```sh
pymobiledevice3 developer dvt sysmon process single \
  --udid "$ios_device" --userspace --filter "pid=$pilot_pid" \
  --key pid --key physFootprint --key memResidentSize --output pilot-memory.jsonl
```
