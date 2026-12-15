import { test as base, expect } from '@playwright/test';
import { env, getValidCredentials, type Credentials } from '../config/env';
import { HomePage } from '../pages/HomePage';
import { LoginPage } from '../pages/LoginPage';

/** Cold loads of the workbench can take ~40 s, so UI tests get a 2-minute budget. */
const UI_TEST_TIMEOUT = 120_000;

type BaseFixtures = {
  /** LoginPage with the login screen already open and ready. */
  loginPage: LoginPage;
  /** HomePage bound to the same page; does not navigate (reach it by logging in). */
  homePage: HomePage;
  /** Valid credentials from the environment; skips the test when they are not configured. */
  validCredentials: Credentials;
};

export const test = base.extend<BaseFixtures>({
  // Point relative page.goto() calls at the environment under test
  // without changing playwright.config.ts.
  baseURL: async ({}, use) => {
    await use(env.baseUrl);
  },

  loginPage: async ({ page }, use, testInfo) => {
    testInfo.setTimeout(Math.max(testInfo.timeout, UI_TEST_TIMEOUT));
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await use(loginPage);
  },

  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },

  validCredentials: async ({}, use, testInfo) => {
    const credentials = getValidCredentials();
    testInfo.skip(!credentials, 'Set LOGIN_USERNAME and LOGIN_PASSWORD (e.g. in .env) to run valid-login tests');
    await use(credentials as Credentials);
  },
});

export { expect };
