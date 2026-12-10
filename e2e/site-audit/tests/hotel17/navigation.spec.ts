import { test, expect } from '../../fixtures';

// Hotel 17 is one page: the header menu scrolls to sections. Reduced motion makes the scroll instant.
test.use({ reducedMotion: 'reduce' });

/** Header menu entries and the section each one must reach (captured from the page, 2026-12-10). */
const MENU = [
  { name: 'Gallery', target: '#tour' },
  { name: 'Rooms', target: '#rooms' },
  { name: 'Location', target: '#neighborhood' },
  { name: 'Reviews', target: '#reviews' },
  { name: 'Specials', target: '#specials' },
] as const;

test.describe('E2E — Hotel 17 navigation', () => {
  test.beforeEach(async ({ hotel17Page }) => {
    await hotel17Page.open();
  });

  test('every in-page link points to an element that exists', async ({ page }) => {
    const missing = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')]
        .map((a) => a.getAttribute('href')!)
        // A bare "#" is a script hook, not a destination.
        .filter((href) => href !== '#' && !document.getElementById(decodeURIComponent(href.slice(1)))),
    );
    expect([...new Set(missing)], 'links to ids that are not on the page').toEqual([]);
  });

  for (const { name, target } of MENU) {
    test(`menu "${name}" scrolls to ${target}`, async ({ page, hotel17Page }) => {
      const link = hotel17Page.mainNav.getByRole('link', { name });
      await expect(link).toHaveAttribute('href', target);

      await link.click();

      await expect(page.locator(target)).toBeInViewport();
    });
  }

  // "Book direct" carries data-reserve: the page script opens the reservation dialog instead of
  // scrolling; #book is only the no-JavaScript fallback.
  test('menu "Book direct" opens the reservation dialog', async ({ hotel17Page }) => {
    await hotel17Page.mainNav.getByRole('link', { name: /Book direct/ }).click();

    await expect(hotel17Page.reserveDialog).toBeVisible();
  });
});
