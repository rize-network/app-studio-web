# Registry QA pilot

The official `settings-panel` registry item exposes the `settings/notifications:best` Scenario v3 for web and Android. The registry builder publishes the exact JSON from this directory. Each host resolves it from the generated item and installs the same candidate's component sources via the registry installer.

## Run the proof

Use Node 24 and a Git checkout with the root dependencies installed. The Android host needs Java 17, the Android SDK and a booted Android emulator. Select it with `QA_ANDROID_SERIAL=emulator-<port>` if several are running. See [Expo pilot setup](../native-pilot/README.md) for the local Android toolchain.

```sh
npm ci --legacy-peer-deps --ignore-scripts
npm --prefix registry/qa ci --legacy-peer-deps --ignore-scripts
npm run build:registry
npm --prefix registry/qa exec -- playwright install chromium
./registry/qa/node_modules/.bin/qa scenario validate
./registry/qa/node_modules/.bin/qa scenario run --id settings/notifications:best --mode live --engine chromium --profile proof
./registry/qa/node_modules/.bin/qa scenario run --id settings/notifications:best --mode live --engine expo-android --profile proof
```

Both engines run the same scenario against actual interfaces. Chromium uses Playwright. Expo builds a Release APK, installs it on the emulator, and uses Android UIAutomator through ADB. Assertions read accessibility state and user-visible controls on both targets.

Set `QA_EVIDENCE_DIR` to an empty directory for an attributable run. Each target produces `run.json`, `scenario-report.json`, `evidence-manifest.json` and checkpoint PNGs under that directory. On GitHub, the two jobs publish their proofs even when a test fails. The summary matches the evidence to the clean checkout of the candidate commit.

A registry entry references QA data. Execution commands come from `qa.bindings.json` owned by the consuming project.
