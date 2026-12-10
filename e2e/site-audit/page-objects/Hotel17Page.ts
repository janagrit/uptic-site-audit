import type { Locator, Page, Response } from '@playwright/test';
import { BasePage } from './BasePage';

/** The one-page Hotel 17 site (target `hotel17`): header menu, booking bar, reservation dialog, offers sign-up. */
export class Hotel17Page extends BasePage {
  readonly mainNav: Locator;
  readonly bookForm: Locator;
  readonly arrival: Locator;
  readonly departure: Locator;
  readonly room: Locator;
  readonly checkRates: Locator;
  /** "30 nights · Feb 10 – Mar 12", under the booking bar. */
  readonly nightsSummary: Locator;
  readonly reserveDialog: Locator;
  readonly signupName: Locator;
  readonly signupEmail: Locator;
  readonly signupButton: Locator;
  /** Confirmation shown under the sign-up form. */
  readonly signupMessage: Locator;

  constructor(page: Page) {
    super(page);
    this.mainNav = page.getByRole('navigation', { name: 'Main' });
    // The booking and sign-up forms have no accessible name, and the nights summary and sign-up
    // message are plain text: their ids are the only stable hooks the markup gives.
    this.bookForm = page.locator('#bookForm');
    this.arrival = this.bookForm.getByLabel('Arrival');
    this.departure = this.bookForm.getByLabel('Departure');
    this.room = this.bookForm.getByLabel('Room');
    this.checkRates = this.bookForm.getByRole('button', { name: /Check rates/ });
    this.nightsSummary = page.locator('#nights');
    this.reserveDialog = page.getByRole('dialog', { name: 'Check availability and rates' });
    this.signupName = page.getByRole('textbox', { name: 'Your name' });
    this.signupEmail = page.getByRole('textbox', { name: 'Email address' });
    this.signupButton = page.locator('#signForm').getByRole('button', { name: /Sign up/ });
    this.signupMessage = page.locator('#signMsg');
  }

  /** Opens the home page, the whole site. */
  override async open(path = '/'): Promise<Response | null> {
    return super.open(path);
  }

  /** Sets a date field the way a person does: the page recalculates on `change`. */
  async setDate(field: Locator, isoDate: string): Promise<void> {
    await field.fill(isoDate);
    await field.dispatchEvent('change');
  }
}
