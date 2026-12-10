import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { test, expect, expectKnownIssue } from '../fixtures';
import { PAGES } from '../targets';

// Runs in the `mobile` project (Pixel 7: touch, mobile viewport and user agent).
// Reduced motion: the home page fades content in on scroll; measure the resting layout.
test.use({ reducedMotion: 'reduce' });

/** WCAG 1.4.10 reflow (320 CSS px), common phones, tablet portrait and landscape. */
const BREAKPOINTS = [320, 375, 414, 768, 1024] as const;
const BREAKPOINT_HEIGHT = 800;

async function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

for (const target of PAGES) {
  const { name, path } = target;

  test(`Mobile — ${name}: no horizontal scroll`, async ({ basePage, page }) => {
    expectKnownIssue(target, 'horizontal-scroll');
    await basePage.open(path);
    const overflow = await horizontalOverflow(page);
    expect(overflow, `page is ${overflow}px wider than the viewport`).toBeLessThanOrEqual(0);
    await page.screenshot({ path: `screenshots/mobile-${name.replace(/\W+/g, '-')}.png`, fullPage: true });
  });

  test(`Mobile — ${name}: reflows without horizontal scroll at every breakpoint`, async ({ basePage, page }) => {
    expectKnownIssue(target, 'reflow');
    const overflowing: string[] = [];
    for (const width of BREAKPOINTS) {
      await page.setViewportSize({ width, height: BREAKPOINT_HEIGHT });
      await basePage.open(path);
      const overflow = await horizontalOverflow(page);
      if (overflow > 0) overflowing.push(`${width}px: ${overflow}px too wide`);
    }
    expect(overflowing, overflowing.join('\n')).toEqual([]);
  });

  test(`Mobile — ${name}: touch targets are at least 24×24 px (WCAG 2.5.8)`, async ({ basePage, page }) => {
    expectKnownIssue(target, 'touch-targets');
    await basePage.open(path);

    // axe's target-size applies the WCAG exceptions (enough spacing, inline links in a sentence),
    // so links inside paragraphs are not false positives.
    const results = await new AxeBuilder({ page }).withRules(['target-size']).analyze();

    const small = results.violations.flatMap((v) => v.nodes.map((node) => `${node.target.join(' ')}: ${node.failureSummary?.split('\n').at(-1)?.trim()}`));
    expect(small, small.join('\n')).toEqual([]);
  });
}
