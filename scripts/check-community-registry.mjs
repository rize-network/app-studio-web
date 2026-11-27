import { readJSON } from '../packages/cli/registry.mjs';
import {
  validateCommunityDirectory,
  verifyCommunityItem,
} from './community-registry.mjs';

const listings = validateCommunityDirectory(
  await readJSON('registry/community.json')
);
const [url, manifestPath, ...extra] = process.argv.slice(2);
if (extra.length || Boolean(url) !== Boolean(manifestPath)) {
  throw new Error(
    'Usage: npm run check:community -- [item-url downloaded-item.json]'
  );
}
if (url) {
  const listing = listings.find(
    (entry) => new URL(entry.url).href === new URL(url).href
  );
  if (!listing)
    throw new Error('That item URL is not in registry/community.json');
  verifyCommunityItem(listing, await readJSON(manifestPath));
  console.log(
    `Manifest matches the listing for ${listing.name}@${listing.version}.`
  );
} else {
  console.log(`Validated ${listings.length} community listings.`);
}
