# Compare web sign-in and settings screens

The fixtures use React 19.2.6 and Vite 5.4.21 with the same shell, mock sign-in failure, loading period and test inputs. Two comparisons answer different questions.

- **Styling engine in React.** Both Settings builds use the same React shell, native HTML appearance picker and switch. `app-studio` provides the layout primitives and theme in one build. Tailwind CSS 4.3.5 provides the layout and theme utilities in the other, with Preflight omitted so the native controls keep the same browser defaults. Tailwind compiles its CSS at build time and can also be used outside React. This fixture measures the choice inside a React app.
- **Composed components.** Settings imports Card, Select and Switch from `@app-studio/components` 0.12.3 by subpath. Sign-in imports Card, TextField, Button and Alert. Both use the lightweight theme provider and named layout primitives from `app-studio` 0.10.0. The Tailwind fixtures use the corresponding shadcn/ui New York v4 controls at a pinned upstream revision, with `@source` restricted to each screen and its controls. Tamagui uses 3.3.3 and the default V6 config.

The build rejects the App Studio Components root bundle, full presets, demos and unrelated form or routing integrations in the composed screens. It also rejects App Studio Components in the styling-only build. `dist/comparison-results.json` records the measured sizes and the App Studio module paths Vite retained in each initial bundle.

From the repository root, prepare the comparison against the published pilot in a scratch directory:

```sh
comparison_dir="$(mktemp -d)"
cp registry/comparison/* "$comparison_dir/"
cd "$comparison_dir"
mkdir shadcn
sha=0e5b2e621a9ee4cf6a604bbe6c5c0d5b70561eb4
for component in button input card alert select switch; do
  curl --fail --silent --show-error --location \
    "https://raw.githubusercontent.com/shadcn-ui/ui/$sha/apps/v4/registry/new-york-v4/ui/$component.tsx" \
    --output "shadcn/$component.tsx"
done
npm ci --ignore-scripts --no-audit --legacy-peer-deps
npm run build
python3 -m http.server 43283 --bind 127.0.0.1 --directory dist
```

The default build tests the published versions pinned in `package.json`. The compiler experiment below uses the ready-made source blocks in both builds so it can isolate extraction from screen composition.

In another terminal, from the scratch directory:

```sh
npx --package @playwright/cli playwright-cli --session app-studio-benchmark \
  open http://127.0.0.1:43283/app-studio/ --browser chrome
npx --package @playwright/cli playwright-cli --session app-studio-benchmark \
  run-code "$(cat verify.js)"
npx --package @playwright/cli playwright-cli --session app-studio-benchmark \
  run-code "$(cat verify-settings.js)"
npx --package @playwright/cli playwright-cli --session app-studio-benchmark \
  run-code "$(cat measure.js)"
npx --package @playwright/cli playwright-cli --session app-studio-benchmark close
```

Initial JavaScript includes the entry and its static imports, including React. The npm package count covers direct and transitive packages that contribute code to those JavaScript chunks. CSS counts all emitted CSS assets. The zero emitted CSS cases generate styles at runtime. The browser measurement records medians from seven fresh Chromium contexts per route, rotating the run order. It reports first contentful paint, uncompressed JS/CSS delivered by the local HTTP server, CSS rules generated in style tags, and JavaScript heap size after a forced garbage collection. These measurements do not cover native runtime or long-term memory growth. The checked-in fixture pins direct and transitive dependencies and upstream component source.

The settings verification records notification toggle and theme switch latency from the keyboard or pointer event to the first animation frame with the new state. It reports the median of seven trials after one warm-up and checks that theme changes preserve notification state.

## Check the files Chrome downloads

Serve the same production build using the gzip test server:

```sh
node serve-downloads.mjs 43284
```

Open `http://127.0.0.1:43284/settings-app-studio-engine/` in the Playwright CLI session. Run `measure-downloads.js` using `run-code --filename`. It opens a fresh Chrome context per route and verifies a positive `transferSize` with `Cache-Control: no-store` on each response. It compares the gzip body size from Resource Timing with `Content-Length` and reports HTML, JavaScript and CSS files separately. It also records the rules generated in inline stylesheets after startup. The JS + CSS figures sum only the response body sizes for those resource types. [Recorded network results](network-results.json)

In the styling-only builds, Vite separates the React runtime and the App Studio styling engine with its styling dependencies into their own files. The build checks the contents of both chunks. The runtime files contain React, React DOM and Scheduler on both sides. Their gzip byte counts can differ slightly because Vite places shared bundler helpers differently. The published App Studio engine and its dependencies take 30,314 bytes gzip here. Tailwind’s CSS takes 607 bytes gzip for the classes in this fixture.

