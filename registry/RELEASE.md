# Pilot releases

The public pilot is [@app-studio/components 0.12.0](https://registry.npmjs.org/@app-studio%2fcomponents/0.12.0) and [@app-studio/cli 0.1.0](https://registry.npmjs.org/@app-studio%2fcli/0.1.0). The [official registry](https://app-studio-6167b.web.app/registry/registry.json) serves the twelve matching 0.12.0 items. In a project with `app-studio` installed, verify both the source install and version tracking:

```sh
npx @app-studio/cli@0.1.0 add button --dry-run
npx @app-studio/cli@0.1.0 add button
npx @app-studio/cli@0.1.0 diff button
```

The 0.12.0 npm archive contains registry manifests generated for 0.11.13. npm subpath imports and the hosted 0.12.0 registry have been verified. The next archive is checked against its own version before release.

All twelve hosted items passed `add --platform universal` and `diff --platform universal` in a fresh project using the published CLI.

## Prepare a release

From the repository root, with a built `app-studio` engine available:

```sh
npm run build
npm run build:native
npm run test:registry
npm run bench:package
APP_STUDIO_ENGINE_ARCHIVE=/path/to/app-studio-0.10.0.tgz \
  npm run prepare:pilot-release -- 0.12.1
```

The last command puts the packed engine, components and CLI, checksums, and static registry in one directory. A prerelease version uses the `next` tag. A stable version uses `latest`. Verify the staged registry against the component archive and the engine compatibility declared for each platform. Run the consumer checks against the same archives.

```sh
release_dir=/path/to/prepared-directory
npm run check:pilot-release -- "$release_dir"
APP_STUDIO_ENGINE_ARCHIVE="$release_dir/app-studio-0.10.0.tgz" \
  APP_STUDIO_PILOT_ARCHIVES="$release_dir" npm run check:package -- --metro
```

The check builds Button without the optional integration peers and verifies that Formik reports its missing peer and builds after installation. It detects an out-of-date registry manifest, renders mixed npm and source providers, and bundles the copied source without the npm component package. The Metro runs bundle both distribution modes for iOS and Android with Reanimated and Worklets absent. To deploy the site, run `npm run build:web`, then use the prepared release's `registry` directory as `build/registry`. This keeps the hosted components and the copied theme on the same public version.

Publish the engine first so Android consumers can satisfy the registry's version requirement. Sign in to npm with access to the scope and publish the verified archives:

```sh
npm publish ./app-studio-0.10.0.tgz --tag latest --access public --ignore-scripts
npm publish ./app-studio-components-0.12.1.tgz --tag latest --access public --ignore-scripts
npm publish ./app-studio-cli-0.1.1.tgz --tag latest --access public --ignore-scripts
```

Deploy the prepared registry once the three versions resolve on npm. CLI 0.1.1 checks the engine version for each selected platform and adds source imports between registries. Its `diff` command reports upstream removals across the dependency graph stored in the lockfile and preserves the local copies. The candidate passed installation and Vite SSR from a fresh project that rendered two identically named items from separate test registries and the Button sourced from the hosted official registry.

After deployment, verify the public npm archive integrity and tags as well as every hosted registry item.

```sh
npm run check:pilot-release -- "$release_dir" --published
```

Chrome verified style precedence and keyboard behavior using both the candidate archives and the installed registry source. With the lightweight provider, the variant takes precedence over general theme styles and the instance can override it. The original provider defaults to legacy precedence. TypeScript and Metro checks passed for both distribution modes.

The [mobile fixture](native-pilot/README.md) includes a three-screen entry for the ten-component checklist. Both distribution modes passed the iOS simulator and Android emulator tests for sign-in, settings and the component gallery. The gallery exercises controlled and disabled checkbox states, selected tabs, avatar image recovery, and dialog dismissal. Use the physical-device checklist to verify VoiceOver and TalkBack announcements and focus.

## Independent registry acceptance

Ask two maintainers outside the core team to publish their own registry URL. Each should start from the CLI template, create an original entry, host the generated static JSON, and share an install command. Another project should install the entry by URL, customize it, and report the result. Authoring and installation should work without a change to the official registry or core packages.

Record one row per external maintainer and link to the actual commit or hosted item. The reference fixtures do not count as adoption.

| Maintainer | Registry item URL | Consuming project | Platform | Local customization | Issues |
| ---------- | ----------------- | ----------------- | -------- | ------------------- | ------ |
