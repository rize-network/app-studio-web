import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { createPlaywrightDriver } from '@app-studio/qa-studio/playwright';

export async function openChromium(directory) {
  const server = await createServer({
    root: directory,
    configFile: false,
    server: {
      host: '127.0.0.1',
      port: 0,
      fs: { allow: [directory, fileURLToPath(new URL('./node_modules/', import.meta.url))] },
    },
  });
  let browser;
  try {
    await server.listen();
    browser = await chromium.launch({
      ...(process.env.QA_CHROMIUM_CHANNEL ? { channel: process.env.QA_CHROMIUM_CHANNEL } : {}),
    });
    const page = await browser.newPage();
    page.on('pageerror', (error) => console.error(error.message));
    const driver = createPlaywrightDriver({ page });
    const click = driver.click.bind(driver);
    driver.click = async (target) => {
      if (target.role !== 'switch' || target.name !== 'Reminders') return click(target);
      const control = page.getByRole('switch', { name: 'Reminders', exact: true });
      await control.focus();
      await control.press('Space');
    };
    const originalProbe = driver.probe.bind(driver);
    driver.probe = async (target, timeout, visible, details, hidden) => {
      const record = await originalProbe(target, timeout, visible, details, hidden);
      if (!record?.visible || details !== true) return record;
      const control = page.getByRole(target.role, { name: target.name, exact: true });
      if (target.role === 'switch') {
        record.value = await control.getAttribute('aria-checked') ?? undefined;
      }
      if (target.role === 'combobox') {
        record.value = (await control.locator('select option:checked').textContent())?.trim();
      }
      return record;
    };
    return {
      driver,
      async goto(path) {
        await page.goto(new URL(path, server.resolvedUrls.local[0]).href);
        await page.getByRole('heading', { name: 'App Studio settings QA' }).waitFor({ timeout: 12000 });
      },
      screenshot: (path) => page.screenshot({ path }),
      environment: { platform: 'web', runtime: 'Chromium', version: browser.version() },
      async close() {
        await browser.close().finally(() => server.close());
      },
    };
  } catch (error) {
    await browser?.close();
    await server.close();
    throw error;
  }
}
