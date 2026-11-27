# Pilot benchmarks and release checks

Run `npm run build` followed by `npm run bench:package`. The benchmark uses esbuild to minify a consumer entry, with React, React DOM and the Lucide dynamic icon catalogue externalized. App Studio’s engine is included. Sizes are JavaScript in gzip bytes. The build also fails if an entry reaches Formik, routing, Zustand, the preset collection or the demo page.

| Fixture | Starting reference | Targeted import | CI budget |
| --- | ---: | ---: | ---: |
| Button | 127,161 | 28,948 | 30,000 |
| SignIn | — | 34,539 | 35,500 |
| SettingsPanel | — | 33,547 | 34,500 |

The Button reference was measured from the library build at `70824c5` with app-studio 0.9.5, by importing Button from the old root ESM file. The new measurement uses the same esbuild options for the public subpath. The network bytes of React and of icons loaded by the full catalogue are outside these figures. The reduction measures packaging, not the Vite styles prototype.

For package verification, build the web and native outputs and the registry, then run `npm run check:package`. It installs tarballs into a throwaway consumer, checks Vite, Node SSR, CommonJS, TypeScript and React Native export conditions, and compiles the installed source alongside npm imports. Use `npm run check:package -- --metro` for the additional iOS and Android Metro release-mode bundles when the React Native CLI toolchain is available.

## Web sign-in and settings comparison

The [comparison project](comparison/README.md) builds the same screen in each stack, including React and the same validation, wait and rejection. Here the unit is bytes gzip for initial JavaScript and emitted CSS.

| Screen and stack | Initial JS gzip | Emitted CSS gzip | First paint | JS heap |
| --- | ---: | ---: | ---: | ---: |
| Sign-in · App Studio | 101,807 B | 0 B | 88 ms | 3,551 KiB |
| Sign-in · Tailwind/shadcn | 73,660 B | 4,976 B | 84 ms | 2,929 KiB |
| Sign-in · Tamagui | 120,510 B | 0 B | 124 ms | 6,281 KiB |
| Settings · App Studio | 100,542 B | 0 B | 84 ms | 3,549 KiB |
| Settings · Tailwind/shadcn | 103,788 B | 4,976 B | 68 ms | 3,517 KiB |
| Settings · Tamagui | 146,635 B | 0 B | 132 ms | 6,925 KiB |

Stack versions are pinned in the comparison project. Each first contentful paint and heap value is the median of seven fresh Chrome contexts on the same Mac. Heap was collected after a forced GC. These localhost measurements describe the fixtures and are sensitive to machine load. Raw initial JS/CSS bytes were respectively 338,181/0, 235,277/22,196 and 363,219/0 for sign-in, and 331,128/0, 326,243/22,196 and 440,704/0 for settings. The Tailwind fixture uses one shared stylesheet for both screens.

App Studio and Tamagui generate styles at runtime. Using fixed imports for built-in icons reduced emitted lazy icon chunks from 1,668 to zero for the App Studio sign-in screen. Chrome verified validation, keyboard submission, pending state and error announcement for sign-in. For settings, Chrome verified that the notification switch works with the keyboard, appearance changes to dark, and notifications stay enabled.

For the compiler's 100-element fixture, Chrome saw 4 runtime CSS rules with extraction off and 0 with extraction on. The extracted build sent 84,119 B of gzip JS and 95 B of gzip CSS, compared with 84,105 B of gzip JS and no static CSS. Median first paint in this run was 68 ms with extraction off and 52 ms with extraction on. This measures static layout only.

## Expo native bundles

The [native fixture](native-pilot/README.md) exports both workflows through Expo 56 and React Native 0.85.3 with Hermes. This table counts uncompressed Hermes bytecode for both screens and the Expo runtime.

| Build | iOS | Android |
| --- | ---: | ---: |
| App Studio pilot before fixed native icons | 4,717,006 B | 4,722,867 B |
| App Studio 0.12.0-rc.1 | 2,927,156 B | 2,932,974 B |
| Tamagui 3.3.3 | 2,993,489 B | 2,998,618 B |

The RC reduces the App Studio bundles by about 38% on both platforms. Metro included the complete Lucide React Native catalogue through the old named icon helpers, including the checkmark used by the select's action sheet. The two pilot blocks now use fixed SVG shapes, and CI checks that their native dependency graphs stay clear of the catalogue. Other components can still use dynamic icons. The Tamagui fixture uses a React Native modal for its appearance picker. The table compares bundle size; native execution and accessibility require separate testing.

The App Studio Release fixture was built with Xcode and launched on an iPhone 17 Pro Max simulator running iOS 26.5. The sign-in and settings screens rendered. Expo also built the Android bundle, but Android installation and real-device runs have yet to be verified.

## Remaining release gates

- Run the iOS and Android fixtures on physical devices. Verify the interaction checklist with VoiceOver and TalkBack and measure runtime behavior during repeated theme changes.
- Record independent install results from two external registry authors. The local HTTP test installed the official sign-in item and two identically named items from separate test registries without collisions; that exercise does not count as independent adoption.
- Use an authorized npm session to [publish the reviewed candidate](RELEASE.md) and deploy the matching hosted registry.
