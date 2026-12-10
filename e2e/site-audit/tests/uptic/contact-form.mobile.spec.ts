import { test, expect } from '../../fixtures';

// Runs in the `mobile` project (Pixel 7). The page-level mobile audits for every target are in tests/mobile.spec.ts.
test.use({ reducedMotion: 'reduce' });

/** iOS Safari zooms into text fields with a smaller font on focus, and does not zoom back out. */
const MIN_INPUT_FONT_PX = 16;

test.describe('Mobile — Contact form', () => {
  test.beforeEach(async ({ contactPage }) => {
    await contactPage.open();
  });

  test('every field fits the screen', async ({ page, contactPage }) => {
    const viewport = page.viewportSize()!;
    for (const field of [contactPage.nameInput, contactPage.hotelInput, contactPage.emailInput, contactPage.websiteInput, contactPage.messageInput, contactPage.submitButton]) {
      const name = (await field.getAttribute('name')) ?? 'submit';
      const box = await field.boundingBox();
      expect(box, `${name} is not rendered`).not.toBeNull();
      expect.soft(box!.x, `${name} starts off screen`).toBeGreaterThanOrEqual(0);
      expect.soft(box!.x + box!.width, `${name} runs off screen`).toBeLessThanOrEqual(viewport.width);
    }
  });

  test(`text fields use at least ${MIN_INPUT_FONT_PX}px text, so focusing them does not zoom the page`, async ({ contactPage }) => {
    for (const field of [contactPage.nameInput, contactPage.hotelInput, contactPage.emailInput, contactPage.websiteInput, contactPage.messageInput]) {
      const size = await field.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
      expect.soft(size, `${await field.getAttribute('name')}: ${size}px`).toBeGreaterThanOrEqual(MIN_INPUT_FONT_PX);
    }
  });

  test('fields bring up the right keyboard and autofill', async ({ contactPage }) => {
    await expect(contactPage.emailInput).toHaveAttribute('type', 'email');
    await expect(contactPage.emailInput).toHaveAttribute('autocomplete', 'email');
    await expect(contactPage.nameInput).toHaveAttribute('autocomplete', 'name');
    await expect(contactPage.websiteInput).toHaveAttribute('autocomplete', 'url');
  });

  test('tapping submit on an empty form shows validation, not a page load', async ({ page, contactPage, blockedWrites }) => {
    await contactPage.submitButton.tap();

    await expect(contactPage.nameInput).toHaveJSProperty('validity.valueMissing', true);
    await expect(page).toHaveURL(/\/contact\/$/);
    expect(blockedWrites).toEqual([]);
  });
});
