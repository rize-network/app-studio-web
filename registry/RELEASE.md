# Pilot pre-release

The release candidate uses the `next` dist-tag. The stable npm version stays on the stable tag while device and community checks are in progress.

From the repository root, with a built `app-studio` engine available:

```sh
npm run build
npm run build:native
npm run build:registry
npm run build:web
npm run test:registry
npm run bench:package
npm run check:package -- --metro
npm run prepare:pilot-release -- 0.12.0-rc.1
```

The last command prints a directory with both npm archives, checksums, and the static registry generated for the prerelease. Verify the checksums before publishing. Run the consumer checks against these exact archives with `APP_STUDIO_PILOT_ARCHIVES=/path/to/prepared-directory npm run check:package`. The registry manifests in that directory require the exact prerelease for the shared theme. To deploy the site for the prerelease, replace `build/registry` with this matching registry directory.

Run these commands only when the release owner has approved publication and signed in to an npm account with access to the scope. Publishing a tarball with lifecycle scripts disabled prevents the existing release script from promoting the candidate to the stable tag.

```sh
npm publish ./app-studio-components-0.12.0-rc.1.tgz --tag next --access public --ignore-scripts
npm publish ./app-studio-cli-0.1.0.tgz --tag next --access public --ignore-scripts
```

For the pilot test, use `npx @app-studio/cli@next add <item-json-url>` and install the dependency versions that it reports. Promote the stable packages and the public site only after the real-device and independent-author gates pass.

## Independent registry acceptance

Ask two maintainers outside the core team to publish their own registry URL. Each should start from the CLI template, create an original entry, host the generated static JSON, and share an install command. Another project should install the entry by URL, customize it, and report the result. Authoring and installation should work without a change to the official registry or core packages.

Record one row per external maintainer and link to the actual commit or hosted item. The reference fixtures do not count as adoption.

| Maintainer | Registry item URL | Consuming project | Platform | Local customization | Issues |
| --- | --- | --- | --- | --- | --- |
