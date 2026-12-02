# Pilot benchmarks and release checks

Run `npm run build` followed by `npm run bench:package`. The benchmark uses esbuild to minify a consumer entry, with React, React DOM and the Lucide dynamic icon catalogue externalized. App Studio’s engine is included. Sizes are JavaScript in gzip bytes. The build also fails if an entry reaches Formik, routing, Zustand, the preset collection or the demo page.

| Fixture       | Starting reference | Targeted import | CI budget |
| ------------- | -----------------: | --------------: | --------: |
| Button        |            127,161 |          29,459 |    30,000 |
| SignIn        |                  — |          35,417 |    35,500 |
| SettingsPanel |                  — |          34,207 |    34,500 |

The Button reference was measured from the library build at `70824c5` with app-studio 0.9.5, by importing Button from the old root ESM file. The targeted figures use the same esbuild options and include the 0.12.1 candidate’s style precedence and accessibility changes. React and icons loaded by the full catalogue are externalized. The optional Vite styles prototype has its own measurement below.

For package verification, build the web and native outputs and the registry, then run `npm run check:package`. It installs tarballs into a throwaway consumer, checks Vite, Node SSR, CommonJS, TypeScript and React Native export conditions, and compiles the installed source alongside npm imports. Use `npm run check:package -- --metro` for the additional iOS and Android Metro release-mode bundles when the React Native CLI toolchain is available.

## Web performance by layer

The [comparison project](comparison/README.md) uses the public `app-studio` 0.10.0 engine and `@app-studio/components` 0.12.3. The totals count JavaScript and CSS response bodies in gzip, including React. Chrome confirmed the App Studio and Tailwind figures in fresh browser contexts against a test server that compresses every HTML, JS and CSS file. The [network file list](comparison/network-results.json) reports each request and its body size, with the HTML response listed separately. The Tamagui figures use the matching production build assets.

### Styling engine with native HTML controls

Both Settings builds use the same React 19 screen, browser appearance picker and notification switch. App Studio supplies layout and light/dark theme tokens through `app-studio`. Tailwind CSS supplies compiled utilities for the same layout and colors, with Preflight omitted to preserve the native form control defaults. This comparison measures a styling choice in an existing React app.

| React styling stack | React, React DOM and Scheduler | App and bundler helpers | Styling engine JS | CSS | JS + CSS |
| --- | ---: | ---: | ---: | ---: | ---: |
| React + App Studio | 60,138 B | 1,338 B | 30,314 B | 0 B | 91,790 B |
| React + Tailwind CSS | 60,081 B | 1,043 B | 0 B | 607 B | 61,731 B |

Chrome matched the panels’ colors, border, padding and width at 390 and 1024 px. Both screens passed the same keyboard and theme-state checks and the axe scan.

Each row reports gzip response bodies. Vite puts React, React DOM and Scheduler in a separate chunk in both builds. App Studio’s chunk includes the style resolver, theme and palette logic, and styling dependencies. Its first render generated 15 rules in inline stylesheets. Tailwind delivers one stylesheet, 1,153 bytes when decoded, containing the theme and utilities retained for this screen. The network log includes every file and verifies that each response came from an uncached transfer.

### Screens composed from selected components

App Studio Settings imports Card, Select and Switch. Sign-in imports Card, TextField, Button and Alert. Both import engine primitives from `app-studio` and the lightweight `@app-studio/components/theme` provider. The build checks the module graph for the full component entry, presets, demos and unrelated integrations. Tailwind CSS scans the code for each screen and only the shadcn/ui components that screen uses.

| Screen and stack | Initial JS gzip | Emitted CSS gzip | Total gzip | npm packages in initial JS |
| --- | ---: | ---: | ---: | ---: |
| Sign-in · App Studio + Components | 103,055 B | 0 B | 103,055 B | 9 |
| Sign-in · Tailwind CSS + shadcn/ui | 73,660 B | 4,175 B | 77,835 B | 9 |
| Sign-in · Tamagui | 120,510 B | 0 B | 120,510 B | 32 |
| Settings · App Studio + Components | 101,523 B | 0 B | 101,523 B | 9 |
| Settings · Tailwind CSS + shadcn/ui | 103,817 B | 4,252 B | 108,069 B | 41 |
| Settings · Tamagui | 146,635 B | 0 B | 146,635 B | 50 |

App Studio + Components ships 6,546 fewer bytes on this Settings fixture than Tailwind CSS + shadcn/ui. Tailwind CSS + shadcn/ui ships 25,220 fewer bytes on Sign-in. The [machine-readable results](comparison/results.json) list the App Studio modules Vite retained. The tables describe these fixtures. [Reproduce the comparison and accessibility checks](comparison/README.md)

