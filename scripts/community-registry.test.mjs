import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  validateCommunityDirectory,
  verifyCommunityItem,
} from './community-registry.mjs';

const listing = (host, overrides = {}) => ({
  name: 'status-label',
  title: 'Status label',
  description: 'Show account status next to a profile.',
  category: 'Feedback',
  author: 'Example maintainer',
  version: '1.0.0',
  license: 'MIT',
  maintenance: 'active',
  url: `https://${host}/registry/status-label.json`,
  platforms: ['web', 'ios'],
  dependencies: { web: [], ios: ['react-native-svg@>=13'] },
  ...overrides,
});

test('names are scoped to registry item URLs and installable manifests', () => {
  const first = listing('first.example');
  const second = listing('second.example', { author: 'Another maintainer' });
  assert.deepEqual(validateCommunityDirectory([first, second]), [
    first,
    second,
  ]);
  assert.throws(
    () => validateCommunityDirectory([first, { ...second, url: first.url }]),
    /URL is already listed/
  );
  assert.throws(
    () =>
      validateCommunityDirectory([
        { ...first, url: 'http://first.example/status-label.json' },
      ]),
    /HTTPS URL/
  );
  const manifest = {
    name: first.name,
    title: first.title,
    author: first.author,
    type: 'registry:ui',
    files: [
      {
        path: 'status-label.tsx',
        content: 'export const StatusLabel = () => null;',
      },
    ],
    meta: {
      appStudio: {
        entry: 'status-label.tsx',
        engine: '>=0.9.5',
        platforms: first.platforms,
        version: first.version,
        license: first.license,
        dependencies: { ios: ['react-native-svg@>=13'] },
      },
    },
  };
  assert.doesNotThrow(() => verifyCommunityItem(first, manifest));
  assert.throws(
    () => verifyCommunityItem(second, manifest),
    /listed author differs/
  );
  assert.throws(
    () =>
      verifyCommunityItem(first, {
        ...manifest,
        meta: { appStudio: { ...manifest.meta.appStudio, version: '1.1.0' } },
      }),
    /listed version differs/
  );
  assert.throws(
    () =>
      verifyCommunityItem(
        { ...first, dependencies: { web: [], ios: [] } },
        manifest
      ),
    /ios listing omits a dependency/
  );
});

test('physical iOS verification needs VoiceOver evidence in addition to the device run', () => {
  const run = {
    kind: 'device',
    environment: 'iPhone 14 Pro, iOS 27',
    evidence: 'https://first.example/device-results',
  };
  const withCheck = (ios) =>
    listing('first.example', { verification: { ios } });
  assert.throws(
    () => validateCommunityDirectory([withCheck(run)]),
    /needs VoiceOver evidence/
  );
  assert.throws(
    () =>
      validateCommunityDirectory([
        withCheck({
          ...run,
          screenReader: 'TalkBack',
          accessibilityEvidence: 'https://first.example/screen-reader',
        }),
      ]),
    /needs VoiceOver evidence/
  );
  assert.doesNotThrow(() =>
    validateCommunityDirectory([
      withCheck({
        ...run,
        screenReader: 'VoiceOver',
        accessibilityEvidence: 'https://first.example/screen-reader',
      }),
    ])
  );
  assert.doesNotThrow(() =>
    validateCommunityDirectory([
      withCheck({
        ...run,
        kind: 'simulator',
        environment: 'iOS 27 Simulator',
      }),
    ])
  );
});
