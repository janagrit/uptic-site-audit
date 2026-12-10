import { test, expect, knownBug } from '../../fixtures';

// The booking bar keeps the stay at least MIN_NIGHTS long and opens an in-page reservation dialog.
// No booking engine is wired up yet: the dialog itself says no booking or payment is made.
test.use({ reducedMotion: 'reduce' });

/** Hotel 17's minimum stay (MIN_NIGHTS in the page script, "no maximum since Oct 18, 2026"). */
const MIN_NIGHTS = 30;
/** How far ahead the tests book, so the dates never fall in the past. */
const LEAD_DAYS = 60;
const LONG_STAY_NIGHTS = 45;
/** The room option and how many guests the dialog then preselects. */
const DOUBLE_ROOM = { label: 'Double · 1–2 guests', guests: '2' } as const;

/** `YYYY-MM-DD` plus `days`, in calendar days (UTC, so no DST shifts). */
function plusDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

test.describe('E2E — Hotel 17 booking', () => {
  test.beforeEach(async ({ hotel17Page }) => {
    await hotel17Page.open();
  });

  test(`opens with a future arrival and a ${MIN_NIGHTS}-night stay`, async ({ hotel17Page }) => {
    const earliest = await hotel17Page.arrival.getAttribute('min');
    const arrival = await hotel17Page.arrival.inputValue();
    expect(earliest, 'arrival has no min date').toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(arrival >= earliest!, `arrival ${arrival} is before ${earliest}`).toBe(true);

    await expect(hotel17Page.departure).toHaveValue(plusDays(arrival, MIN_NIGHTS));
    await expect(hotel17Page.nightsSummary).toContainText(`${MIN_NIGHTS} nights`);
  });

  test(`a departure under ${MIN_NIGHTS} nights moves to the minimum stay`, async ({ hotel17Page }) => {
    const arrival = plusDays((await hotel17Page.arrival.getAttribute('min'))!, LEAD_DAYS);
    await hotel17Page.setDate(hotel17Page.arrival, arrival);
    await hotel17Page.setDate(hotel17Page.departure, plusDays(arrival, 3));

    await expect(hotel17Page.departure).toHaveValue(plusDays(arrival, MIN_NIGHTS));
    await expect(hotel17Page.departure).toHaveAttribute('min', plusDays(arrival, MIN_NIGHTS));
    await expect(hotel17Page.nightsSummary).toContainText(`${MIN_NIGHTS} nights`);
  });

  test('a longer stay is kept and counted', async ({ hotel17Page }) => {
    const arrival = plusDays((await hotel17Page.arrival.getAttribute('min'))!, LEAD_DAYS);
    await hotel17Page.setDate(hotel17Page.arrival, arrival);
    await hotel17Page.setDate(hotel17Page.departure, plusDays(arrival, LONG_STAY_NIGHTS));

    await expect(hotel17Page.departure).toHaveValue(plusDays(arrival, LONG_STAY_NIGHTS));
    await expect(hotel17Page.nightsSummary).toContainText(`${LONG_STAY_NIGHTS} nights`);
  });

  test('Check rates opens the reservation dialog with the chosen stay', async ({ hotel17Page, blockedWrites }) => {
    const arrival = plusDays((await hotel17Page.arrival.getAttribute('min'))!, LEAD_DAYS);
    await hotel17Page.setDate(hotel17Page.arrival, arrival);
    await hotel17Page.room.selectOption({ label: DOUBLE_ROOM.label });

    await hotel17Page.checkRates.click();

    const dialog = hotel17Page.reserveDialog;
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel('Arrival')).toHaveValue(arrival);
    await expect(dialog.getByLabel('Departure')).toHaveValue(plusDays(arrival, MIN_NIGHTS));
    await expect(dialog.getByLabel('Guests')).toHaveValue(DOUBLE_ROOM.guests);
    await expect(dialog).toContainText('No booking or payment is made here yet');
    expect(blockedWrites, 'opening the dialog must not send anything').toEqual([]);
  });

  test('the reservation dialog takes focus and closes with Escape', async ({ page, hotel17Page }) => {
    await hotel17Page.checkRates.click();
    const dialog = hotel17Page.reserveDialog;
    await expect(dialog).toBeVisible();
    expect(await dialog.evaluate((el) => el.contains(document.activeElement)), 'focus stayed outside the dialog').toBe(true);

    await page.keyboard.press('Escape');

    await expect(dialog).toBeHidden();
  });

  test('closing the reservation dialog returns focus to Check rates', async ({ page, hotel17Page }) => {
    knownBug('FINDINGS #30: closing the reservation dialog drops focus to the page body');
    await hotel17Page.checkRates.click();
    await expect(hotel17Page.reserveDialog).toBeVisible();

    await page.keyboard.press('Escape');

    await expect(hotel17Page.reserveDialog).toBeHidden();
    await expect(hotel17Page.checkRates).toBeFocused();
  });
});
