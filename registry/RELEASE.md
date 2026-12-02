# Pilot releases

The November 28, 2026 check verified the npm integrity and latest tags for [@app-studio/components 0.12.3](https://registry.npmjs.org/@app-studio%2fcomponents/0.12.3), [@app-studio/cli 0.1.1](https://registry.npmjs.org/@app-studio%2fcli/0.1.1) and [app-studio 0.10.0](https://registry.npmjs.org/app-studio/0.10.0). The [official registry](https://app-studio-6167b.web.app/registry/registry.json) matched all thirteen 0.12.3 manifests in the release kit. The hosted source requires engine 0.10.0 or later on iOS and Android. In a web project with `app-studio` installed, verify both the source install and version tracking:

```sh
npx @app-studio/cli@0.1.1 add button --platform web --dry-run
npx @app-studio/cli@0.1.1 add button --platform web
npx @app-studio/cli@0.1.1 diff button --platform web
```

The 0.12.0 npm archive embeds registry manifests labeled 0.11.13. The 0.12.2 archive embeds manifests labeled 0.12.1. The release preparation command now verifies the packaged and staged manifests against the component archive’s version before returning a kit.

All twelve hosted 0.12.0 items passed `add --platform universal` and `diff --platform universal` in a fresh project using the published CLI.

## Prepare a release

Install the repository with Node.js 24 and the npm lockfile. GitHub Actions and GitLab use the same verification command. The development engine is pinned to the public `app-studio@0.10.0` package.

```sh
HUSKY=0 npm ci --legacy-peer-deps
npm run check:pilot-ci
```

This runs the web and native type checks, builds the package and registry, enforces bundle budgets, runs the component and registry suites, and tests the packaged and copied-source distributions in Vite, SSR and Metro. Use `npm run prepare:app-studio` when deliberately testing against a sibling checkout of the engine.

To assemble a release kit from the repository root:

```sh
npm run build
npm run build:native
npm run test:registry
npm run bench:package
APP_STUDIO_ENGINE_ARCHIVE=/path/to/app-studio-0.10.0.tgz \
  npm run prepare:pilot-release -- 0.12.3
```

The last command puts the packed engine, components, CLI, checksums and static registry in one directory. It verifies the archive checksums, checks every expected item and npm entry point, and matches each platform’s engine requirement against the engine archive. A prerelease version uses the `next` tag. A stable version uses `latest`. Run the consumer checks against the same archives.

```sh
release_dir=/path/to/prepared-directory
npm run check:pilot-release -- "$release_dir"
APP_STUDIO_ENGINE_ARCHIVE="$release_dir/app-studio-0.10.0.tgz" \
  APP_STUDIO_PILOT_ARCHIVES="$release_dir" npm run check:package -- --metro
```

The check builds Button without the optional integration peers and verifies that Formik reports its missing peer and builds after installation. It detects an out-of-date registry manifest, renders mixed npm and source providers, and bundles the copied source without the npm component package. The Metro runs bundle both distribution modes for iOS and Android with Reanimated and Worklets absent.

Publish the engine first so Android consumers can satisfy the registry's version requirement. Sign in to npm with access to the scope. From the kit directory, publish the exact archives the consumer checks used:

```sh
npm publish ./app-studio-0.10.0.tgz --tag latest --access public --ignore-scripts
npm publish ./app-studio-components-0.12.3.tgz --tag latest --access public --ignore-scripts
npm publish ./app-studio-cli-0.1.1.tgz --tag latest --access public --ignore-scripts
```

Deploy from the sibling `landing` directory once the three versions resolve on npm. Build the landing from the component checkout at the release version, then compare its `build/registry/` files against the verified kit. This deploys the registry, its theme and the comparison pages together. All thirteen 0.12.3 registry entries passed `add` and `diff` with the packaged CLI and engine. The production check reached the published [Tailwind CSS](https://app-studio-6167b.web.app/compare/tailwind-css), [shadcn/ui](https://app-studio-6167b.web.app/compare/shadcn-ui) and [Material UI](https://app-studio-6167b.web.app/compare/material-ui) pages and retrieved the [Chrome network measurements](https://app-studio-6167b.web.app/benchmarks/comparison/network-results.json).

CLI 0.1.1 checks the engine version for each selected platform and adds source imports between registries. Its `diff` command reports upstream removals across the dependency graph stored in the lockfile and preserves the local copies. The candidate passed installation and Vite SSR from a fresh project that rendered two identically named items from separate test registries and the Button sourced from the hosted official registry.

After deployment, verify the public npm archive integrity and tags as well as every hosted registry item.

```sh
npm run check:pilot-release -- "$release_dir" --published
```

Chrome verified style precedence and keyboard behavior using both the candidate archives and the installed registry source. With the lightweight provider, the variant takes precedence over general theme styles and the instance can override it. The original provider defaults to legacy precedence. TypeScript and Metro checks passed for both distribution modes.

The [mobile fixture](native-pilot/README.md) includes a three-screen entry for the ten-component checklist. Both distribution modes passed the iOS simulator and Android emulator tests for sign-in, settings and the component gallery. The gallery exercises controlled and disabled checkbox states, selected tabs, avatar image recovery, and dialog dismissal. Use the physical-device checklist to verify VoiceOver and TalkBack announcements and focus.

On an iPhone 14 Pro running iOS 27.2.1, both 0.12.3 builds passed the settings and gallery journeys with VoiceOver. Both duplicated the sign-in field labels and failed to announce the empty-form error automatically. The local `0.12.4-voiceover.0` candidate passed the focused retest in both distribution modes. VoiceOver read each label once, announced the validation error on the first and second empty submission while keeping focus on the submit button, and still announced the simulated rejection after input. Both signed candidate APKs then passed the sign-in, settings and gallery journeys on an Android API 36 emulator. Physical TalkBack testing remains pending.

The same candidate APKs were also tested with TalkBack 16.0.0.738667889 on the Android API 36 emulator. Both displayed the validation alert after the first and second empty submissions. TalkBack kept focus on Sign in and read the error when focus moved to it. The screen reader's speech overlay showed no automatic validation announcement after either submission. Both modes announced the notification switch states, the Dark appearance, checkbox states and the selected Activity tab. These findings apply to the emulator and the tested archives.

The local `0.12.4-talkback.2` candidate updates the accessible label after the Android live region mounts. In both the npm and copied-source Release builds, TalkBack 16 automatically announced the validation error on the first and second empty submissions. Focus remained on Sign in in both cases. The retest used the Android API 36 emulator and captured both announcements in the TalkBack speech overlay.

## Independent registry acceptance

Ask two maintainers outside the core team to publish their own registry URL. Each should start from the CLI template, create an original entry, host the generated static JSON, and share an install command. Another project should install the entry by URL, customize it, and report the result. Authoring and installation should work without a change to the official registry or core packages.

Record one row per external maintainer and link to the actual commit or hosted item. The reference fixtures do not count as adoption.

| Maintainer | Registry item URL | Consuming project | Platform | Local customization | Issues |
| ---------- | ----------------- | ----------------- | -------- | ------------------- | ------ |