## Qualify the comparison screens for accessibility

Serve the six built screens from the same scratch directory. Copy axe-core into the site and open the comparison suite in the browser session.

```sh
cp node_modules/axe-core/axe.min.js dist/axe.min.js
npx --package @playwright/cli playwright-cli --session app-studio-benchmark \
  open 'http://127.0.0.1:43283/app-studio/?suite=comparison' --browser chrome
npx --package @playwright/cli playwright-cli --session app-studio-benchmark \
  run-code "$(cat verify-accessibility.js)"
```

The suite checks the same Sign-in and Settings journeys in all three stacks, in light and dark mode and with forced colors. It verifies visible keyboard focus, sign-in validation and pending state, menu dismissal and focus return, and theme selection by arrow keys while keeping Notifications enabled. Axe-core checks the rendered pages, validation errors, rejected submission and open appearance menu after transitions finish.

Run `verify-engine.js` in the same browser session to check the native HTML controls. It exercises keyboard focus, theme changes and preserved switch state, runs axe, and compares the computed panel colors and dimensions at 390 px and 1024 px.

## Measure the engine compiler on copied components

Use the same scratch project with `app-studio` 0.10.0 or newer and a registry serving source version 0.12.1 or newer. In the scratch project, run the CLI to install `sign-in` and `settings-panel` for the web. The compiler build locates both blocks and their copied theme through the CLI’s `.app-studio/registry-lock.json`.

```sh
npx @app-studio/cli@0.1.1 add sign-in --registry "$registry_url" --platform web
npx @app-studio/cli@0.1.1 add settings-panel --registry "$registry_url" --platform web
npm run build -- --compiler
python3 -m http.server 43283 --bind 127.0.0.1 --directory dist
```

Open `/source-off/` in the Playwright session on that server. The same verification and measurement scripts then select the copied-component routes. Also run `verify-layout.js` to compare the computed styles and geometry of both screens at 390 px and 1024 px in both themes. The build keeps both component inputs identical and enables `app-studio/vite` for the `source-on` and `settings-source-on` routes.

Add `--ssr` to the compiler build command to measure both server builds. The SSR comparison verifies that the rendered HTML matches after normalizing class order. It alternates the two renders for each screen and theme and reports median render time and runtime CSS bytes after warm-up.

### Measure compiler transformation time

In the same scratch project with the pilot source installed, give the benchmark two compiler files inside their respective engine package directories. It reads the same JSX corpus once, checks for identical JavaScript and CSS from both compilers, then alternates the two transformations. Disk reads, the rest of the Vite build, and browser rendering are outside the reported timing.

```sh
node measure-compiler.mjs \
  "$baseline_engine/compiler/vite.mjs" \
  "$candidate_engine/compiler/vite.mjs"
```

Use the same Node.js version and fixture sources for both compilers. The output includes the per-round samples and medians. [Recorded 0.12.3 pilot results](compiler-transform-results.json)

## Measure the engine's initial render work

With each engine archive installed in turn, run `npm run build -- --mounts` and serve `dist`. Open `/mounts/` in a fresh Chrome page. This fixture mounts 100 elements with no entry animation and has no stylesheet extraction or scheduled application updates. Once `Item 100` is visible, allow three animation frames before reading `window.observation.hostRenders` in the browser console. Each render of an Element's host increments the count. Run the same build and page-load procedure for both engine versions.

## Check keyboard accessibility

Install the candidate component and engine archives in the scratch project. Install the sign-in and settings blocks and their theme as above, then add the remaining gallery items.

```sh
for item in avatar button checkbox modal tabs; do
  npx @app-studio/cli@0.1.1 add "$item" --registry "$registry_url" --platform web
done
npm run build -- --app-studio-only
npm run build -- --compiler
npm run build -- --gallery
npm run build -- --source-gallery
cp node_modules/axe-core/axe.min.js dist/axe.min.js
npx --package @playwright/cli playwright-cli --session app-studio-benchmark \
  run-code "$(cat verify-accessibility.js)"
```

Run the last command from a browser session open on `/source-on/` with `dist` served as above. The script checks tab order, focus indicators, validation messages, the notification switch, checkbox, tabs, avatar recovery and the modal's focus trap and return. It runs axe-core in light and dark for both distribution modes. It also checks keyboard focus with Chrome's forced-colors emulation.
