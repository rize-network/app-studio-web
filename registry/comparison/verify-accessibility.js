// prettier-ignore
async (page) => {
  const start = new URL(page.url());
  const root = new URL('..', start).href;
  const comparison = start.searchParams.get('suite') === 'comparison';
  const routes = comparison
    ? ['app-studio', 'tailwind', 'tamagui'].flatMap((name) => [
        name,
        'settings-' + name,
      ])
    : [
        'app-studio', 'settings-app-studio', 'source-off', 'source-on',
        'settings-source-off', 'settings-source-on',
      ];
  const results = [];
  async function settle() {
    await page.evaluate(async () => {
      await new Promise(requestAnimationFrame);
      await Promise.allSettled(
        document.getAnimations()
          .filter(({ effect }) =>
            Number.isFinite(effect?.getComputedTiming().endTime)
          )
          .map(({ finished }) => finished)
      );
      await new Promise(requestAnimationFrame);
    });
  }

  async function audit(label) {
    await settle();
    const rules = await page.evaluate(async () => {
      const { violations } = await window.axe.run({
        runOnly: {
          type: 'tag',
          values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
        },
      });
      return violations.map(({ id, nodes }) => ({
        id,
        nodes: nodes.map(({ target, failureSummary }) => ({
          target,
          failureSummary,
        })),
      }));
    });
    if (rules.length) throw new Error(label + ': ' + JSON.stringify(rules));
  }

  async function focused(control, { outline = false } = {}) {
    if (!(await control.evaluate((node) => node === document.activeElement))) {
      throw new Error(
        'Unexpected keyboard focus on ' + (await control.toString())
      );
    }
    if (!outline) return;
    await settle();
    const visible = await control.evaluate((node) => {
      for (
        let element = node;
        element && element.tagName !== 'MAIN';
        element = element.parentElement
      ) {
        const style = getComputedStyle(element);
        if (
          Number(style.opacity) > 0 &&
          style.outlineColor !== 'rgba(0, 0, 0, 0)' &&
          ((style.outlineStyle === 'solid' && parseFloat(style.outlineWidth) >= 2) ||
            (style.outlineStyle === 'auto' && parseFloat(style.outlineWidth) >= 1))
        )
          return true;
      }
      return false;
    });
    if (!visible)
      throw new Error('Missing focus outline on ' + (await control.toString()));
  }

  async function open(route, mode, forcedColors) {
    await page.emulateMedia({ forcedColors });
    await page.goto(root + route + '/');
    await page.getByRole('heading', { level: 1 }).waitFor();
    if (mode === 'dark') {
      if (route.startsWith('settings-')) {
        await page.getByRole('combobox', { name: 'Appearance' }).press('Enter');
        await page.getByRole('option', { name: 'Dark', exact: true }).click();
      } else {
        await page.getByRole('checkbox', { name: 'Dark theme' }).press('Space');
      }
    }
    await page.locator(`main.${mode}`).waitFor();
    if (!comparison || route.endsWith('app-studio')) {
      await page
        .locator(`html[data-theme="${mode}"]`)
        .waitFor({ state: 'attached' });
    }
    await page.addScriptTag({ url: root + 'axe.min.js' });
  }

  async function useAppearancePicker(appearance, notifications, mode, label, forcedColors) {
    const nextMode = mode === 'light' ? 'dark' : 'light';
    const nextOption = page.getByRole('option', {
      name: nextMode === 'dark' ? 'Dark' : 'Light',
      exact: true,
    });
    await appearance.press('Enter');
    await nextOption.waitFor();
    if (forcedColors === 'none') await audit(label + ' open appearance menu');
    await page.keyboard.press('Escape');
    await nextOption.waitFor({ state: 'hidden' });
    await settle();
    await focused(appearance);

    await appearance.press('Enter');
    await nextOption.waitFor();
    for (let step = 0; step < 3; step++) {
      await settle();
      const active = await nextOption.evaluate((node) => {
        const focus = document.activeElement;
        return focus === node || (node.id && focus.getAttribute('aria-activedescendant') === node.id);
      });
      if (active) break;
      if (step === 2) throw new Error(label + ': the arrow keys could not reach ' + nextMode);
      await page.keyboard.press(nextMode === 'dark' ? 'ArrowDown' : 'ArrowUp');
    }
    await page.keyboard.press('Enter');
    await page.locator('main.' + nextMode).waitFor();
    await nextOption.waitFor({ state: 'hidden' });
    if ((await notifications.getAttribute('aria-checked')) !== 'true') {
      throw new Error(label + ': the theme change reset notifications');
    }
    await settle();
    await focused(appearance);
  }

  const modes = ['light', 'dark'];
  for (const forcedColors of ['none', 'active']) {
    for (const mode of modes) {
      for (const route of routes) {
        const label = [route, mode, forcedColors].join(' ');
        await open(route, mode, forcedColors);
        if (forcedColors === 'none') await audit(label);
        if (route.startsWith('settings-')) {
          const appearance = page.getByRole('combobox', { name: 'Appearance' });
          const notifications = page.getByRole('switch', {
            name: 'Notifications',
          });
          await appearance.focus();
          await page.keyboard.press('Tab');
          await focused(notifications, { outline: true });
          await page.keyboard.press('Space');
          if ((await notifications.getAttribute('aria-checked')) !== 'true') {
            throw new Error('Notification state did not change');
          }
          if (comparison) {
            await page.keyboard.press('Shift+Tab');
            await focused(appearance, { outline: true });
            await useAppearancePicker(appearance, notifications, mode, label, forcedColors);
          }
        } else {
          await page.getByRole('checkbox', { name: 'Dark theme' }).focus();
          const email = page.getByRole('textbox', { name: 'Email' });
          const password = page.getByLabel('Password');
          const submit = page.getByRole('button', { name: 'Sign in' });
          for (const element of [email, password, submit]) {
            await page.keyboard.press('Tab');
            await focused(element, { outline: true });
          }
          if (!comparison && forcedColors === 'none') {
            const selection = await email.evaluate(
              (node) => getComputedStyle(node, '::selection').backgroundColor
            );
            if (selection === 'rgba(0, 0, 0, 0)') {
              throw new Error('Missing text selection color');
            }
          }
          await page.keyboard.press('Enter');
          await page.getByRole('alert').waitFor();
          if (forcedColors === 'none') {
            await audit(label + ' validation error');
            await email.fill('pilot@example.test');
            await password.fill('pilot-example-only');
            await password.press('Enter');
            if (!(await submit.evaluate(
              (node) => node.disabled && node.getAttribute('aria-busy') === 'true'
            ))) {
              throw new Error('Sign-in did not expose its pending state');
            }
            await page
              .getByRole('alert')
              .filter({ hasText: 'Sign-in failed' })
              .waitFor();
            if (comparison) await audit(label + ' rejected submission');
          }
        }
        results.push({ route, mode, forcedColors });
      }
      for (const route of comparison ? [] : ['gallery', 'source-gallery']) {
        await open(route, mode, forcedColors);
        if (forcedColors === 'none') await audit(route + ' ' + mode);
        await page.getByRole('checkbox', { name: 'Dark theme' }).focus();
        await page.keyboard.press('Tab');
        const updates = page.getByRole('checkbox', { name: 'Product updates' });
        await focused(updates, { outline: true });
        await page.keyboard.press('Space');
        if (!(await updates.isChecked()))
          throw new Error('Checkbox did not toggle');
        const disabled = page.getByRole('checkbox', { name: 'Required notices' });
        const mixed = page.getByRole('checkbox', { name: 'Select all reports' });
        if (
          !(await disabled.isDisabled()) ||
          (await mixed.getAttribute('aria-checked')) !== 'mixed'
        ) {
          throw new Error('Checkbox states were not exposed');
        }
        await page.keyboard.press('Tab');
        await focused(mixed, { outline: true });
        const details = page.getByRole('tab', { name: 'Details' });
        await details.press('ArrowRight');
        const activity = page.getByRole('tab', { name: 'Activity' });
        await focused(activity);
        if ((await activity.getAttribute('aria-selected')) !== 'true') {
          throw new Error('Activity tab was not selected');
        }
        await page.getByText('Recent activity', { exact: true }).waitFor();
        const avatar = page.getByRole('img', { name: 'Account avatar' });
        await avatar.getByText('AS', { exact: true }).waitFor();
        await page.getByRole('button', { name: 'Load avatar' }).press('Enter');
        await avatar.locator('img').waitFor();
        await avatar
          .getByText('AS', { exact: true })
          .waitFor({ state: 'hidden' });
        const trigger = page.getByRole('button', { name: 'Review settings' });
        await trigger.press('Enter');
        const dialog = page.getByRole('dialog', { name: 'Review changes' });
        await dialog.waitFor();
        const close = dialog.getByRole('button', { name: 'Close review' });
        await focused(close);
        await page.keyboard.press('Shift+Tab');
        await focused(dialog.getByRole('button', { name: 'Done' }));
        await page.keyboard.press('Tab');
        await focused(close);
        if (forcedColors === 'none') await audit(route + ' review dialog ' + mode);
        await page.keyboard.press('Escape');
        await dialog.waitFor({ state: 'hidden' });
        await focused(trigger);
        results.push({ route, mode, forcedColors });
      }
    }
  }
  await page.emulateMedia({ forcedColors: 'none' });
  return results;
}
