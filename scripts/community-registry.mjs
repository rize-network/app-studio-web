import semver from 'semver';
import {
  dependencyParts,
  itemURL,
  platforms,
  slug,
  validateItem,
} from '../packages/cli/registry.mjs';

const maintenanceStatuses = ['active', 'maintenance', 'archived'];
const nativeScreenReaders = { ios: 'VoiceOver', android: 'TalkBack' };

function record(value) {
  return value && typeof value === 'object' && !Array.isArray(value);
}

function httpsURL(value) {
  if (typeof value !== 'string') return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password
      ? url
      : null;
  } catch {
    return null;
  }
}

export function validateCommunityDirectory(listings) {
  if (!Array.isArray(listings))
    throw new Error('Community directory must be a list');
  const addresses = new Set();
  for (const [index, listing] of listings.entries()) {
    const fail = (message) => {
      throw new Error(`Community entry ${index + 1}: ${message}`);
    };
    if (
      !record(listing) ||
      typeof listing.name !== 'string' ||
      !slug.test(listing.name)
    )
      fail('Use a valid item name');
    for (const field of [
      'title',
      'description',
      'author',
      'category',
      'license',
    ]) {
      if (typeof listing[field] !== 'string' || !listing[field].trim())
        fail(`Missing ${field}`);
    }
    if (!semver.valid(listing.version))
      fail('Use the item version from its manifest');
    const address = httpsURL(listing.url);
    if (!address || address.hash || !address.pathname.endsWith('.json'))
      fail('Use the HTTPS URL of a registry item JSON file');
    const url = itemURL(address.href);
    if (addresses.has(url)) fail('The item URL is already listed');
    addresses.add(url);
    if (!maintenanceStatuses.includes(listing.maintenance))
      fail('Use active, maintenance, or archived for maintenance');

    const supported = listing.platforms;
    if (
      !Array.isArray(supported) ||
      !supported.length ||
      supported.some((platform) => !platforms.includes(platform)) ||
      new Set(supported).size !== supported.length
    )
      fail('Use unique supported platforms: web, ios, android');
    if (
      !record(listing.dependencies) ||
      Object.keys(listing.dependencies).some(
        (platform) => !supported.includes(platform)
      )
    )
      fail('List npm dependencies by supported platform');
    for (const platform of supported) {
      const dependencies = listing.dependencies[platform];
      if (
        !Array.isArray(dependencies) ||
        dependencies.some((value) => {
          const parts = dependencyParts(value);
          return !parts || (parts[2] && !semver.validRange(parts[2]));
        })
      )
        fail(`Use an array of npm dependencies for ${platform}`);
    }

    if ('verification' in listing) {
      if (!record(listing.verification))
        fail('List verification evidence by platform');
      for (const [platform, check] of Object.entries(listing.verification)) {
        if (
          !supported.includes(platform) ||
          !record(check) ||
          !httpsURL(check.evidence) ||
          typeof check.environment !== 'string' ||
          !check.environment.trim()
        )
          fail(`Provide an environment and HTTPS evidence for ${platform}`);
        if (platform === 'web') {
          if (check.kind !== 'browser')
            fail('Web evidence must come from a browser');
        } else if (check.kind === 'device') {
          if (
            check.screenReader !== nativeScreenReaders[platform] ||
            !httpsURL(check.accessibilityEvidence)
          )
            fail(
              `Physical ${platform} verification needs ${nativeScreenReaders[platform]} evidence`
            );
        } else if (check.kind !== 'simulator') {
          fail(`Use simulator or device for ${platform} verification`);
        }
      }
    }
  }
  return listings;
}

export function verifyCommunityItem(listing, manifest) {
  validateItem(manifest);
  const meta = manifest.meta.appStudio;
  for (const [field, value] of Object.entries({
    name: manifest.name,
    title: manifest.title,
    author: manifest.author,
    license: meta.license,
    version: meta.version,
  })) {
    if (listing[field] !== value)
      throw new Error(`The listed ${field} differs from the item manifest`);
  }
  if (
    listing.platforms.length !== meta.platforms.length ||
    listing.platforms.some((platform) => !meta.platforms.includes(platform))
  )
    throw new Error('The listed platforms differ from the item manifest');
  for (const platform of listing.platforms) {
    const declared = [
      ...(manifest.dependencies ?? []),
      ...(meta.dependencies?.[platform] ?? []),
    ];
    if (
      declared.some(
        (dependency) => !listing.dependencies[platform].includes(dependency)
      )
    )
      throw new Error(
        `The ${platform} listing omits a dependency from the item manifest`
      );
  }
}