| Screen and stack | Median first contentful paint | JS heap after GC |
| --- | ---: | ---: |
| Styling only · App Studio engine | 88 ms | 3,010 KiB |
| Styling only · Tailwind CSS | 64 ms | 2,399 KiB |
| Sign-in · App Studio + Components | 132 ms | 3,465 KiB |
| Sign-in · Tailwind CSS + shadcn/ui | 68 ms | 2,929 KiB |
| Sign-in · Tamagui | 104 ms | 6,281 KiB |
| Settings · App Studio + Components | 76 ms | 3,541 KiB |
| Settings · Tailwind CSS + shadcn/ui | 64 ms | 3,519 KiB |
| Settings · Tamagui | 136 ms | 6,927 KiB |

Browser metrics are medians from seven fresh Chrome contexts on the same Mac, with rotating run order. The notification toggle and theme change also passed on the three composed Settings screens. Their medians were 7.4 and 12.7 ms for App Studio + Components, 9.7 and 14.2 ms for Tailwind CSS + shadcn/ui, and 9.7 and 14.9 ms for Tamagui. These timings include frame scheduling and describe this localhost run.

The 100-element fixture generates four rules. An earlier Chrome fixture measured median first contentful paint of 44 ms with and without extraction. With the current engine, `npm run bench:styles` measures 0.713 ms for runtime styles, 0.451 ms with the generated stylesheet and runtime style lookup, and 0.430 ms when the compiler skips runtime style lookup. Each median uses 90 runs after 30 warm-ups, with the order rotated. All three render identical HTML. The stylesheet covers the same rules and weighs 105 B gzip.

The compiler now extracts literal `flexWrap`, `alignSelf` and `position` values, including string literals written as JSX expressions. On the checked-in design-system examples, the number of compiled elements increased from 1 to 7 for Button, 3 to 6 for Card, 7 to 13 for Avatar, and 3 to 4 for Modal. Run `npm run bench:styles -- --wrapping` to time the `Horizontal` layout used in these examples. In Node SSR, the median for 100 wrapping rows went from 0.858 ms to 0.555 ms with extraction, with identical HTML and a 128 B gzip stylesheet. These timings use 90 runs after 30 warm-ups per mode. They measure layout rendering in isolation.

### Compiler on the copied pilot blocks

The same 0.12.1 registry sources and 0.10.0 engine were built with the optional `app-studio/vite` plugin off and on. Chrome matched the computed styles and geometry of both screens at 390 px and 1024 px in light and dark mode. The sign-in and settings interaction checks also passed in both builds.

| Screen   | Initial JS + CSS gzip, off → on | Runtime CSS rules, off → on | Median first contentful paint, off → on |
| -------- | ------------------------------: | --------------------------: | --------------------------------------: |
| Sign-in  |             102,865 → 102,999 B |                   109 → 109 |                              64 → 68 ms |
| Settings |             101,491 → 101,660 B |                   123 → 123 |                              64 → 68 ms |

The compiler extracted styles from two sign-in files and three settings files. Its static wrappers skip runtime style lookup, while other instances still generate overlapping rules. Browser medians use seven fresh contexts per route. Node SSR medians ranged from 0.915 to 1.121 ms with extraction off and from 0.903 to 1.125 ms with it on. Each screen and theme combination used 80 measurements per mode after 30 warm-ups and alternated run order. SSR markup matched after sorting class names, and runtime CSS bytes stayed equal. The extracted builds added 134 B and 169 B gzip, respectively. These two screens showed no repeatable speedup, so the compiler remains opt-in. [Reproduce the comparison](comparison/README.md)

With the theme also copied from the registry, both screens build from eight npm packages in their initial JavaScript. App Studio components and their theme are local source files. The build and SSR checks use the copied theme in both compiler modes.

