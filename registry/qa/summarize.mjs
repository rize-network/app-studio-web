import { appendFile, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { join, resolve } from 'node:path';

const target = process.argv[2];
if (target !== 'web' && target !== 'android') {
  throw new Error('Usage: node registry/qa/summarize.mjs web|android');
}

const root = resolve(process.env.QA_EVIDENCE_DIR ?? 'registry/qa/artifacts');
await mkdir(root, { recursive: true });
const candidates = (await readdir(root, { withFileTypes: true }))
  .filter((entry) => entry.isDirectory() && entry.name.startsWith(target + '-'));
const head = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const details = await Promise.all(candidates.map(async (entry) => {
  const dir = join(root, entry.name);
  const run = JSON.parse(await readFile(join(dir, 'run.json'), 'utf8'));
  return { dir, run };
}));
const forCandidate = details.filter(({ run }) => run.commit === head && run.workingTreeClean);
const current = forCandidate.length === 1 ? forCandidate[0] : undefined;
const result = current?.run;
let status = result?.status ?? 'missing/ambiguous';
if (status === 'passed') {
  try {
    const report = JSON.parse(await readFile(join(current.dir, 'scenario-report.json'), 'utf8'));
    await readFile(join(current.dir, 'evidence-manifest.json'), 'utf8');
    if (report.status !== 'passed') status = 'invalid';
  } catch {
    status = 'invalid';
  }
}
const environment = [result?.environment?.runtime, result?.environment?.version].filter(Boolean).join(' ');
const lines = [
  `## Registry QA · ${target}`,
  '',
  `- Candidate: \`${head}\``,
  `- Result: **${status}**`,
  ...(result ? [
    `- Scenario: \`${result.scenarioId}\``,
    `- Environment: ${environment || 'setup incomplete'}`,
    `- Registry manifest SHA-256: \`${result.registryItemSha256 ?? 'unavailable'}\``,
    `- Scenario SHA-256: \`${result.scenarioSha256 ?? 'unavailable'}\``,
  ] : []),
  '',
  'Open the QA artifact for the per-step assertions and screenshots.',
  '',
];
await writeFile(join(root, `summary-${target}.md`), lines.join('\n'));
if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, lines.join('\n'));
process.exitCode = status === 'passed' ? 0 : 1;
