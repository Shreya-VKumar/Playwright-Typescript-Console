import type { Locator, Page, Response } from '@playwright/test';
import { matchesEndpoint, trackRequests } from '../utils/networkHelper';

/** Path of the employee login page, relative to baseURL. */
export const LOGIN_PATH = '/workbench-ui/employee/user/login';

/** The login form posts here. */
export const isAuthRequest = matchesEndpoint('POST', '/user/oauth/token');

/**
 * A cold-cache load of the workbench shows a loader animation for 30-40 s
 * before the form renders, so readiness gets a longer timeout.
 */
const PAGE_READY_TIMEOUT = 90_000;

/**
 * Page object for the HCM workbench employee login page.
 * Holds locators and actions only; assertions live in the specs.
 */
export class LoginPage {
  readonly page: Page;

  readonly logo: Locator;
  readonly title: Locator;
  readonly subtitle: Locator;

  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  /** Accessible name is "Visibility" while masked and "Visibility Off" while revealed. */
  readonly passwordVisibilityToggle: Locator;
  readonly privacyPolicyCheckbox: Locator;
  readonly privacyPolicyLink: Locator;
  readonly continueButton: Locator;
  readonly googleLoginButton: Locator;
  readonly forgotPasswordLink: Locator;

  readonly errorToast: Locator;

  constructor(page: Page) {
    this.page = page;

    this.logo = page.getByRole('img', { name: 'Digit Banner' });
    // "Login" is rendered as a styled div, not a heading element
    this.title = page.getByText('Login', { exact: true });
    this.subtitle = page.getByText('Please use your credentials to log in.');

    this.usernameInput = page.getByRole('textbox', { name: 'Username', exact: true });
    this.passwordInput = page.getByRole('textbox', { name: 'Password', exact: true });
    this.passwordVisibilityToggle = page.getByRole('button', { name: /^Visibility( Off)?$/ });
    this.privacyPolicyCheckbox = page.getByRole('checkbox', { name: 'By clicking, I accept the' });
    this.privacyPolicyLink = page.getByRole('button', { name: 'Privacy Policy' });
    this.continueButton = page.getByRole('button', { name: 'Continue', exact: true });
    this.googleLoginButton = page.getByRole('button', { name: 'Login with Google' });
    this.forgotPasswordLink = page.getByRole('button', { name: 'Forgot password?' });

    this.errorToast = page.getByRole('alert');
  }

  // ---------- Navigation ----------

  async goto(): Promise<void> {
    await this.page.goto(LOGIN_PATH);
    await this.waitForReady();
  }

  /** Waits for the loader to finish and the login form to render. */
  async waitForReady(): Promise<void> {
    await this.usernameInput.waitFor({ state: 'visible', timeout: PAGE_READY_TIMEOUT });
  }

  // ---------- Actions ----------

  async enterUsername(username: string): Promise<void> {
    await this.usernameInput.fill(username);
  }

  async enterPassword(password: string): Promise<void> {
    await this.passwordInput.fill(password);
  }

  async clearPassword(): Promise<void> {
    await this.passwordInput.clear();
  }

  async acceptPrivacyPolicy(): Promise<void> {
    await this.privacyPolicyCheckbox.check();
  }

  async declinePrivacyPolicy(): Promise<void> {
    await this.privacyPolicyCheckbox.uncheck();
  }

  async togglePasswordVisibility(): Promise<void> {
    await this.passwordVisibilityToggle.click();
  }

  /** Fills the form; the privacy checkbox is ticked unless acceptPolicy is false. */
  async fillLoginForm(username: string, password: string, acceptPolicy = true): Promise<void> {
    await this.enterUsername(username);
    await this.enterPassword(password);
    if (acceptPolicy) {
      await this.acceptPrivacyPolicy();
    }
  }

  /** Runs an action and resolves with the login API response it triggers. */
  async waitForAuthResponse(action: () => Promise<void>): Promise<Response> {
    const responsePromise = this.page.waitForResponse((response) => isAuthRequest(response.request()));
    await action();
    return responsePromise;
  }

  /** Clicks Continue and resolves with the login API response. */
  async submit(): Promise<Response> {
    return this.waitForAuthResponse(() => this.continueButton.click());
  }

  /** Presses Enter in the password field and resolves with the login API response. */
  async submitWithEnter(): Promise<Response> {
    return this.waitForAuthResponse(() => this.passwordInput.press('Enter'));
  }

  /** Fills the form, clicks Continue and resolves with the login API response. */
  async login(username: string, password: string): Promise<Response> {
    await this.fillLoginForm(username, password);
    return this.submit();
  }

  /** Starts counting login API requests; returns a getter for the count. */
  trackAuthRequests(): () => number {
    return trackRequests(this.page, isAuthRequest);
  }
}