The updated 0.10.0 engine skips an extra render for elements without an entry animation. In a production Chrome build with extraction disabled, the same 100 elements rendered their React hosts 200 times with the earlier engine and 100 times with the updated engine. Three runtime CSS rules were present in both builds. [Reproduce the initial-render fixture](comparison/README.md#measure-the-engines-initial-render-work)

The updated compiler also extracts the sign-in form's layout, taking its count from two transformed modules to three. It preserves browser validation settings and submit handlers. The copied sign-in build delivers 102,866 B gzip with extraction off and 103,015 B with it on. Settings delivers 101,491 B and 101,659 B, respectively. Chrome counted 109 runtime CSS rules for sign-in and 123 for settings in each mode.

### Compiler transformation time

The local engine candidate asks TypeScript to resolve the imported component only after its JSX call passes the static style checks. Against the published 0.10.0 compiler, the median time to transform the same 37 modules from the copied 0.12.3 pilot and measurement fixtures fell from **90.5 to 34.5 ms** in the first run and **86.9 to 33.9 ms** in the second. Each run measured 60 alternating rounds after 12 warm-ups on Node.js 24.22.2. Both compilers produced identical results for all 37 modules and extracted styles in five. The generated Vite client and SSR files matched byte for byte. This is a build-time transformation measurement. [Raw samples and compiler hashes](comparison/compiler-transform-results.json) · [Reproduction steps](comparison/README.md#measure-compiler-transformation-time)

## Web accessibility checks

On the default dark theme, the sign-in button's text contrast increased from 1.80:1 to 11.65:1 using the colors computed by Chrome. The engine preserves the CSS color function used to highlight selected text. The fields, button, switch and checkbox use solid focus outlines that Chrome retains with forced colors enabled.

The keyboard check covers the two blocks and the gallery from package imports and editable source. The copied blocks run with extraction both off and on. Axe-core reports no violations in the audited light and dark states, including the form's validation error and the open modal. The forced-colors run checks keyboard behavior and outlines directly in Chrome. [Reproduce the accessibility checks](comparison/README.md#check-keyboard-accessibility)

## Expo native bundles

The [native fixture](native-pilot/README.md) exports both workflows through Expo 56 and React Native 0.85.3 with Hermes. This table counts uncompressed Hermes bytecode for both screens and the Expo runtime.

| Build                                      |         iOS |     Android |
| ------------------------------------------ | ----------: | ----------: |
| App Studio pilot before fixed native icons | 4,717,006 B | 4,722,867 B |
| App Studio 0.12.0-rc.1                     | 2,927,156 B | 2,932,974 B |
| App Studio 0.12.0 from npm                 | 2,926,130 B | 2,931,928 B |
| Tamagui 3.3.3                              | 2,993,489 B | 2,998,618 B |

The RC reduces the App Studio bundles by about 38% on both platforms. Metro included the complete Lucide React Native catalogue through the old named icon helpers, including the checkmark used by the select's action sheet. The two pilot blocks now use fixed SVG shapes, and CI checks that their native dependency graphs stay clear of the catalogue. Other components can still use dynamic icons. The Tamagui fixture uses a React Native modal for its appearance picker. The table compares bundle size; native execution and accessibility require separate testing.

The sign-in and settings screens rendered on the iOS 26.5 simulator. On an iPhone 14 Pro running iOS 27.2.1, the original build crashed after the launch command returned success. The fixture now creates the React Native window through UIKit's scene lifecycle. The corrected Release rendered sign-in and opened Settings from a cold-start link on the iOS 27 simulator.

On the physical iPhone 14 Pro, both distribution modes ran through sign-in, settings and the component gallery with VoiceOver. The focused retest of the local `0.12.4-voiceover.0` candidate verified single field-label announcements, automatic validation announcements on repeated empty submissions, and the simulated rejection after entering test data. [Release and accessibility status](RELEASE.md)

The two signed 0.12.3 distributions were also measured on that iPhone with the Instruments App Launch template. The median elapsed time from system interface initialization to the end of initial native frame rendering was **226.3 ms** for npm and **207.3 ms** for copied source. The median time to active foreground was **232.5 ms** and **219.7 ms**, respectively. There were two launches per mode with pairs in opposite order and warm system caches. These samples measure UIKit launch stages. React sign-in readiness and interaction latency require separate measurements. [Samples and bundle hashes](native-pilot/ios-launch-results.json) · [Reproduction steps](native-pilot/README.md#measure-ios-launch)

Instruments Activity Monitor sampled the 0.12.3 pilot at rest. Physical footprint was **22.55 MiB** on sign-in and **23.25 MiB** in Light settings for npm, and **22.63 MiB** and **22.74 MiB** for source. The run yielded one complete npm pair of screens and two source pairs. Instruments could not attach in the second npm run, so these values are baseline observations. [Memory samples](native-pilot/ios-pilot-memory-results.json)

### Controlled settings updates on iPhone

Both 0.12.3 distributions ran in the same signed Release shell on the iPhone 14 Pro. The fixture started in Light and ran eight cycles of Notifications on, Dark, Light and Notifications off. The runs alternated npm, source, source and npm, with the first cycle discarded from each timing series. The table reports medians across fourteen measured updates per action and distribution.

| Settings metric | npm | Copied source |
| --- | ---: | ---: |
| Initial settings layout after imports | 19.9 ms | 26.4 ms |
| Notifications on to React commit | 9.0 ms | 4.5 ms |
| Dark theme to React commit | 10.2 ms | 5.0 ms |
| Light theme to React commit | 10.1 ms | 4.8 ms |
| Notifications off to React commit | 10.4 ms | 4.4 ms |
| Each action to the first JavaScript frame | 16.6–16.7 ms | 16.6–16.7 ms |
| Idle physical footprint before updates | 25.82 MiB | 25.58 MiB |
| Idle physical footprint after updates | 27.52 MiB | 27.50 MiB |

The state-update fixture invokes the controlled callbacks directly. The timings cover React and JavaScript scheduling. Gesture dispatch, picker animations and presentation on the display require a separate run. The memory figures include the benchmark fixture. [Raw samples and bundle hashes](native-pilot/ios-settings-performance-results.json) · [Reproduction steps](native-pilot/README.md#measure-controlled-settings-updates-and-memory)

The iOS 27 simulator also rendered both screens from a Release build that imported the two blocks from editable source installed by CLI 0.1.1. The source build opened Settings directly through the same cold-start link.

The Android Release built with the public engine 0.9.5 failed when the native text renderer received a CSS string for letter spacing. The engine candidate 0.10.0 converts that spacing, preserves input focus across updates, and applies the explicit light or dark mode to native theme tokens. The candidate APK targets SDK 36 and contains ARM64 native libraries.

The signed candidate passed the Android 36 emulator journey with the Gradle-built APK. Empty submission showed the validation message. Email entry retained focus, and submitting synthetic credentials showed the expected rejection. Changing the theme updated the card and field colors as well as the screen background, while the notification switch stayed enabled.

The [Android verifier](native-pilot/README.md#reproduce-the-android-release-check) replayed the journey and three dark/light cycles on the same ARM64 emulator in each distribution mode. The second APK imported both blocks from the files installed by CLI 0.1.1 from the prepared registry.

| Distribution    | Activity startup | Janky frames / rendered frames |   PSS before / after |
| --------------- | ---------------: | -----------------------------: | -------------------: |
| npm imports     |         2,061 ms |                       41 / 138 | 150,556 / 159,635 kB |
| Editable source |           974 ms |                       41 / 124 | 148,475 / 157,211 kB |

These are single-run emulator diagnostics. Startup is Android's reported activity startup time. The frame samples cover the settings interaction window, and both memory snapshots use the Light theme. The runtime comparison still needs repeated runs on the same physical devices.

After changing style precedence, a fresh Hermes bundle from the 0.12.1 candidate ran in the same Android Release fixture on the ARM64 emulator. Validation, input focus, sign-in rejection and three theme cycles passed. The APK was re-signed with the fixture’s test certificate after embedding the new bundle.

The expanded fixture passed the npm and editable-source paths on the Android 36 emulator. It exercised the two blocks, checkbox selection, tab changes, avatar recovery from a failed source, and modal dismissal by its button and Android Back. The iOS 27 simulator rendered all three screens from both distributions. Settings and Components matched pixel for pixel below the status bar. On Sign-in, 0.19% of pixels differed by at most two levels per RGB channel.

After moving the theme into the registry, the complete Android journey passed in a project without the npm component package. On iOS 27, the source-only build matched the earlier npm reference pixel for pixel below the status bar on all three screens.

The iPhone Air simulator on iOS 27.0 passed all three XCUITest cases with npm imports and again with the CLI-installed sources. Both variants used the same Expo 56 Release simulator build with Hermes bundles compiled without the Reanimated or Worklets JavaScript packages. The tests verified the sign-in validation and simulated rejection, the switch's accessible name and state, and individual appearance options with the selected state. They also verified checkbox and tab states, avatar recovery and modal dismissal. The test sends the start of the email address as separate keystrokes because a single synthesized input sometimes omitted a character. [Reproduce the iOS tests](native-pilot/README.md#reproduce-the-ios-simulator-release-check)

The matching Android Release APKs passed sign-in, a Dark → Light settings cycle, and the gallery on the ARM64 API 36 emulator in both modes. The gallery included modal dismissal by the close button and Android Back. Both APKs embed Hermes bundles built without the optional animation packages. The verifier now retries a stalled UI Automator hierarchy read before failing the check. [Reproduce the Android tests](native-pilot/README.md#reproduce-the-android-release-check)

### Paired App Studio and Tamagui run

The two-screen fixtures share Expo 56, React Native 0.85.3, the pilot shell and the mock rejection. Both Android Release APKs use the same ARM64 native build and test signature. Each passed invalid submission, input focus retention, mock rejection, the notification toggle and a Dark → Light cycle on the same API 36 emulator. Android exposed the App Studio appearance picker's accessible name with its current value, for example “Appearance, Light”.

| Fixture                     |  iOS Hermes | Android Hermes | Activity startup | Janky frames / rendered frames | Light PSS before / after |
| --------------------------- | ----------: | -------------: | ---------------: | -----------------------------: | -----------------------: |
| App Studio 0.12.1 candidate | 2,912,607 B |    2,918,629 B |         1,015 ms |                        16 / 52 |     150,194 / 156,336 kB |
| Tamagui 3.3.3               | 2,973,513 B |    2,978,904 B |           344 ms |                        10 / 12 |       82,862 / 88,018 kB |

This was one pair in App Studio → Tamagui order after warming each Activity once. The two apps use different appearance picker animations, and Android reported different frame totals. The runtime figures describe this emulator run. Use the [paired runner](native-pilot/README.md#tamagui-comparison) with repeated trials on the same physical Android device to qualify runtime performance.

### iPhone process memory

The same two-screen Release fixtures ran on one iPhone 14 Pro with iOS 27.2.1. The test cold-launched Sign-in, opened Settings and switched through Dark and back to Light. The table reports median process memory footprint in MiB from two paired runs, with the order reversed in the second pair. App Studio used about three times the memory of Tamagui in this scenario. These samples measure memory at rest after each step. [Reproduction steps](native-pilot/README.md#compare-the-iphone-memory-footprint) · [Raw samples and Hermes bundle hashes](native-pilot/iphone-memory-results.json)

| Fixture                     | Sign-in | Settings in Light | Settings after Dark → Light |
| --------------------------- | ------: | ----------------: | --------------------------: |
| App Studio 0.12.1 candidate |    96.7 |              98.2 |                       103.3 |
| Tamagui 3.3.3               |    29.1 |              29.1 |                        32.3 |

### Optional animation dependencies

The fixture now omits Reanimated and Worklets by default. Expo 56 still builds both blocks, including native input, theme changes and the appearance picker. The package check also builds all ten pilot entries, both blocks and the theme on iOS and Android in both distribution modes while those optional packages are unavailable.

| Two-screen build     |  iOS Hermes | Android Hermes | Sign-in PSS | Settings PSS | PSS after Dark → Light |
| -------------------- | ----------: | -------------: | ----------: | -----------: | ---------------------: |
| With animation peers | 2,932,107 B |    2,937,813 B |   160.6 MiB |    145.8 MiB |              150.4 MiB |
| Without either peer  | 1,955,381 B |    1,960,665 B |    80.9 MiB |     67.2 MiB |               70.7 MiB |

The comparison uses the same pilot inputs, package versions, ARM64 Android 36 emulator and signed Android Release shell. Only the Hermes bundle changes. Each memory figure is the median of two runs with reversed order in the second pair. Snapshots were taken three seconds after Sign-in appeared and two seconds after each Settings step. The smaller dependency graph cuts Hermes bytecode by about one third and reduces PSS after the theme cycle by about 53% on this emulator. The measurements above on the physical iPhone used the build with both animation peers. [Reproduction steps](native-pilot/README.md) · [Raw samples and build hashes](native-pilot/android-animation-memory-results.json)

### iPhone touch-driven settings

On the iPhone 14 Pro, the signed 0.12.3 npm build recorded 72 App Studio render updates during a touch-driven settings run in landscape. The median update took **1.399 ms**, with a **7.653 ms** maximum. Instruments detected four animation hitches of **16.7 to 25.0 ms** in the same interaction window.

The copied-source build completed the same fourteen taps in portrait. A lighter Instruments configuration captured 188 Core Animation commits with a median duration of **0.782 ms**, a 95th percentile of **3.692 ms** and a maximum of **6.293 ms**. Both runs toggled notifications and completed three Dark → Light cycles through the picker. The two captures use different orientations and report different render intervals. [Timing samples and bundle hashes](native-pilot/ios-touch-results.json)

## Remaining release gates

- Run the fixture with TalkBack on a physical Android device. Measure touch and picker animation on Android, and complete matched Android memory runs with the smaller dependency graph.
- Record independent install results from two external registry authors. The local HTTP test installed the official sign-in item and two identically named items from separate test registries without collisions; that exercise does not count as independent adoption.

The [public npm and hosted registry checks](RELEASE.md) passed for the stable pilot. A subsequent archive corrects the registry version metadata embedded in the npm package.
