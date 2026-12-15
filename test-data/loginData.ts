/**
 * Static test data for the HCM workbench login page.
 * Valid credentials are NOT stored here; see getValidCredentials() in config/env.ts.
 */

export const LOGIN_TEXT = {
  title: 'Login',
  subtitle: 'Please use your credentials to log in.',
  invalidCredentials: 'Invalid login credentials',
} as const;

/** Usernames that do not exist on the environment, so no real account can be locked out. */
export const INVALID_USERNAMES = {
  nonExistent: 'nouser_9x7q',
  specialCharacters: `<img src=x onerror="window.__xss=1">'"--`,
  veryLong: 'a'.repeat(300),
} as const;

export const SAMPLE_PASSWORD = 'Test@1234';
export const WRONG_PASSWORD = 'Wrong@1234';
export const WHITESPACE_ONLY = '   ';
