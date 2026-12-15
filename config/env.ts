import dotenv from 'dotenv';
import path from 'path';

// Optional local overrides; .env is git-ignored. See .env.example.
dotenv.config({ path: path.resolve(__dirname, '..', '.env'), quiet: true });

export interface Credentials {
  readonly username: string;
  readonly password: string;
}

export const env = {
  /** Root of the DIGIT HCM environment under test. */
  baseUrl: process.env.BASE_URL ?? 'https://health-demo.digit.org',
} as const;

/**
 * Valid login credentials from LOGIN_USERNAME / LOGIN_PASSWORD.
 * Returns undefined when not configured so tests can skip instead of fail.
 * Credentials are never committed to the repository.
 */
export function getValidCredentials(): Credentials | undefined {
  const username = process.env.LOGIN_USERNAME?.trim();
  const password = process.env.LOGIN_PASSWORD;
  return username && password ? { username, password } : undefined;
}
