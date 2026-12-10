import { test, expect } from '../../fixtures';

// The "Hear about offers first" form is a preview: it confirms on the page and sends nothing
// ("In the live site this adds you to the offers list"). When it goes live, intercept the request
// with interceptAction() instead, like tests/uptic/e2e/contact-form.spec.ts.
test.use({ reducedMotion: 'reduce' });

const SUBSCRIBER = { name: 'Playwright Test', email: 'qa@example.com' } as const;

test.describe('E2E — Hotel 17 offers sign-up', () => {
  test.beforeEach(async ({ hotel17Page }) => {
    await hotel17Page.open();
  });

  test('an empty submit is stopped by validation', async ({ hotel17Page }) => {
    await hotel17Page.signupButton.click();

    await expect(hotel17Page.signupName).toHaveJSProperty('validity.valueMissing', true);
    await expect(hotel17Page.signupMessage).toBeHidden();
  });

  test('an invalid email is rejected', async ({ hotel17Page }) => {
    await hotel17Page.signupName.fill(SUBSCRIBER.name);
    await hotel17Page.signupEmail.fill('not-an-email');
    await hotel17Page.signupButton.click();

    await expect(hotel17Page.signupEmail).toHaveJSProperty('validity.typeMismatch', true);
    await expect(hotel17Page.signupMessage).toBeHidden();
  });

  test('a valid sign-up thanks the guest by first name and sends nothing', async ({ page, hotel17Page, blockedWrites }) => {
    const sent: string[] = [];
    page.on('request', (request) => {
      if (request.method() !== 'GET') sent.push(`${request.method()} ${request.url()}`);
    });

    await hotel17Page.signupName.fill(SUBSCRIBER.name);
    await hotel17Page.signupEmail.fill(SUBSCRIBER.email);
    await hotel17Page.signupButton.click();

    await expect(hotel17Page.signupMessage).toBeVisible();
    await expect(hotel17Page.signupMessage).toContainText(`Thanks, ${SUBSCRIBER.name.split(' ')[0]}`);
    expect(sent, 'the preview form must not send anything').toEqual([]);
    expect(blockedWrites).toEqual([]);
  });
});
