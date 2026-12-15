import type { Page, Request } from '@playwright/test';

export type RequestPredicate = (request: Request) => boolean;

/** Builds a predicate matching requests by HTTP method and URL path suffix. */
export function matchesEndpoint(method: string, pathSuffix: string): RequestPredicate {
  return (request) =>
    request.method() === method.toUpperCase() && new URL(request.url()).pathname.endsWith(pathSuffix);
}

/**
 * Starts recording requests on the page that match the predicate.
 * Returns a function giving the number of matching requests seen so far.
 */
export function trackRequests(page: Page, predicate: RequestPredicate): () => number {
  let count = 0;
  page.on('request', (request) => {
    if (predicate(request)) {
      count += 1;
    }
  });
  return () => count;
}
