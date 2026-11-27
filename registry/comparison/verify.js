async (page) => {
  const url = new URL(page.url());
  const origin = url.origin;
  const variants = /\/(?:settings-)?source-(?:off|on)\//.test(url.pathname)
    ? ['source-off', 'source-on']
    : ['app-studio', 'tailwind', 'tamagui'];
  const results = [];
  for (const name of variants) {
    await page.goto(origin + '/' + name + '/');
    const submit = page.getByRole('button', { name: 'Sign in' });
    const email = page.getByRole('textbox', { name: 'Email' });
    const password = page.getByLabel('Password');
    await submit.click();
    let message = await page.getByRole('alert').innerText();
    if (!message.includes('Enter a valid email'))
      throw new Error(name + ': field validation failed');
    await email.fill('example@example.com');
    await password.fill('example-only');
    if ((await password.getAttribute('type')) !== 'password')
      throw new Error(name + ': password is not masked');
    await password.press('Enter');
    if (!(await submit.isDisabled()))
      throw new Error(name + ': missing pending state');
    message = await page.getByRole('alert').innerText();
    if (!message.includes('Sign-in failed'))
      throw new Error(name + ': error announcement failed');
    const before = await page
      .locator('main')
      .evaluate((node) => getComputedStyle(node).backgroundColor);
    await page.getByRole('checkbox', { name: 'Dark theme' }).check();
    const after = await page
      .locator('main')
      .evaluate((node) => getComputedStyle(node).backgroundColor);
    if (after === before) throw new Error(name + ': theme toggle failed');
    results.push({
      name,
      validation: true,
      keyboardSubmit: true,
      errorAnnouncement: true,
      themeToggle: true,
    });
  }
  return results;
}
