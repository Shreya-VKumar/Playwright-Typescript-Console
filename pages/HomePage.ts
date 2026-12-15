import type { Locator, Page } from '@playwright/test';

/** Path of the workbench employee landing page, relative to baseURL. */
export const HOME_PATH = '/workbench-ui/employee';

/** localStorage key holding the employee's auth token after login. */
const AUTH_TOKEN_KEY = 'Employee.token';

/** The home page shows loader animations while modules load after login. */
const PAGE_READY_TIMEOUT = 90_000;

/**
 * Page object for the HCM workbench employee landing page.
 * Only role-independent elements are modelled here: the module cards
 * shown in the content area depend on the logged-in user's roles.
 */
export class HomePage {
  readonly page: Page;

  readonly userMenuButton: Locator;
  readonly mainNavigation: Locator;
  readonly landingContent: Locator;

  constructor(page: Page) {
    this.page = page;

    this.userMenuButton = page.getByRole('button', { name: 'User menu' });
    this.mainNavigation = page.getByRole('navigation', { name: 'Main navigation' });
    this.landingContent = page.getByRole('main', { name: 'Landing page content' });
  }

  /** Waits for the post-login loaders to finish and the landing content to render. */
  async waitForReady(): Promise<void> {
    await this.landingContent.waitFor({ state: 'visible', timeout: PAGE_READY_TIMEOUT });
  }

  /** Returns the auth token the app stored after login, or null if none. */
  async getAuthToken(): Promise<string | null> {
    return this.page.evaluate((key) => window.localStorage.getItem(key), AUTH_TOKEN_KEY);
  }
}
