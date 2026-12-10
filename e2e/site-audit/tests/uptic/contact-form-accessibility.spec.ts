import { test, expect } from '../../fixtures';
import { fieldName } from '../../audits/accessibility';

// The uptic contact form; the page-level accessibility audits for every target are in tests/accessibility.spec.ts.
test.describe('Accessibility — Contact form', () => {
  test.use({ reducedMotion: 'reduce' });

  test.beforeEach(async ({ contactPage }) => {
    await contactPage.open();
  });

  test('every visible field has a programmatic label', async ({ contactPage }) => {
    // Hidden inputs and the aria-hidden honeypot are not for people.
    const fields = contactPage.form.locator('input:not([type="hidden"]), textarea, select').filter({ visible: true });
    const count = await fields.count();
    expect(count).toBeGreaterThan(0);

    for (let i = 0; i < count; i += 1) {
      const field = fields.nth(i);
      if (await field.evaluate((el) => el.closest('[aria-hidden="true"]') !== null)) continue;
      expect.soft(await fieldName(field), `field ${await field.getAttribute('name')} has no label`).not.toBe('');
    }
  });

  test('required fields are required in code and marked in their label', async ({ contactPage }) => {
    for (const field of [contactPage.nameInput, contactPage.hotelInput, contactPage.emailInput, contactPage.messageInput]) {
      const name = await field.getAttribute('name');
      await expect.soft(field, `${name} is not required in code`).toHaveJSProperty('required', true);
      expect.soft(await fieldName(field), `${name}: label does not say it is required`).toMatch(/\*|required/i);
    }
  });

  test('an invalid submit moves focus to the first invalid field and explains the error', async ({ page, contactPage, blockedWrites }) => {
    await contactPage.submit();

    await expect(contactPage.nameInput).toBeFocused();
    expect(await contactPage.nameInput.evaluate((el) => (el as HTMLInputElement).validationMessage)).not.toBe('');
    expect(blockedWrites, 'an invalid form must not even try to submit').toEqual([]);
    await expect(page).toHaveURL(/\/contact\/$/);
  });

  test('server responses are announced in a live region', async ({ basePage, contactPage }) => {
    // The handler redirects to ?uptic_status=…; a GET of that URL renders the message (read-only).
    await basePage.open('/contact/?uptic_status=invalid#uptic-contact-page');

    await expect(contactPage.status).toHaveText(/valid email address/);
    const live = await contactPage.status.evaluate((el) => ({ role: el.getAttribute('role'), live: el.getAttribute('aria-live') }));
    expect(['status', 'alert'].includes(live.role ?? '') || ['polite', 'assertive'].includes(live.live ?? ''), JSON.stringify(live)).toBe(true);
  });
});
