import { test, expect } from '../../fixtures';

// Contact details a guest acts on directly: wrong digits here lose bookings without any error.
const PHONE_HREF = 'tel:+12124752845';
const EMAIL_HREFS = ['mailto:reservation@hotel17nyc.com', 'mailto:info@hotel17nyc.com'];
const ADDRESS_QUERY = 'Hotel 17 225 East 17th Street New York NY 10003';

test.describe('E2E — Hotel 17 contact links', () => {
  test.beforeEach(async ({ hotel17Page }) => {
    await hotel17Page.open();
  });

  test('every phone link calls the hotel', async ({ page }) => {
    const hrefs = await page.locator('a[href^="tel:"]').evaluateAll((links) => links.map((a) => a.getAttribute('href')));
    expect(hrefs.length, 'no phone link on the page').toBeGreaterThan(0);
    expect(new Set(hrefs)).toEqual(new Set([PHONE_HREF]));
  });

  test('every email link goes to a hotel17nyc.com address', async ({ page }) => {
    const hrefs = await page.locator('a[href^="mailto:"]').evaluateAll((links) => links.map((a) => a.getAttribute('href')));
    expect(hrefs.length, 'no email link on the page').toBeGreaterThan(0);
    expect(new Set(hrefs)).toEqual(new Set(EMAIL_HREFS));
  });

  test('every Google Maps link finds the hotel, and new tabs use noopener', async ({ page }) => {
    const links = await page.locator('a[href*="google.com/maps"]').evaluateAll((anchors) =>
      anchors.map((a) => ({ href: a.getAttribute('href')!, target: a.getAttribute('target'), rel: a.getAttribute('rel') ?? '' })),
    );
    expect(links.length, 'no map link on the page').toBeGreaterThan(0);

    for (const { href, target, rel } of links) {
      expect.soft(new URL(href).searchParams.get('query'), href).toBe(ADDRESS_QUERY);
      if (target === '_blank') expect.soft(rel, `${href} opens a new tab without noopener`).toMatch(/noopener|noreferrer/);
    }
  });
});
