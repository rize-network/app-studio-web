async (page) => {
  const origin = new URL(page.url()).origin;
  const results = [];
  for (const name of ['app-studio', 'tailwind', 'tamagui']) {
    await page.goto(origin + '/settings-' + name + '/');
    const notifications = page.getByRole('switch', { name: 'Notifications' });
    await notifications.focus();
    await notifications.press('Space');
    if (await notifications.getAttribute('aria-checked') !== 'true') {
      throw new Error(name + ': notification toggle did not update');
    }
    const appearance = page.getByRole('combobox', { name: 'Appearance' });
    const before = await page.locator('main').evaluate((node) => getComputedStyle(node).backgroundColor);
    await appearance.press('Enter');
    const dark = page.getByRole('option', { name: 'Dark' });
    await dark.waitFor();
    await dark.click();
    await page.locator('main.dark').waitFor();
    const after = await page.locator('main').evaluate((node) => getComputedStyle(node).backgroundColor);
    if (before === after) throw new Error(name + ': appearance selection did not update');
    if (await notifications.getAttribute('aria-checked') !== 'true') {
      throw new Error(name + ': selecting a theme reset notifications');
    }
    results.push({ name, keyboardToggle: true, appearanceSelection: true, statePreserved: true });
  }
  return results;
}
