# Compare web sign-in and settings screens

The fixtures use React 19.2.6 and Vite 5.4.21 with the same shell, mock sign-in failure, loading period and test inputs. The settings screens expose the same notification toggle and appearance options. The shadcn fixture uses the published New York v4 primitives at a pinned upstream revision, a small theme, and Tailwind 4.3.5. Tamagui uses 3.3.3 and the default V6 config. The App Studio fixture imports the actual packaged SignIn block.

From the repository root, prepare the comparison in a scratch directory:

```sh
npm run build
comparison_dir="$(mktemp -d)"
cp registry/comparison/* "$comparison_dir/"
npm pack --ignore-scripts --pack-destination "$comparison_dir"
cd "$comparison_dir"
mkdir shadcn
sha=0e5b2e621a9ee4cf6a604bbe6c5c0d5b70561eb4
for component in button input card alert select switch; do
  curl --fail --silent --show-error --location \
    "https://raw.githubusercontent.com/shadcn-ui/ui/$sha/apps/v4/registry/new-york-v4/ui/$component.tsx" \
    --output "shadcn/$component.tsx"
done
npm install --ignore-scripts --no-audit --legacy-peer-deps ./app-studio-components-*.tgz
npm run build
python3 -m http.server 43283 --bind 127.0.0.1 --directory dist
```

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

Initial JavaScript includes the entry and its static imports, including React. CSS counts all emitted CSS assets. The zero emitted CSS cases generate styles at runtime. The browser measurement records medians from seven fresh Chromium contexts per route, rotating the run order. It reports first contentful paint, uncompressed JS/CSS delivered by the local HTTP server, CSS rules generated in style tags, and JavaScript heap size after a forced garbage collection. These measurements do not cover native runtime or long-term memory growth. The checked-in fixture pins direct dependencies and upstream component source. Preserve the scratch package lock for identical transitive dependency resolution.
