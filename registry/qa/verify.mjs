import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, mkdtemp, readFile, realpath, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadScenarioGraph, runScenarioCase } from '@app-studio/qa-studio/playwright';
import { confined } from '../../packages/cli/registry.mjs';
import { createFixture, pathSetting, registryItem } from './fixture.mjs';

const repo = fileURLToPath(new URL('../../', import.meta.url));
const scenarioId = 'settings/notifications:best';
const hashFile = async (path) => createHash('sha256').update(await readFile(path)).digest('hex');
const git = (...args) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8' }).trim();

async function verify(platform) {
  if (!['web', 'android'].includes(platform)) {
    throw new Error('Usage: npm --prefix registry/qa run verify -- web|android');
  }
  const evidenceRoot = pathSetting('QA_EVIDENCE_DIR', process.env.QA_SCENARIO_OUTPUT_DIR ?? join(repo, 'registry/qa/artifacts'));
  await mkdir(evidenceRoot, { recursive: true });
  const evidence = await mkdtemp(join(evidenceRoot, `${platform}-`));
  const run = { commit: git('rev-parse', 'HEAD'), workingTreeClean: git('status', '--porcelain') === '', platform, scenarioId };
  console.log(`QA proof directory: ${evidence}`);
  let fixture;
  let host;
  try {
    if (process.env.QA_SCENARIO_ID && process.env.QA_SCENARIO_ID !== scenarioId) {
      throw new Error(`This pilot runs ${scenarioId}`);
    }
    const registryRoot = await realpath(pathSetting('QA_REGISTRY_DIR', join(repo, 'dist/registry')));
    const item = await registryItem(registryRoot, 'settings-panel');
    const qa = item.meta.appStudio.qa;
    const declaration = qa?.schemaVersion === 1 && qa.scenarios.find(({ id }) => id === scenarioId);
    if (!declaration?.platforms.includes(platform)) {
      throw new Error(`settings-panel does not declare ${scenarioId} for ${platform}`);
    }
    const path = await confined(registryRoot, declaration.path);
    if (!path.endsWith('.scenario.json')) throw new Error('Expected a Scenario v3 file');
    const graph = loadScenarioGraph({ rootDir: registryRoot, specs: declaration.path });
    const scenario = graph.scenarios.find(({ id }) => id === scenarioId);
    if (graph.problems.length || !scenario) {
      throw new Error(`Invalid registry scenario: ${JSON.stringify(graph.problems)}`);
    }
    run.scenarioSha256 = await hashFile(path);
    run.registryItemSha256 = await hashFile(join(registryRoot, 'settings-panel.json'));

    if (platform === 'android') {
      const { prepareAndroid, openAndroid } = await import('./android.mjs');
      const android = await prepareAndroid();
      fixture = await createFixture(platform, registryRoot);
      host = await openAndroid(android, fixture.directory);
    } else {
      const { openChromium } = await import('./chromium.mjs');
      fixture = await createFixture(platform, registryRoot);
      host = await openChromium(fixture.directory);
    }
    run.environment = host.environment;
    const report = await runScenarioCase(scenario, {
      driver: host.driver,
      goto: host.goto,
      screenshot: host.screenshot,
      outputPath: (name) => join(evidence, name),
      evidence: 'proof',
    });
    if (report.status !== 'passed') {
      throw new Error(`QA Studio scenario failed. Inspect ${evidence}`);
    }
    run.status = 'passed';
  } catch (error) {
    run.status = 'failed';
    run.error = error.message;
    throw error;
  } finally {
    try {
      await host?.close();
    } finally {
      try {
        await fixture?.cleanup();
      } finally {
        await writeFile(join(evidence, 'run.json'), JSON.stringify(run, null, 2) + '\n');
      }
    }
  }
}

try {
  await verify(process.argv[2]);
} catch (error) {
  console.error(error);
  process.exitCode = 1;
}
