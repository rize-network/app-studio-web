import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { promisify } from 'node:util';
import { XMLParser } from 'fast-xml-parser';
import { command } from './fixture.mjs';

const packageId = 'dev.appstudio.pilotqa';
const execute = promisify(execFile);
const xml = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: '', processEntities: false });

export async function prepareAndroid() {
  const sdk = process.env.ANDROID_HOME ?? process.env.ANDROID_SDK_ROOT;
  const adb = sdk ? join(sdk, 'platform-tools', 'adb') : 'adb';
  const { stdout } = await execute(adb, ['devices'], { timeout: 30000 });
  const emulators = [...stdout.matchAll(/^(emulator-\d+)\s+device$/gm)].map(([, serial]) => serial);
  const serial = process.env.QA_ANDROID_SERIAL ?? (emulators.length === 1 ? emulators[0] : undefined);
  if (!emulators.includes(serial)) {
    throw new Error('Boot a dedicated Android emulator and select it with QA_ANDROID_SERIAL=emulator-<port>.');
  }
  const device = async (...args) => (
    await execute(adb, ['-s', serial, ...args], { encoding: 'buffer', timeout: 30000, maxBuffer: 10 * 1024 * 1024 })
  ).stdout;
  const property = async (name) => (await device('shell', 'getprop', name)).toString().trim();
  if (await property('sys.boot_completed') !== '1') throw new Error(`Android emulator ${serial} is still booting.`);
  const abi = await property('ro.product.cpu.abi');
  if (!['arm64-v8a', 'x86_64'].includes(abi)) throw new Error(`Unsupported emulator ABI: ${abi}`);
  return {
    adb,
    serial,
    device,
    abi,
    environment: {
      platform: 'android',
      runtime: 'Expo Android emulator',
      version: await property('ro.build.version.release'),
      apiLevel: await property('ro.build.version.sdk'),
      model: await property('ro.product.model'),
    },
  };
}

function flatten(node) {
  return (Array.isArray(node) ? node : node ? [node] : []).flatMap((entry) => [entry, ...flatten(entry.node)]);
}

function identify(nodes, { role, name }) {
  if (role === 'switch') {
    return nodes.filter((node) => node['content-desc'] === name && node.checkable === 'true');
  }
  if (role === 'combobox') {
    return nodes.filter((node) => node.clickable === 'true' && node['content-desc']?.startsWith(`${name}, `));
  }
  if (role === 'option' || role === 'button') {
    const exact = nodes.filter((node) => [node.text, node['content-desc']].includes(name));
    const clickable = exact.filter((node) => node.clickable === 'true');
    return clickable.length ? clickable : exact;
  }
  throw new Error(`The Expo settings pilot does not implement the ${role} target.`);
}

export async function openAndroid(android, directory) {
  const { abi, adb, serial, device, environment } = android;
  await command('npx', ['--no-install', 'expo', 'prebuild', '--platform', 'android', '--no-install'], { cwd: directory });
  await command('./gradlew', [':app:assembleRelease', `-PreactNativeArchitectures=${abi}`], {
    cwd: join(directory, 'android'),
    env: {
      ...process.env,
      EXPO_PUBLIC_PILOT_START: 'settings',
      EXPO_PUBLIC_PILOT_REMINDERS: '1',
    },
  });
  await command(adb, ['-s', serial, 'install', '--no-incremental', '-r', join(directory, 'android/app/build/outputs/apk/release/app-release.apk')]);

  const xmlPath = `/data/local/tmp/app-studio-settings-qa-${randomUUID()}.xml`;
  let observedUrl = 'app-studio-pilot://';
  async function tree() {
    const dump = await device('shell', 'timeout', '15', 'uiautomator', 'dump', xmlPath);
    if (!dump.includes('dumped to:')) throw new Error(`Android UI tree unavailable: ${dump.toString().trim()}`);
    const source = (await device('exec-out', 'cat', xmlPath)).toString();
    const nodes = flatten(xml.parse(source).hierarchy?.node).filter((node) => node.package === packageId);
    if (nodes.some((node) => node.checkable === 'true' && node['content-desc'] === 'Notifications')) {
      observedUrl = 'app-studio-pilot://settings';
    } else if (nodes.some((node) => node.class === 'android.widget.EditText' && node['content-desc'] === 'Email')) {
      observedUrl = 'app-studio-pilot://sign-in';
    }
    return nodes;
  }
  async function find(target, timeoutMs) {
    const deadline = Date.now() + timeoutMs;
    let lastError;
    do {
      let nodes;
      try {
        nodes = await tree();
        lastError = undefined;
      } catch (error) {
        lastError = error;
        await delay(300);
        continue;
      }
      const matched = identify(nodes, target);
      if (matched.length > 1) throw new Error(`Ambiguous Android target ${JSON.stringify(target)}`);
      if (matched[0]) return matched[0];
      await delay(300);
    } while (Date.now() < deadline);
    if (lastError) throw lastError;
    return undefined;
  }
  return {
    driver: {
      async probe(target, timeoutMs) {
        const node = await find(target, timeoutMs);
        if (!node) return null;
        const text = node.text || node['content-desc'] || '';
        const value = target.role === 'switch' ? node.checked
          : target.role === 'combobox' ? node['content-desc'].slice(target.name.length + 2)
          : undefined;
        return { visible: true, enabled: node.enabled === 'true', text, value };
      },
      async click(target) {
        const node = await find(target, 10000);
        if (!node || node.enabled !== 'true') throw new Error(`Android target was missing or disabled: ${JSON.stringify(target)}`);
        const bounds = node.bounds?.match(/\d+/g)?.map(Number);
        if (bounds?.length !== 4) throw new Error(`Android target has no touch bounds: ${JSON.stringify(target)}`);
        const [left, top, right, bottom] = bounds;
        await device('shell', 'input', 'tap', String(Math.round((left + right) / 2)), String(Math.round((top + bottom) / 2)));
      },
      url: async () => observedUrl,
      requests: () => [],
      consoleErrors: () => [],
    },
    async goto(path) {
      if (path !== '/settings') throw new Error(`Unsupported Expo route: ${path}`);
      await device('shell', 'input', 'keyevent', '82');
      const launch = await device('shell', 'am', 'start', '-W', '-S', '-n', `${packageId}/.MainActivity`);
      if (!launch.includes('Status: ok')) throw new Error(launch.toString());
      if (!await find({ role: 'switch', name: 'Notifications' }, 15000)) {
        throw new Error('Expo did not render the settings screen.');
      }
    },
    async screenshot(path) {
      await writeFile(path, await device('exec-out', 'screencap', '-p'));
    },
    environment,
    async close() {
      await device('shell', 'rm', '-f', xmlPath);
      await device('shell', 'am', 'force-stop', packageId);
    },
  };
}
