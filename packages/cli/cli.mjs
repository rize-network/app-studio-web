#!/usr/bin/env node
import { parseArgs } from 'node:util';
import { resolve } from 'node:path';
import { createRegistry, loadManifest, writeRegistry } from './author.mjs';
import { runInstall } from './install.mjs';

const help = `App Studio registry
  app-studio add <name-or-url> [--platform web|ios|android|universal] [--registry <base-url>] [--dry-run]
  app-studio diff <name-or-url> [--platform ...] [--registry <base-url>]
  app-studio init <directory>
  app-studio validate [registry.json]
  app-studio build [registry.json] [--out <directory>]
`;

try {
  const {
    positionals: [command, subject, ...extra],
    values,
  } = parseArgs({
    allowPositionals: true,
    options: {
      platform: { type: 'string' },
      registry: { type: 'string' },
      'dry-run': { type: 'boolean' },
      out: { type: 'string' },
      help: { type: 'boolean', short: 'h' },
    },
  });
  if (values.help || !command) {
    console.log(help);
  } else if (extra.length) {
    throw new Error('Expected a single argument. See app-studio --help.');
  } else if ((command === 'add' || command === 'diff') && subject) {
    await runInstall({
      directory: process.cwd(),
      ref: subject,
      mode: command,
      platform: values.platform,
      registry: values.registry,
      dryRun: values['dry-run'],
    });
  } else if (command === 'init' && subject) {
    await createRegistry(resolve(subject));
  } else if (command === 'validate' || command === 'build') {
    const manifest = await loadManifest(subject ?? 'registry.json');
    if (command === 'build')
      await writeRegistry(resolve(values.out ?? 'dist/registry'), manifest);
    console.log(`${manifest.name}: ${manifest.items.length} validated item(s)`);
  } else {
    throw new Error(
      'Unknown command or missing argument. See app-studio --help.'
    );
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
