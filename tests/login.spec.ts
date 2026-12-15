import type { Response } from '@playwright/test';
import { test, expect } from '../fixtures/baseFixture';
import { HOME_PATH, type HomePage } from '../pages/HomePage';
import { LOGIN_PATH } from '../pages/LoginPage';
import {
  INVALID_USERNAMES,
  LOGIN_TEXT,
  SAMPLE_PASSWORD,
  WHITESPACE_ONLY,
  WRONG_PASSWORD,
} from '../test-data/loginData';

const LOGIN_URL = new RegExp(`${LOGIN_PATH}$`);
const HOME_URL = new RegExp(`${HOME_PATH}/?$`);

test.describe('Login page', () => {
  test('TC_LOGIN_000 displays all login form elements', { tag: '@smoke' }, async ({ loginPage }) => {
    await expect(loginPage.logo).toBeVisible();
    await expect(loginPage.title).toBeVisible();
    await expect(loginPage.subtitle).toHaveText(LOGIN_TEXT.subtitle);
    await expect(loginPage.usernameInput).toBeEditable();
    await expect(loginPage.passwordInput).toBeEditable();
    await expect(loginPage.passwordVisibilityToggle).toBeVisible();
    await expect(loginPage.privacyPolicyCheckbox).not.toBeChecked();
    await expect(loginPage.privacyPolicyLink).toBeVisible();
    await expect(loginPage.continueButton).toBeVisible();
    await expect(loginPage.googleLoginButton).toBeEnabled();
    await expect(loginPage.forgotPasswordLink).toBeVisible();
  });

  test.describe('Valid login', { tag: '@positive' }, () => {
    /** Shared post-login checks: successful auth call, landing page rendered, session stored. */
    async function expectLoggedInOnHomePage(response: Response, homePage: HomePage): Promise<void> {
      expect(response.status()).toBe(200);

      await homePage.waitForReady();
      await expect(homePage.page).toHaveURL(HOME_URL);
      await expect(homePage.landingContent).toBeVisible();
      await expect(homePage.mainNavigation).toBeVisible();
      await expect(homePage.userMenuButton).toBeVisible();
      expect(await homePage.getAuthToken()).toBeTruthy();
    }

    test('TC_LOGIN_001 logs in with valid credentials', { tag: '@smoke' }, async ({ loginPage, homePage, validCredentials }) => {
      const response = await loginPage.login(validCredentials.username, validCredentials.password);

      await expectLoggedInOnHomePage(response, homePage);
    });

    test('TC_LOGIN_002 logs in by pressing Enter', async ({ loginPage, homePage, validCredentials }) => {
      await loginPage.fillLoginForm(validCredentials.username, validCredentials.password);
      const response = await loginPage.submitWithEnter();

      await expectLoggedInOnHomePage(response, homePage);
    });

    test('TC_LOGIN_003 accepts a username with surrounding spaces', async ({ loginPage, homePage, validCredentials }) => {
      const response = await loginPage.login(`  ${validCredentials.username}  `, validCredentials.password);

      await expectLoggedInOnHomePage(response, homePage);
    });
  });

  test.describe('Invalid username', { tag: '@negative' }, () => {
    const cases = [
      { id: 'TC_LOGIN_004', name: 'non-existent username', username: INVALID_USERNAMES.nonExistent },
      { id: 'TC_LOGIN_005', name: 'username with special characters', username: INVALID_USERNAMES.specialCharacters },
      { id: 'TC_LOGIN_006', name: 'very long username (300 chars)', username: INVALID_USERNAMES.veryLong },
    ];

    for (const { id, name, username } of cases) {
      test(`${id} rejects ${name}`, async ({ loginPage, page }) => {
        const response = await loginPage.login(username, SAMPLE_PASSWORD);

        expect(response.status()).toBe(400);
        await expect(loginPage.errorToast).toHaveText(LOGIN_TEXT.invalidCredentials);
        await expect(page).toHaveURL(LOGIN_URL);
        // Input must be treated as text, never executed
        expect(await page.evaluate(() => (window as Window & { __xss?: number }).__xss)).toBeUndefined();
      });
    }
  });

  test.describe('Invalid password', { tag: '@negative' }, () => {
    test('TC_LOGIN_007 rejects a wrong password for a valid user', async ({ loginPage, validCredentials, page }) => {
      const response = await loginPage.login(validCredentials.username, WRONG_PASSWORD);

      expect(response.status()).toBe(400);
      await expect(loginPage.errorToast).toHaveText(LOGIN_TEXT.invalidCredentials);
      await expect(page).toHaveURL(LOGIN_URL);
    });

    test('TC_LOGIN_008 treats the password as case-sensitive', async ({ loginPage, validCredentials, page }) => {
      const wrongCase = validCredentials.password.toUpperCase() === validCredentials.password
        ? validCredentials.password.toLowerCase()
        : validCredentials.password.toUpperCase();
      test.skip(wrongCase === validCredentials.password, 'Password has no letters to change case');

      const response = await loginPage.login(validCredentials.username, wrongCase);

      expect(response.status()).toBe(400);
      await expect(loginPage.errorToast).toHaveText(LOGIN_TEXT.invalidCredentials);
      await expect(page).toHaveURL(LOGIN_URL);
    });
    // TC_LOGIN_009 (repeated failures / lockout) is intentionally not automated:
    // it can lock a shared account. Run it manually with a dedicated test user.
  });

  test.describe('Empty and blank fields', { tag: '@negative' }, () => {
    test('TC_LOGIN_010 keeps Continue disabled when username is empty', async ({ loginPage }) => {
      await loginPage.fillLoginForm('', SAMPLE_PASSWORD);

      await expect(loginPage.continueButton).toBeDisabled();
    });

    test('TC_LOGIN_011 keeps Continue disabled when username is only spaces', async ({ loginPage }) => {
      test.fail(true, 'Known bug: whitespace-only input enables Continue (input is not trimmed)');
      await loginPage.fillLoginForm(WHITESPACE_ONLY, SAMPLE_PASSWORD);

      await expect(loginPage.continueButton).toBeDisabled();
    });

    test('TC_LOGIN_012 keeps Continue disabled when password is empty', async ({ loginPage }) => {
      await loginPage.fillLoginForm(INVALID_USERNAMES.nonExistent, '');

      await expect(loginPage.continueButton).toBeDisabled();
    });

    test('TC_LOGIN_013 does not log in with a whitespace-only password', async ({ loginPage, page }) => {
      await loginPage.fillLoginForm(INVALID_USERNAMES.nonExistent, WHITESPACE_ONLY);

      // Either the client blocks it, or the server must reject it.
      if (await loginPage.continueButton.isEnabled()) {
        const response = await loginPage.submit();
        expect(response.status()).toBe(400);
        await expect(loginPage.errorToast).toHaveText(LOGIN_TEXT.invalidCredentials);
      }
      await expect(page).toHaveURL(LOGIN_URL);
    });

    test('TC_LOGIN_014 disables Continue when the page loads', async ({ loginPage }) => {
      await expect(loginPage.usernameInput).toBeEmpty();
      await expect(loginPage.passwordInput).toBeEmpty();
      await expect(loginPage.continueButton).toBeDisabled();
    });

    test('TC_LOGIN_015 keeps Continue disabled with only the checkbox ticked', async ({ loginPage }) => {
      await loginPage.acceptPrivacyPolicy();

      await expect(loginPage.privacyPolicyCheckbox).toBeChecked();
      await expect(loginPage.continueButton).toBeDisabled();
    });

    test('TC_LOGIN_016 does not submit when Enter is pressed in empty fields', async ({ loginPage, page }) => {
      const authRequestCount = loginPage.trackAuthRequests();

      await loginPage.usernameInput.press('Enter');

      await expect(loginPage.continueButton).toBeDisabled();
      await expect(page).toHaveURL(LOGIN_URL);
      expect(authRequestCount()).toBe(0);
    });

    test('TC_LOGIN_017 does not show error styling before any input', async ({ loginPage }) => {
      test.fail(true, 'Known bug: inputs carry the "digit-employeeCard-inputError" class on page load');

      await expect(loginPage.usernameInput).not.toHaveClass(/inputError/);
      await expect(loginPage.passwordInput).not.toHaveClass(/inputError/);
    });
  });

  // The app reveals the password by setting the invalid attribute type="passwordToText",
  // which browsers render as "text". Assert the effective (JS property) type instead.
  test.describe('Password masking', { tag: '@security' }, () => {
    test('TC_LOGIN_018 masks the password by default', async ({ loginPage }) => {
      await loginPage.enterPassword(SAMPLE_PASSWORD);

      await expect(loginPage.passwordInput).toHaveJSProperty('type', 'password');
      await expect(loginPage.passwordVisibilityToggle).toHaveAccessibleName('Visibility');
    });

    test('TC_LOGIN_019 shows and hides the password with the eye icon', async ({ loginPage }) => {
      await loginPage.enterPassword(SAMPLE_PASSWORD);

      await loginPage.togglePasswordVisibility();
      await expect(loginPage.passwordInput).toHaveJSProperty('type', 'text');
      await expect(loginPage.passwordVisibilityToggle).toHaveAccessibleName('Visibility Off');
      await expect(loginPage.passwordInput).toHaveValue(SAMPLE_PASSWORD);

      await loginPage.togglePasswordVisibility();
      await expect(loginPage.passwordInput).toHaveJSProperty('type', 'password');
      await expect(loginPage.passwordVisibilityToggle).toHaveAccessibleName('Visibility');
      await expect(loginPage.passwordInput).toHaveValue(SAMPLE_PASSWORD);
    });

    test('TC_LOGIN_020 toggles password visibility with the keyboard', async ({ loginPage }) => {
      await loginPage.enterPassword(SAMPLE_PASSWORD);

      await loginPage.passwordVisibilityToggle.press('Enter');

      await expect(loginPage.passwordInput).toHaveJSProperty('type', 'text');
    });
  });

  test.describe('Login button behaviour', () => {
    test('TC_LOGIN_021 enables Continue only when all inputs are complete', async ({ loginPage }) => {
      await loginPage.enterUsername(INVALID_USERNAMES.nonExistent);
      await expect(loginPage.continueButton).toBeDisabled();

      await loginPage.enterPassword(SAMPLE_PASSWORD);
      await expect(loginPage.continueButton).toBeDisabled();

      await loginPage.acceptPrivacyPolicy();
      await expect(loginPage.continueButton).toBeEnabled();

      await loginPage.declinePrivacyPolicy();
      await expect(loginPage.continueButton).toBeDisabled();

      await loginPage.acceptPrivacyPolicy();
      await loginPage.clearPassword();
      await expect(loginPage.continueButton).toBeDisabled();
    });

    test('TC_LOGIN_022 sends only one login request on double-click', async ({ loginPage }) => {
      test.fail(true, 'Known bug: Continue is not disabled while the request is in flight; double-click sends 2 requests');
      await loginPage.fillLoginForm(INVALID_USERNAMES.nonExistent, SAMPLE_PASSWORD);
      const authRequestCount = loginPage.trackAuthRequests();

      await loginPage.waitForAuthResponse(() => loginPage.continueButton.dblclick());

      await expect(loginPage.errorToast).toHaveText(LOGIN_TEXT.invalidCredentials);
      expect(authRequestCount()).toBe(1);
    });
  });
});
